import { cleanup, vResultValidator, vWorkflowId, WorkflowManager, type WorkflowId } from "@convex-dev/workflow";
import { ConvexError, v, type Infer } from "convex/values";
import { MAX_WORDS, type GuestSeen } from "../shared/game.ts";
import type { Guest, GuestStep } from "../shared/guest.ts";
import { openerFor } from "../shared/brain.ts";
import { knownFact } from "../shared/facts.ts";
import { beginGuest, keenOn, finishGuest, nameFor, nearest, NotThem, READY_GUESTS, refuses } from "../shared/making.ts";
import { grim } from "../shared/smalltalk.ts";
import { findTruth, SOUND } from "../shared/truth.ts";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalAction, internalMutation, internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { checkKey, trimTo } from "./lib/host.ts";
import { canReadNews, modelFromSettings, searchAbout } from "./lib/outside.ts";
import { voiceFor } from "../shared/cast.ts";
import { connection, limits } from "./limits";
import * as s from "./schema";

/**
 * "Who have you forgotten?" You say who, and there's a knock.
 *
 * A Convex workflow does it: Firecrawl looks something up while Claude writes them, then they get dressed, get a voice and knock.
 * Each step's written down when it's really happened, and that's what the screen shows. Nothing's waited for past PATIENCE:
 * a late step's left out, and if there's nobody by then, the nearest of our own five goes instead, and says so.
 *
 * Only what they love is ever sent to Firecrawl, and nobody's told what they're called.
 */
const DAY = 24 * 60 * 60 * 1000, WEEK = 7 * DAY, MONTH = 30 * DAY;
export const PATIENCE = 30_000;
const LETTERS = "BCDFGHJKLMNPQRSTVWXZ";
const GONE = "They’ve gone. Who else have you forgotten?";

const making = new WorkflowManager(components.making, { workpoolOptions: { maxParallelism: 20, retryActionsByDefault: true, defaultRetryBehavior: { maxAttempts: 2, initialBackoffMs: 300, base: 2 } } });

export const make = making.define({ args: { id: v.id("guests"), /** Their connection, scrambled. A step can't tell who's asking. */ whose: v.union(v.string(), v.null()) }, returns: v.null() }).handler(async (step, { id, whose }): Promise<null> => {
  // They go at the same time, and neither can spoil the other. A fact's a bonus, so it gets one go.
  await Promise.all([
    step.runAction(internal.guests.look, { id }, { retry: false }).catch(() => null),
    step.runAction(internal.guests.write, { id }).catch(() => null),
  ]);
  await step.runMutation(internal.guests.dress, { id });
  const hello = await step.runMutation(internal.guests.speak, { id });
  // Their first words are ready before they knock. If they can't be, it's tried again on the doorstep.
  if (hello) await step.runAction(internal.speech.prepare, { ...hello, whose }, { retry: false }).catch(() => false);
  await step.runMutation(internal.guests.knock, { id });
  // They know enough to be getting on with. The rest of them's written while you're finding your slippers.
  await step.runAction(internal.guests.fill, { id }, { retry: false }).catch(() => null);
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
    const now = Date.now(), id = await ctx.db.insert("guests", { code, key, words, topic: keenOn(words), state: "making", steps: [{ step: "heard", at: now }], began: now, until: now + WEEK });
    await ctx.db.patch("guests", id, { work: await making.start(ctx, internal.guests.make, { id, whose: home }, { onComplete: internal.guests.finished, context: { id } }) });
    await ctx.scheduler.runAfter(PATIENCE, internal.guests.late, { id });
    return { code };
  },
});

/** What there is to go on. `looked` means there's no need to look: we know it already, or we've tried this month and there's nothing good. */
export const about = internalQuery({
  args: { id: v.id("guests") },
  returns: v.union(v.null(), v.object({ words: v.string(), topic: v.string(), known: v.union(s.truth, v.null()), quiz: v.optional(s.quiz), looked: v.boolean() })),
  handler: async (ctx, { id }) => {
    const g = await ctx.db.get("guests", id);
    if (g?.state !== "making" || !g.words) return null;
    const ours = knownFact(g.topic), kept = ours || !g.topic ? null : await ctx.db.query("facts").withIndex("by_topic", (q) => q.eq("topic", g.topic)).first();
    return { words: g.words, topic: g.topic, known: ours ?? kept?.fact ?? null, ...(kept?.quiz ? { quiz: kept.quiz } : {}), looked: Boolean(ours ?? kept) };
  },
});

