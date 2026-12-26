import { cleanup, vResultValidator, vWorkflowId, WorkflowManager, type WorkflowId } from "@convex-dev/workflow";
import { ConvexError, v, type Infer } from "convex/values";
import { MAX_WORDS, SECONDS, type GuestSeen } from "../shared/game.ts";
import type { Guest, GuestStep } from "../shared/guest.ts";
import { openerFor } from "../shared/brain.ts";
import { knownFact } from "../shared/facts.ts";
import { readJson, type AskModel } from "../shared/ai.ts";
import { beginGuest, keenOn, finishGuest, MAKE_HELLO, MAKE_WHO, nameFor, nearest, NotThem, READY_GUESTS, refuses } from "../shared/making.ts";
import { grim } from "../shared/smalltalk.ts";
import type { Two } from "../shared/twos.ts";
import { findTruth, SOUND, type Truth } from "../shared/truth.ts";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalAction, internalMutation, internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { checkKey, trimTo } from "./lib/host.ts";
import { canReadNews, modelFromSettings, readAbout, searchAbout } from "./lib/outside.ts";
import { voiceFor } from "../shared/cast.ts";
import { connection, limits } from "./limits";
import { storyFor } from "./news";
import * as s from "./schema";

/**
 * "Who have you forgotten?" You say who, and there's a knock.
 *
 * A Convex workflow does it. Claude writes them in two halves, and they knock as soon as the first is in: a voice is picked there and then,
 * and their first words are recorded while you're reaching for the door. Meanwhile Firecrawl looks something up, and if it's not back by
 * the knock it turns up in the paper during the chat. Each step's written down when it's really happened, and that's what the screen
 * shows. If there's nobody by PATIENCE, the nearest of our own five goes instead, and says so.
 *
 * Only what they love is ever sent to Firecrawl, and nobody's told what they're called.
 */
const DAY = 24 * 60 * 60 * 1000, WEEK = 7 * DAY, MONTH = 30 * DAY;
export const PATIENCE = 30_000;
const LETTERS = "BCDFGHJKLMNPQRSTVWXZ";
const GONE = "They’ve gone. Who else have you forgotten?";

const making = new WorkflowManager(components.making, { workpoolOptions: { maxParallelism: 20, retryActionsByDefault: true, defaultRetryBehavior: { maxAttempts: 2, initialBackoffMs: 300, base: 2 } } });

export const make = making.define({ args: { id: v.id("guests"), /** Their connection, scrambled. A step can't tell who's asking. */ whose: v.union(v.string(), v.null()) }, returns: v.null() }).handler(async (step, { id, whose }): Promise<null> => {
  // Two jobs at once, and neither waits for the other. Claude writes them, and they knock the moment there's enough to say hello.
  const who = (async () => {
    await step.runAction(internal.guests.write, { id, whose }).catch(() => null);
    await step.runMutation(internal.guests.knock, { id }); // only does anything if nobody was written
    // The rest of them's written while you're finding your slippers.
    await step.runAction(internal.guests.fill, { id }, { retry: false }).catch(() => null);
  })();
  // Firecrawl looks up what they love, unless we know. It's a bonus, so it gets one go, and if it's late it turns up during the chat.
  const fact = (async () => {
    await step.runAction(internal.guests.look, { id }, { retry: false }).catch(() => null);
    await step.runMutation(internal.guests.stopLooking, { id });
  })();
  await Promise.all([who, fact]);
  return null;
});

const byCode = async (ctx: QueryCtx, code: string) => await ctx.db.query("guests").withIndex("by_code", (q) => q.eq("code", code.toUpperCase())).unique();
/** Our own five live at 1 to 5. */
const ours = (code: string): Guest | undefined => (/^[1-9]$/.test(code) ? READY_GUESTS[Number(code) - 1] : undefined);
/** For one of ours, whose hobby we know all about. */
const factFor = (g: Guest) => g.fact ?? knownFact(g.look.love ?? "") ?? undefined;
/** Only what a phone can be told. */
export const seen = ({ title, line, they, look }: Guest): GuestSeen => ({ title, line, they, look });