/** Firecrawl finds real pages about what they love, and Claude picks one cheerful thing. shared/truth.ts makes sure it's really on the page. Once for each thing, each month. */
export const look = internalAction({
  args: { id: v.id("guests") },
  returns: v.null(),
  handler: async (ctx, { id }): Promise<null> => {
    const g = await ctx.runQuery(internal.guests.about, { id }), ask = modelFromSettings({ quick: true, room: 700 });
    if (!g?.topic || grim(g.topic)) return null;
    let fact = g.known, quiz = g.quiz;
    if (!g.looked) {
      if (!ask || !canReadNews() || !(await limits.limit(ctx, "dayLook")).ok || !(await limits.limit(ctx, "monthLook")).ok) return null;
      const found = await findTruth(await searchAbout(`${g.topic} fun facts world record festival`, SOUND, 2), g.topic, ask);
      if (found) { const { quiz: q, ...rest } = found; fact = rest; quiz = q; }
      await ctx.runMutation(internal.guests.remember, { topic: g.topic, ...(fact ? { fact } : {}), ...(quiz ? { quiz } : {}) }); // even if they've knocked by now, it's paid for
    }
    if (fact) await ctx.runMutation(internal.guests.looked, { id, fact, ...(quiz ? { quiz } : {}) });
    return null;
  },
});
export const remember = internalMutation({
  args: { topic: v.string(), fact: v.optional(s.truth), quiz: v.optional(s.quiz) },
  returns: v.null(),
  handler: async (ctx, { topic, fact, quiz }) => {
    if (!(await ctx.db.query("facts").withIndex("by_topic", (q) => q.eq("topic", topic)).first())) await ctx.db.insert("facts", { topic, ...(fact ? { fact } : {}), ...(quiz ? { quiz } : {}), until: Date.now() + MONTH });
    return null;
  },
});
export const looked = internalMutation({
  args: { id: v.id("guests"), fact: s.truth, quiz: v.optional(s.quiz) },
  returns: v.null(),
  handler: async (ctx, { id, fact, quiz }) => {
    const g = await unfinished(ctx, id);
    if (g) await ctx.db.patch("guests", id, { fact, ...(quiz ? { quiz } : {}), steps: ticked(g, "looked") });
    return null;
  },
});

/** Claude writes them. It can say no as well, and then it's the same kind words. */
export const write = internalAction({
  args: { id: v.id("guests") },
  returns: v.null(),
  handler: async (ctx, { id }): Promise<null> => {
    const g = await ctx.runQuery(internal.guests.about, { id }), ask = modelFromSettings({ quick: true, room: 6000, wait: 20_000 });
    if (!g) return null;
    try {
      const guest = await beginGuest(g.words, ask ?? (() => Promise.reject(new Error("No AI to ask"))));
      await ctx.runMutation(internal.guests.written, { id, guest });
    } catch (error) {
      if (!(error instanceof NotThem)) throw error; // another go, if there's time
      await ctx.runMutation(internal.guests.no, { id, sorry: { say: error.say, instead: error.instead } });
    }
    return null;
  },
});
export const written = internalMutation({
  args: { id: v.id("guests"), guest: s.guest },
  returns: v.null(),
  handler: async (ctx, { id, guest }) => {
    const g = await unfinished(ctx, id);
    if (g) await ctx.db.patch("guests", id, { guest, steps: ticked(g, "written") });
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
    const doors = await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", g.key)).order("desc").take(3);
    for (const d of doors) if (d.from === g.code && d.guest && d.phase !== "over") await ctx.db.patch("doors", d._id, { guest: { ...d.guest, bits, cards } });
    return null;
  },
});

/** From here on the screen can see what they look like. */
export const dress = internalMutation({
  args: { id: v.id("guests") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    const g = await unfinished(ctx, id);
    if (g?.guest) await ctx.db.patch("guests", id, { guest: { ...g.guest, ...(g.fact ? { fact: g.fact } : {}) }, steps: ticked(g, "dressed") });
    return null;
  },
});
/** Picks a voice, and says what they'll say first. */
export const speak = internalMutation({
  args: { id: v.id("guests") },
  returns: v.union(v.null(), v.object({ voiceId: v.string(), text: v.string() })),
  handler: async (ctx, { id }) => {
    const g = await unfinished(ctx, id);
    if (!g?.guest) return null;
    const lately = await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", g.key)).order("desc").take(3);
    const voice = voiceFor(g.guest, Math.random, lately.flatMap((d) => d.guest?.voice ?? []));
    await ctx.db.patch("guests", id, { guest: { ...g.guest, voice }, steps: ticked(g, "voiced") });
    return { voiceId: voice, text: openerFor(g.guest, g.code) };
  },
});

/** Whoever's ready goes to the door. If that's nobody, one of ours does. It only ever happens once. */
async function toTheDoor(ctx: MutationCtx, id: Id<"guests">) {
  const g = await unfinished(ctx, id);
  if (!g) return;
  const mine = g.guest, guest = mine ?? nearest(g.words ?? ""), fact = mine ? g.fact : factFor(guest); // what we looked up was about somebody else
  await ctx.db.patch("guests", id, { state: "ready", words: undefined, guest: { ...guest, voice: guest.voice || voiceFor(guest), ...(fact ? { fact } : {}) }, steps: ticked(g, "knocking"), ...(mine ? {} : { standin: true, quiz: undefined, topic: guest.look.love ?? "" }) });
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
  guest: v.union(s.guestSeen, v.null()), fact: v.union(s.truth, v.null()), sorry: v.union(s.sorry, v.null()), standin: v.boolean(),
});
/** Somebody on their way, or at the door. Only whoever made them can see it, till they send them round. */
export const coming = query({
  args: { code: v.string(), key: v.string() },
  returns: v.union(vComing, v.null()),
  handler: async (ctx, { code, key }): Promise<Infer<typeof vComing> | null> => {
    const own = ours(code);
    if (own) return { code, mine: false, state: "ready", topic: "", steps: [], guest: seen(own), fact: null, sorry: null, standin: false };
    const g = await byCode(ctx, code), mine = g?.key === key;
    if (!g || (!mine && (!g.shared || g.hidden || g.state !== "ready"))) return null;
    const dressed = g.state === "ready" || g.steps.some((t) => t.step === "dressed");
    return { code: g.code, mine, state: g.state, topic: mine ? g.topic : "", steps: mine ? g.steps : [], guest: dressed && g.guest ? seen(g.guest) : null, fact: mine ? (g.fact ?? null) : null, sorry: g.sorry ?? null, standin: mine && Boolean(g.standin) };
  },
});

/** The five who are always in. */
export const ready = query({ args: {}, returns: v.array(v.object({ code: v.string(), guest: s.guestSeen })), handler: async () => READY_GUESTS.map((g, i) => ({ code: String(i + 1), guest: seen(g) })) });

/** For games.ts: somebody to put behind a door, with a name this player hasn't had lately. */
export async function comeRound(ctx: MutationCtx, code: string, key: string): Promise<{ guest: Guest; from: string }> {
  const own = ours(code), g = own ? null : await byCode(ctx, code), them = own ?? g?.guest;
  if (!them || (g && (g.state !== "ready" || (g.key !== key && (!g.shared || g.hidden))))) throw new ConvexError(GONE);
  const lately = await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", key)).order("desc").take(8);
  const fact = own ? factFor(own) : undefined;
  return { guest: { ...them, ...(fact ? { fact } : {}), voice: them.voice || voiceFor(them), name: nameFor(them, lately.flatMap((d) => d.name ?? [])) }, from: g?.code ?? code };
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
    if (g.key === key) await ctx.db.patch("guests", g._id, { shared: true, until: Date.now() + MONTH });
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