/** Still being made, or null: whatever's just turned up is too late. */
async function unfinished(ctx: MutationCtx, id: Id<"guests">) { const g = await ctx.db.get("guests", id); return g?.state === "making" ? g : null; }
const ticked = (g: Doc<"guests">, step: GuestStep) => (g.steps.some((t) => t.step === step) ? g.steps : [...g.steps, { step, at: Date.now() }]);

/** Says who. Either there's somebody on the way, or it asks for somebody else and suggests one. Being asked never uses up a go. */
export const forgot = mutation({
  args: { key: v.string(), words: v.string() },
  returns: v.union(v.object({ code: v.string() }), v.object({ sorry: s.sorry })),
  handler: async (ctx, { key, words: raw }) => {
    checkKey(key);
    const words = trimTo(raw, MAX_WORDS);
    if (!/\p{L}{2}/u.test(words)) throw new ConvexError("Say who they are, and one thing about them.");
    const no = refuses(words);
    if (no) return { sorry: { say: no.say, instead: no.instead } };
    if (!(await limits.limit(ctx, "playerMake", { key })).ok) throw new ConvexError("That’s five people today. More tomorrow, or have one of these.");
    const home = await connection(ctx);
    if ((home && !(await limits.limit(ctx, "homeMake", { key: home })).ok) || !(await limits.limit(ctx, "dayMake")).ok) throw new ConvexError("Everybody’s been forgotten today. More tomorrow, or have one of these.");
    let code: string;
    do code = Array.from({ length: 8 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join(""); while (await byCode(ctx, code));
    const now = Date.now(), topic = keenOn(words), had = await alreadyKnow(ctx, topic);
    const id = await ctx.db.insert("guests", {
      code, key, words, topic, state: "making", began: now, until: now + WEEK, looking: Boolean(topic) && !had,
      steps: [{ step: "heard", at: now }, ...(had?.fact ? [{ step: "looked" as const, at: now }] : [])], ...(had?.fact ? { fact: had.fact } : {}), ...(had?.quiz ? { quiz: had.quiz } : {}),
    });
    await ctx.db.patch("guests", id, { work: await making.start(ctx, internal.guests.make, { id, whose: home }, { onComplete: internal.guests.finished, context: { id } }) });
    await ctx.scheduler.runAfter(PATIENCE, internal.guests.late, { id });
    return { code };
  },
});

/** One hobby, one look-up, however it's typed. */
const filed = (topic: string) => topic.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "").trim().replace(/(?<=\p{L}{3})s$/u, "");
/** Put it up when the looking gets better, and whatever came back empty before is looked up again. */
const WAY = 2;
/** Ours, or somebody else's who loves the same thing. With no fact in it, we've looked this month and there was nothing good. Null means nobody's looked. */
async function alreadyKnow(ctx: QueryCtx, topic: string): Promise<{ fact?: Truth; quiz?: Two } | null> {
  const fact = knownFact(topic);
  if (fact) return { fact };
  const kept = topic ? await ctx.db.query("facts").withIndex("by_topic", (q) => q.eq("topic", filed(topic))).first() : null;
  if (!kept || (!kept.fact && kept.way !== WAY)) return null;
  return { ...(kept.fact ? { fact: kept.fact } : {}), ...(kept.quiz ? { quiz: kept.quiz } : {}) };
}

/** What there is to go on. */
export const about = internalQuery({
  args: { id: v.id("guests") },
  returns: v.union(v.null(), v.object({ words: v.string(), topic: v.string(), looking: v.boolean() })),
  handler: async (ctx, { id }) => {
    const g = await ctx.db.get("guests", id);
    return g ? { words: g.words ?? "", topic: g.topic, looking: Boolean(g.looking) } : null;
  },
});

/** Firecrawl finds real pages about what they love, and Claude picks one cheerful thing. shared/truth.ts makes sure it's really on the page. Once for each thing, each month. */
export const look = internalAction({
  args: { id: v.id("guests") },
  returns: v.null(),
  handler: async (ctx, { id }): Promise<null> => {
    const g = await ctx.runQuery(internal.guests.about, { id }), ask = modelFromSettings({ quick: true, room: 1200 });
    if (!g?.looking || !ask || !canReadNews() || grim(g.topic)) return null;
    if (!(await limits.limit(ctx, "dayLook")).ok || !(await limits.limit(ctx, "monthLook")).ok) { console.info("No look-ups left"); return null; }
    // The encyclopedia first: it's one credit, quick, and nearly always enough. A search is four, so only if that's no good.
    let found: Awaited<ReturnType<typeof findTruth>> = null, broke = false;
    for (const [where, read] of [["the encyclopedia", () => readAbout(g.topic)], ["a search", () => searchAbout(`${g.topic} fun facts world record festival`, SOUND, 2)]] as const) {
      const from = Date.now();
      try {
        const pages = await read(), got = Date.now();
        found = pages.length ? await findTruth(pages, g.topic, ask) : null;
        console.info(`Firecrawl read ${pages.length} from ${where} in ${got - from}ms, and Claude took ${Date.now() - got}ms and found ${found ? (found.quiz ? "a fact and a pair" : "a fact") : "nothing good"}`); // never what it was about
      } catch (error) { broke = true; console.warn(`Nothing from ${where}:`, String(error).slice(0, 80)); }
      if (found) break;
    }
    if (!found && broke) return null; // that's not the same as there being nothing, so the next one can try
    const { quiz, ...fact } = found ?? { quiz: undefined };
    await ctx.runMutation(internal.guests.remember, { topic: g.topic, ...("text" in fact ? { fact } : {}), ...(quiz ? { quiz } : {}) });
    if ("text" in fact) await ctx.runMutation(internal.guests.looked, { id, fact, ...(quiz ? { quiz } : {}) });
    return null;
  },
});
export const remember = internalMutation({
  args: { topic: v.string(), fact: v.optional(s.truth), quiz: v.optional(s.quiz) },
  returns: v.null(),
  handler: async (ctx, { topic, fact, quiz }) => {
    if (await alreadyKnow(ctx, topic)) return null;
    for (const old of await ctx.db.query("facts").withIndex("by_topic", (q) => q.eq("topic", filed(topic))).take(5)) await ctx.db.delete("facts", old._id);
    await ctx.db.insert("facts", { topic: filed(topic), way: WAY, ...(fact ? { fact } : {}), ...(quiz ? { quiz } : {}), until: Date.now() + MONTH });
    return null;
  },
});
/** Rounds they're in right now, on their maker's phone or a friend's who's just been sent them. */
const talking = async (ctx: MutationCtx, g: Doc<"guests">) => (await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", g.key)).order("desc").take(3)).filter((d) => d.from === g.code && d.guest && d.phase !== "over");
/** Before the knock it's on the screen. After it, it's in the paper they've just been handed, so what's on the page and what's in their head are the same. */
export const looked = internalMutation({
  args: { id: v.id("guests"), fact: s.truth, quiz: v.optional(s.quiz) },
  returns: v.null(),
  handler: async (ctx, { id, fact, quiz }) => {
    const g = await ctx.db.get("guests", id);
    if (!g || g.standin || g.state === "sorry") return null; // it's about somebody else
    await ctx.db.patch("guests", id, { fact, looking: false, ...(quiz ? { quiz } : {}), ...(g.state === "making" ? { steps: ticked(g, "looked") } : {}), ...(g.guest ? { guest: { ...g.guest, fact } } : {}) });
    for (const d of await talking(ctx, g)) if (!d.paper) await ctx.db.patch("doors", d._id, { guest: { ...d.guest!, fact }, paper: fact });
    return null;
  },
});
/** Nothing's coming, so anybody already on the step gets today's paper. */
export const stopLooking = internalMutation({
  args: { id: v.id("guests") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    const g = await ctx.db.get("guests", id);
    if (!g?.looking) return null;
    await ctx.db.patch("guests", id, { looking: false });
    for (const d of await talking(ctx, g)) { const paper = d.paper ? null : await storyFor(ctx); if (paper) await ctx.db.patch("doors", d._id, { paper }); }
    return null;
  },
});

/** Claude writes them. It can say no as well, and then it's the same kind words. */
export const write = internalAction({
  args: { id: v.id("guests"), whose: v.union(v.string(), v.null()) },
  returns: v.null(),
  handler: async (ctx, { id, whose }): Promise<null> => {
    const g = await ctx.runQuery(internal.guests.about, { id }), model = modelFromSettings({ quick: true, room: 6000, wait: 20_000 }), from = Date.now();
    if (!g?.words) return null;
    // It's two questions at once: who they are, and what they say. Each is ticked off as it comes back.
    const ticks: Promise<unknown>[] = [], ask: AskModel = async (system, user) => {
      if (!model) throw new Error("No AI to ask");
      const said = await model(system, user), step = system === MAKE_WHO ? "dressed" : system === MAKE_HELLO ? "written" : null;
      if (step && readJson(said) && !/"no"\s*:\s*"[^"]/.test(said)) ticks.push(ctx.runMutation(internal.guests.tick, { id, step }).catch(() => null));
      return said;
    };
    try {
      const guest = await beginGuest(g.words, ask);
      await ctx.runMutation(internal.guests.arrive, { id, guest, whose });
      console.info(`Wrote somebody in ${Date.now() - from}ms`);
    } catch (error) {
      if (!(error instanceof NotThem)) throw error; // another go, if there's time
      await ctx.runMutation(internal.guests.no, { id, sorry: { say: error.say, instead: error.instead } });
    } finally { await Promise.all(ticks); }
    return null;
  },
});
export const tick = internalMutation({
  args: { id: v.id("guests"), step: s.guestStep },
  returns: v.null(),
  handler: async (ctx, { id, step }) => { const g = await unfinished(ctx, id); if (g) await ctx.db.patch("guests", id, { steps: ticked(g, step) }); return null; },
});
/** They're here. The voice, the save and the knock are all one go, because each trip back to the workflow costs over a second. Their first words are recorded while you're getting to the door. */
export const arrive = internalMutation({
  args: { id: v.id("guests"), guest: s.guest, whose: v.union(v.string(), v.null()) },
  returns: v.null(),
  handler: async (ctx, { id, guest, whose }) => {
    const g = await unfinished(ctx, id);
    if (!g) return null;
    const lately = await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", g.key)).order("desc").take(3), voice = voiceFor(guest, Math.random, lately.flatMap((d) => d.guest?.voice ?? []));
    let steps = g.steps;
    for (const step of ["written", "dressed", "voiced"] as const) steps = ticked({ ...g, steps }, step);
    await ctx.db.patch("guests", id, { guest: { ...guest, voice }, steps });
    await toTheDoor(ctx, id);
    await ctx.scheduler.runAfter(0, internal.speech.prepare, { voiceId: voice, text: openerFor(guest, g.code), whose });
    return null;
  },
});
export const no = internalMutation({
  args: { id: v.id("guests"), sorry: s.sorry },
  returns: v.null(),
  handler: async (ctx, { id, sorry }) => {
    if (await unfinished(ctx, id)) await ctx.db.patch("guests", id, { state: "sorry", sorry, words: undefined, guest: undefined, fact: undefined, quiz: undefined });
    return null;
  },
});

/** The rest of their odd things, and what they'll put on your card. If it's late or no good, they've got ours. */
export const fill = internalAction({
  args: { id: v.id("guests") },
  returns: v.null(),
  handler: async (ctx, { id }): Promise<null> => {
    const guest = await ctx.runQuery(internal.guests.unfilled, { id }), ask = modelFromSettings({ quick: true, room: 6000, wait: 20_000 });
    if (!guest || !ask) return null;
    const { bits, cards } = await finishGuest(guest, ask);
    await ctx.runMutation(internal.guests.filled, { id, bits, cards });
    return null;
  },
});
export const unfilled = internalQuery({ args: { id: v.id("guests") }, returns: v.union(s.guest, v.null()), handler: async (ctx, { id }) => { const g = await ctx.db.get("guests", id); return g?.state === "ready" && !g.standin ? (g.guest ?? null) : null; } });
export const filled = internalMutation({
  args: { id: v.id("guests"), bits: s.guest.fields.bits, cards: s.guest.fields.cards },
  returns: v.null(),
  handler: async (ctx, { id, bits, cards }) => {
    const g = await ctx.db.get("guests", id);
    if (!g?.guest) return null;
    await ctx.db.patch("guests", id, { guest: { ...g.guest, bits, cards } });
    // And whoever's already on the doorstep.
    for (const d of await talking(ctx, g)) await ctx.db.patch("doors", d._id, { guest: { ...d.guest!, bits, cards } });
    return null;
  },
});

/** Whoever's ready goes to the door. If that's nobody, one of ours does. It only ever happens once. */
async function toTheDoor(ctx: MutationCtx, id: Id<"guests">) {
  const g = await unfinished(ctx, id);
  if (!g) return;
  const mine = g.guest, guest = mine ?? nearest(g.words ?? ""), fact = mine ? g.fact : factFor(guest); // what we looked up was about somebody else
  await ctx.db.patch("guests", id, { state: "ready", words: undefined, guest: { ...guest, voice: guest.voice || voiceFor(guest), ...(fact ? { fact } : {}) }, steps: ticked(g, "knocking"), ...(mine ? {} : { standin: true, looking: false, quiz: undefined, topic: guest.look.love ?? "" }) });
}
export const knock = internalMutation({ args: { id: v.id("guests") }, returns: v.null(), handler: async (ctx, { id }) => { await toTheDoor(ctx, id); return null; } });

/** Time's up. Nobody waits longer than this. */
export const late = internalMutation({
  args: { id: v.id("guests") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    const g = await unfinished(ctx, id);
    if (!g) return null;
    await toTheDoor(ctx, id);
    if (g.work) await making.cancel(ctx, g.work as WorkflowId);
    return null;
  },
});

/** However it went, there's a knock. Then the saved steps are cleared away. */
export const finished = internalMutation({
  args: { workflowId: vWorkflowId, result: vResultValidator, context: v.object({ id: v.id("guests") }) },
  returns: v.null(),
  handler: async (ctx, { workflowId, result, context: { id } }) => {
    if (result.kind === "failed") console.warn("Somebody didn't come out right:", result.error.slice(0, 200));
    await toTheDoor(ctx, id);
    await ctx.scheduler.runAfter(1000, internal.guests.sweep, { workflowId });
    return null;
  },
});
export const sweep = internalMutation({ args: { workflowId: vWorkflowId }, returns: v.null(), handler: async (ctx, { workflowId }) => { await cleanup(ctx, components.making, workflowId); return null; } });

const vComing = v.object({
  code: v.string(), mine: v.boolean(), state: v.union(v.literal("making"), v.literal("ready"), v.literal("sorry")), topic: v.string(), steps: v.array(v.object({ step: s.guestStep, at: v.number() })),
  guest: v.union(s.guestSeen, v.null()), fact: v.union(s.truth, v.null()), sorry: v.union(s.sorry, v.null()), standin: v.boolean(), /** Firecrawl's still on it. */ looking: v.boolean(), /** The time to beat, in seconds, if whoever sent them got it. */ beat: v.union(v.number(), v.null()),
});
/** Somebody on their way, or at the door. Only whoever made them can see it, till they send them round. */
export const coming = query({
  args: { code: v.string(), key: v.string() },
  returns: v.union(vComing, v.null()),
  handler: async (ctx, { code, key }): Promise<Infer<typeof vComing> | null> => {
    const own = ours(code);
    if (own) return { code, mine: false, state: "ready", topic: "", steps: [], guest: seen(own), fact: null, sorry: null, standin: false, looking: false, beat: null };
    const g = await byCode(ctx, code), mine = g?.key === key;
    if (!g || (!mine && (!g.shared || g.hidden || g.state !== "ready"))) return null;
    const dressed = g.state === "ready" || g.steps.some((t) => t.step === "dressed");
    return { code: g.code, mine, state: g.state, topic: mine ? g.topic : "", steps: mine ? g.steps : [], guest: dressed && g.guest ? seen(g.guest) : null, fact: mine ? (g.fact ?? null) : null, sorry: g.sorry ?? null, standin: mine && Boolean(g.standin), looking: mine && Boolean(g.looking), beat: g.beat ?? null };
  },
});

/** The five who are always in. */
export const ready = query({ args: {}, returns: v.array(v.object({ code: v.string(), guest: s.guestSeen })), handler: async () => READY_GUESTS.map((g, i) => ({ code: String(i + 1), guest: seen(g) })) });

/** For games.ts: somebody to put behind a door, with a name this player hasn't had lately. */
export async function comeRound(ctx: MutationCtx, code: string, key: string): Promise<{ guest: Guest; from: string; waiting: boolean }> {
  const own = ours(code), g = own ? null : await byCode(ctx, code), them = own ?? g?.guest;
  if (!them || (g && (g.state !== "ready" || (g.key !== key && (!g.shared || g.hidden))))) throw new ConvexError(GONE);
  const lately = await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", key)).order("desc").take(8);
  const fact = own ? factFor(own) : undefined;
  return { guest: { ...them, ...(fact ? { fact } : {}), voice: them.voice || voiceFor(them), name: nameFor(them, lately.flatMap((d) => d.name ?? [])) }, from: g?.code ?? code, waiting: g?.key === key && Boolean(g?.looking) };
}

/** Their quickest right answer with this one, in whole seconds, from our own clock and never the phone's. Undefined if they've not got it yet. */
async function quickest(ctx: QueryCtx, g: Doc<"guests">): Promise<number | undefined> {
  const doors = (await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", g.key)).order("desc").take(100)).filter((d) => d.from === g.code && d.ending?.how === "right");
  const times = await Promise.all(doors.map(async (d) => (d.total ?? SECONDS) - ((await ctx.db.query("cards").withIndex("by_code", (q) => q.eq("code", d.code)).unique())?.spare ?? 0)));
  return times.length ? Math.max(1, Math.round(Math.min(...times))) : undefined;
}

/** Sends them round to a friend. They're kept for a month, and it's a new name every time. */
export const share = mutation({
  args: { code: v.string(), key: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, key }) => {
    checkKey(key);
    if (ours(code)) return null;
    const g = await byCode(ctx, code);
    if (!g || g.state !== "ready" || (g.key !== key && !g.shared)) throw new ConvexError(GONE);
    if (g.hidden) throw new ConvexError("Somebody reported this one, so they’re staying in.");
    if (g.key === key) {
      const beat = await quickest(ctx, g);
      await ctx.db.patch("guests", g._id, { shared: true, until: Date.now() + MONTH, ...(beat && beat < (g.beat ?? Infinity) ? { beat } : {}) }); // rounds only last a week, so an old best stays
    }
    return null;
  },
});

/** One's enough. Nobody else can open that door again, and there's no putting it back. */
export const report = mutation({
  args: { code: v.string(), key: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, key }) => {
    checkKey(key);
    const g = ours(code) ? null : await byCode(ctx, code);
    if (g?.shared && !g.hidden) await ctx.db.patch("guests", g._id, { hidden: true });
    return null;
  },
});

/** For the link's preview. Only somebody who's been sent round has one. */
export const invited = internalQuery({
  args: { code: v.string() },
  returns: v.union(v.object({ title: v.string(), line: v.string() }), v.null()),
  handler: async (ctx, { code }) => {
    const own = ours(code), g = own ? null : await byCode(ctx, code), them = own ?? (g?.shared && !g.hidden ? g.guest : undefined);
    return them ? { title: them.title, line: them.line } : null;
  },
});

/** The hourly clean-up. True if there's more. */
export async function tidyGuests(ctx: MutationCtx): Promise<boolean> {
  const old = await ctx.db.query("guests").withIndex("by_until", (q) => q.lt("until", Date.now())).take(25), stale = await ctx.db.query("facts").withIndex("by_until", (q) => q.lt("until", Date.now())).take(25);
  for (const g of old) await ctx.db.delete("guests", g._id);
  for (const f of stale) await ctx.db.delete("facts", f._id);
  return old.length === 25 || stale.length === 25;
}
