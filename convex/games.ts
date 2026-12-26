import { TITLE } from "../shared/title.ts";
import { ConvexError, v, type Infer } from "convex/values";
import { alike, draw, TWIST_CLEAR, TWIST_TO, TWISTS } from "../shared/arrival.ts";
import { answer, type Answer, nameIn, opener, sameName, says } from "../shared/brain.ts";
import { CAUGHT, MAX_WORDS, NAME_SECONDS, SECONDS, type CardView, type Ending, type GameView, type PersonId } from "../shared/game.ts";
import { greeting, isGood, plainFit, type Fact } from "../shared/gossip.ts";
import { asksInstead } from "../shared/names.ts";
import { PEOPLE } from "../shared/people.ts";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { action, internalMutation, internalQuery, mutation, query, type MutationCtx } from "./_generated/server";
import type { vPart } from "./alerts";
import { presence } from "./lib/here.ts";
import { checkKey, doorByCode, roleOf, trimTo } from "./lib/host.ts";
import { quickModel } from "./lib/outside.ts";
import { called as nowCalled, count } from "./lib/street.ts";
import { lastWords, LOST } from "./lib/speech.ts";
import { politely } from "./lib/polite.ts";
import { allowed, connection } from "./limits";
import { fitting, grudge, heardBy, keep, tellOnce, vHeard } from "./memory";
import { forget, storyFor } from "./news";
import * as s from "./schema";
import { forPhone, tidyClips, voice } from "./speech";

const LETTERS = "BCDFGHJKLMNPQRSTVWXZ"; // no vowels, so no accidental words
export const MAX_GOES = 30; // more than anybody can say in about 90 seconds, and each one costs money
const MAX_LINES = 80;
const GOSSIPS_FIRST = 0.35;
const PATIENCE = 12_000; // how long the AI gets before they just say something
const WEEK = 7 * 24 * 60 * 60 * 1000;
const GONE = "That link has run out.";

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;

/** A new door, shut, with nobody at it yet. */
async function build(ctx: MutationCtx, key: string, person: PersonId, mode: "solo" | "friend"): Promise<Doc<"doors">> {
  checkKey(key);
  if (!(await allowed(ctx, "Start"))) throw new ConvexError("That's a lot of front doors for one day. Try again tomorrow.");
  // The code decides what your partner's wearing, so it's one that looks nothing like last time.
  const last = await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", key)).order("desc").first();
  let code: string, tries = 0;
  do code = Array.from({ length: 8 }, () => pick([...LETTERS])).join(""); while ((last && alike(code, last.code) && tries++ < 50) || (await doorByCode(ctx, code)));
  const id = await ctx.db.insert("doors", { code, mode, person, you: key, phase: "waiting", suspicion: 0, lines: [], goes: 0 });
  return (await ctx.db.get("doors", id))!;
}

/** What changes once they've passed on a bit of gossip: a trick they'll be ready for, or a little goodwill. */
function after(door: Doc<"doors">, fact: Fact, spent?: string): Partial<Doc<"doors">> {
  const trick = (fact.kind === "trick" || fact.kind === "keen") && fact.what !== spent;
  return { heard: (door.heard ?? 0) + 1, ...(trick ? { wary: [...(door.wary ?? []), fact.what] } : {}), ...(isGood(fact) ? { slack: true } : {}) };
}

/** Picks a name this player hasn't had lately, and starts the clock. */
async function open(ctx: MutationCtx, door: Doc<"doors">, them?: string) {
  const lately = await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", door.you)).order("desc").take(8);
  // On your own, they've got something to say for themselves, and it might be about today's paper.
  const alone = door.mode === "solo", last = lately.find((d) => d._id !== door._id && d.paper)?.paper;
  const paper = alone ? await storyFor(ctx, last?.text) : null;
  const used = lately.map((d) => d.name), { names } = PEOPLE[door.person], fresh = names.filter((n) => !used.includes(n)), name = pick(fresh.length ? fresh : names);
  const memories = alone ? grudge(lately.find((d) => d._id !== door._id && d.mode === "solo" && d.person === door.person), name) : [];
  // Now and then the first thing they say is what somebody else said about you.
  const [gossip] = alone && Math.random() < GOSSIPS_FIRST ? await heardBy(ctx, door.you, door.person, name) : [];
  const text = gossip ? greeting(door.person, gossip, Math.floor(Math.random() * 1000)) : alone ? opener(door.person, paper, door.code, memories) : "";
  const lines = alone ? [{ who: "them" as const, text, mood: "warm" as const }] : [];
  await ctx.db.patch("doors", door._id, { them, lines, name, memories, ...(paper ? { paper } : {}), ...(gossip ? after(door, gossip) : {}) });
  if (gossip) await tellOnce(ctx, gossip.id);
  await move(ctx, door, "door", SECONDS);
  const turn = draw(door.code, Math.random);
  if (turn) await ctx.scheduler.runAfter(turn.at * 1000, internal.games.twist, { doorId: door._id, kind: turn.kind });
  if (alone) await voice(ctx, { doorId: door._id, person: door.person, line: 0, text, mood: "warm", whose: await connection(ctx) });
}

/** The next part, with its own clock. The clock's here, not on anybody's phone. */
async function move(ctx: MutationCtx, door: Doc<"doors">, phase: "door" | "introduce", seconds: number) {
  const endsAt = Date.now() + seconds * 1000;
  await ctx.db.patch("doors", door._id, { phase, endsAt, thinking: undefined });
  await ctx.scheduler.runAt(endsAt, internal.games.timeUp, { doorId: door._id, phase, endsAt });
}

/** Whole seconds till then, if there are any. */
const secondsTo = (then?: number) => { const left = Math.floor(((then ?? 0) - Date.now()) / 1000); return left > 0 ? left : undefined; };

/** However it went, there's a card. */
async function finish(ctx: MutationCtx, door: Doc<"doors">, how: Ending, called: string | null = null) {
  const name = door.name ?? "", { cards } = PEOPLE[door.person];
  const spare = how !== "right" ? undefined : door.phase === "door" ? secondsTo(door.endsAt) : door.spare; // only if they went before the clock did
  const shown = politely(called), message = pick(cards[how]).replaceAll("{name}", () => name).replaceAll("{called}", () => shown ?? name);
  await ctx.db.patch("doors", door._id, { phase: "over", endsAt: undefined, thinking: undefined, ending: { how, called } });
  await ctx.db.insert("cards", { key: door.you, code: door.code, person: door.person, name, called: shown, how, message, goes: door.goes, at: Date.now(), spare });
  if (door.mode !== "solo") return;
  await count(ctx, door.person, how, called);
  await keep(ctx, door, how, called);
  if (how !== "caught") await voice(ctx, { doorId: door._id, person: door.person, line: door.lines.length, text: lastWords(how, name), mood: ({ right: "delighted", wrong: "hurt", silent: "puzzled" } as const)[how], whose: await connection(ctx) }); // that one's been said already
}

/** Still in this part, with time left? The clock's own message can arrive a moment late. */
const during = (door: Doc<"doors">, ...phases: Doc<"doors">["phase"][]) => phases.includes(door.phase) && (door.endsAt === undefined || Date.now() < door.endsAt);

async function mine(ctx: MutationCtx, code: string, key: string, role: "you" | "them") {
  checkKey(key);
  const door = await doorByCode(ctx, code);
  if (!door) throw new ConvexError(GONE);
  if (roleOf(door, key) !== role) throw new ConvexError("You're only watching this one.");
  return door;
}

export const start = mutation({
  args: { key: v.string(), person: s.person },
  returns: v.object({ code: v.string() }),
  handler: async (ctx, { key, person }) => {
    const door = await build(ctx, key, person, "solo");
    await open(ctx, door);
    return { code: door.code };
  },
});

export const invite = mutation({
  args: { key: v.string(), person: s.person },
  returns: v.object({ code: v.string() }),
  handler: async (ctx, { key, person }) => ({ code: (await build(ctx, key, person, "friend")).code }),
});

/** The first other person to open the link plays them. Anybody after that is watching. */
export const join = mutation({
  args: { code: v.string(), key: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, key }) => {
    checkKey(key);
    const door = await doorByCode(ctx, code);
    if (!door) throw new ConvexError(GONE);
    if (door.phase === "waiting" && key !== door.you) await open(ctx, door, key);
    return null;
  },
});

const vView = v.object({
  code: v.string(), mode: s.mode, role: v.union(v.literal("you"), v.literal("them"), v.literal("watcher")), phase: s.phase, person: s.person,
  endsAt: v.union(v.number(), v.null()), /** When the chat would have ended, if they've gone early. */ before: v.union(v.number(), v.null()), twist: v.union(s.twist, v.null()), suspicion: v.number(), lines: v.array(s.line), thinking: v.boolean(), goes: v.number(),
  name: v.union(v.string(), v.null()), /** Their name, once they've let it out themselves. For the notepad. */ heard: v.union(v.string(), v.null()), ending: v.union(v.null(), v.object({ how: s.how, called: v.union(v.string(), v.null()) })), joined: v.boolean(),
  clues: v.array(v.string()), wondering: v.boolean(), tells: v.array(v.string()),
  voice: v.union(v.null(), v.object({ line: v.number(), coming: v.boolean(), clips: v.array(v.union(v.string(), v.null())) })),
  paper: v.union(v.null(), v.object({ text: v.string(), site: v.string(), url: v.string(), picture: v.optional(v.string()) })),
});

/** What one phone shows. The name is only in it if they're the one hiding it, or it's all over. */
export const view = query({
  args: { code: v.string(), key: v.string() },
  returns: v.union(vView, v.null()),
  handler: async (ctx, { code, key }): Promise<(Required<GameView> & { paper: { url: string } | null; heard: string | null; before: number | null; voice: Awaited<ReturnType<typeof forPhone>> }) | null> => {
    const door = await doorByCode(ctx, code);
    if (!door) return null;
    const { mode, phase, person, suspicion, goes, name = "" } = door, role = roleOf(door, key), mine = role === "you";
    // A card gets passed around, so whoever opens it sees where the name slipped out, and none of what you said.
    const slip = door.lines.find((l) => l.who === "them" && says(name, l.text));
    const lines = role === "watcher" && mode === "solo" && phase === "over" ? (slip ? [slip] : []) : door.lines;
    const photo = door.paper?.picture ? await ctx.storage.getUrl(door.paper.picture) : null;
    return {
      code: door.code, mode, role, phase, person, suspicion, lines, goes,
      endsAt: door.endsAt ?? null, before: phase === "introduce" ? (door.before ?? null) : null, twist: door.twist ?? null,
      thinking: door.thinking !== undefined,
      name: role === "them" || phase === "over" ? (door.name ?? null) : null,
      heard: mode === "solo" && slip ? name : null, // the line that says it is already on your screen
      ending: door.ending ? { how: door.ending.how, called: mine ? door.ending.called : politely(door.ending.called) } : null,
      joined: door.them !== undefined,
      clues: role === "them" ? [] : (door.clues ?? []),
      wondering: !door.ending && Boolean(door.wondering),
      tells: door.ending && mine ? (door.tells ?? []) : [],
      voice: role === "watcher" && door.ending ? null : await forPhone(ctx, door),
      paper: door.paper ? { text: door.paper.text, site: door.paper.site, url: door.paper.url, ...(photo ? { picture: photo } : {}) } : null,
    };
  },
});

/** You say something. It shows straight away, and the answer follows when they've thought of one. */
export const say = action({
  args: { code: v.string(), key: v.string(), words: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, key, words }): Promise<null> => {
    const began = Date.now(), heard = await ctx.runMutation(internal.games.heard, { code, key, words });
    if (!heard) return null; // too late, or it's a friend who'll answer
    const { doorId, go, ...about } = heard, model = quickModel();
    const [smalltalk, chosen] = await Promise.all([ctx.runQuery(internal.news.today, {}), about.heard < 2 && about.gossip.some((g) => g.sent) ? fitting(ctx, key, about.person, about.said) : null]);
    // Supermemory's pick comes first. The plain match covers for it, and for anything too new for it to have read.
    const place = (id: string) => { const at = chosen?.indexOf(id) ?? -1; return at < 0 ? 99 : at; };
    const gossip = about.gossip.map((g) => ({ ...g, fits: place(g.id) < 99 || plainFit(g, about.said) })).sort((a, b) => place(a.id) - place(b.id));
    const input = { ...about, smalltalk, gossip };
    const parts: Infer<typeof vPart>[] = [{ part: "hear", from: began, to: Date.now() }];
    let asked = false, came = false;
    const said: Answer = await answer(input, async (system, user) => {
      // Counted here, so it's every real question to the AI and nothing else. Without it, the brain has lines of its own.
      if (!model || !(await allowed(ctx, "Reply"))) throw new Error("No AI to ask");
      asked = true;
      const from = Date.now();
      try {
        const text = await model(system, user);
        came = true;
        return text;
      } finally { parts.push({ part: "ask", from, to: Date.now() }); }
    }).catch((error: unknown) => {
      console.warn("The brain fell over:", error instanceof Error ? error.name : "unknown"); // never what was said
      return { text: pick(LOST), mood: "puzzled" as const, suspicion: about.suspicion, slipped: false, trick: "" };
    });
    const { text, mood, suspicion, clue, told, spent, eased, wondering } = said, from = Date.now();
    await ctx.runMutation(internal.games.answered, { doorId, go, text, mood, suspicion, clue, told, spent, eased, wondering, whose: await connection(ctx) });
    if (asked) {
      await ctx.scheduler.runAfter(0, internal.alerts.timing, { parts: [...parts, { part: "keep", from, to: Date.now() }], ok: came, person: about.person });
      if (!came) await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "reply-failed" });
    }
    return null;
  },
});

/** Saves what you said, and hands over what they need to answer it. Null if there's nothing to answer. */
export const heard = internalMutation({
  args: { code: v.string(), key: v.string(), words: v.string() },
  returns: v.union(v.null(), v.object({ doorId: v.id("doors"), go: v.number(), person: s.person, name: v.string(), lines: v.array(s.line), said: v.string(), suspicion: v.number(), worn: v.array(v.string()), clues: v.array(v.string()), paper: v.union(v.string(), v.null()), memories: v.array(v.string()), gossip: v.array(vHeard), heard: v.number(), slack: v.boolean(), first: v.boolean(), left: v.number() })),
  handler: async (ctx, { code, key, words }) => {
    const door = await mine(ctx, code, key, "you"), said = trimTo(words, MAX_WORDS);
    if (!said || !during(door, "door")) return null;
    if (door.thinking !== undefined) throw new ConvexError("Hang on, let them answer.");
    if (door.goes >= MAX_GOES || door.lines.length >= MAX_LINES) throw new ConvexError("That's plenty of chat. Time to introduce them.");
    const go = door.goes + 1, solo = door.mode === "solo";
    await ctx.db.patch("doors", door._id, { goes: go, lines: [...door.lines, { who: "you", text: said }], ...(solo ? { thinking: go } : {}) });
    if (!solo) return null;
    // If the AI's slow, or the server restarts, this answers instead. The real one is then too late to count.
    await ctx.scheduler.runAfter(PATIENCE, internal.games.answered, { doorId: door._id, go, text: pick(LOST), mood: "puzzled", suspicion: door.suspicion });
    const { person, name = "", lines, suspicion, wary = [], clues = [], paper, memories = [], heard = 0, slack = false } = door;
    return { doorId: door._id, go, person, name, lines, said, suspicion, worn: wary, clues, paper: paper?.text ?? null, memories, gossip: await heardBy(ctx, key, person, name), heard, slack, first: (await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", key)).order("asc").first())?._id === door._id, left: door.endsAt ? Math.max(0, Math.round((door.endsAt - Date.now()) / 1000)) : 0 }; // nobody should lose their first game for not knowing the rules
  },
});

/** Their answer, if you're both still at the door and it's still the one being waited for. */
export const answered = internalMutation({
  args: { doorId: v.id("doors"), go: v.number(), text: v.string(), mood: s.mood, suspicion: v.number(), clue: v.optional(v.string()), told: v.optional(v.string()), spent: v.optional(v.string()), eased: v.optional(v.boolean()), wondering: v.optional(v.boolean()), whose: v.optional(v.union(v.string(), v.null())) },
  returns: v.null(),
  handler: async (ctx, { doorId, go, text, mood, suspicion, clue, told, spent, eased, wondering, whose = null }) => {
    const door = await ctx.db.get("doors", doorId);
    if (!door || door.phase !== "door" || door.thinking !== go) return null;
    const now = Math.max(0, Math.min(CAUGHT, suspicion)), lines = [...door.lines, { who: "them" as const, text, mood }];
    const { clues = [], tells = [], name = "" } = door, yours = door.lines.findLast((l) => l.who === "you")?.text;
    // A clue can only have the name in it once they've said the name out loud.
    const fair = clue && !clues.includes(clue) && (!says(name, clue) || lines.some((l) => l.who === "them" && says(name, l.text)));
    const id = told ? ctx.db.normalizeId("gossip", told) : null, gossip = id ? await ctx.db.get("gossip", id) : null;
    if (gossip) await tellOnce(ctx, gossip._id);
    const wary = door.wary?.filter((t) => t !== spent); // one more go, and it works again
    await ctx.db.patch("doors", doorId, {
      thinking: undefined, suspicion: now, lines, wondering,
      wary,
      ...(eased ? { slack: false } : {}),
      ...(gossip ? after({ ...door, wary }, gossip.fact, spent) : {}),
      ...(fair ? { clues: [...clues, trimTo(clue, 60)] } : {}),
      ...(now > door.suspicion && yours ? { tells: [...tells, yours] } : {}),
    });
    await voice(ctx, { doorId, person: door.person, line: lines.length - 1, text, mood, whose });
    if (now >= CAUGHT) await finish(ctx, door, "caught");
    return null;
  },
});

/** A friend answering as them. If they say the name out loud, that's their funeral. */
export const reply = mutation({
  args: { code: v.string(), key: v.string(), words: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, key, words }) => {
    const door = await mine(ctx, code, key, "them"), text = trimTo(words, MAX_WORDS);
    if (!text || !during(door, "door")) return null;
    if (door.lines.length >= MAX_LINES) throw new ConvexError("That's plenty of chat. Wait for your name.");
    await ctx.db.patch("doors", door._id, { lines: [...door.lines, { who: "them", text }] });
    return null;
  },
});

/** Your partner's here early. */
export const ready = mutation({
  args: { code: v.string(), key: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, key }) => {
    const door = await mine(ctx, code, key, "you");
    if (!during(door, "door")) return null;
    await ctx.db.patch("doors", door._id, { before: door.endsAt, spare: secondsTo(door.endsAt) });
    await move(ctx, door, "introduce", NAME_SECONDS);
    return null;
  },
});

/**
 * "Not yet!" Back to chatting, with the clock where it would have been anyway, so there's never any time to be gained.
 * That clock's own message is still on its way. It's ignored while they're introducing, and counts again after this.
 */
export const notYet = mutation({
  args: { code: v.string(), key: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, key }) => {
    const door = await mine(ctx, code, key, "you"), { before } = door;
    if (!during(door, "introduce") || !before || before <= Date.now()) return null;
    await ctx.db.patch("doors", door._id, { phase: "door", endsAt: before, before: undefined, spare: undefined });
    return null;
  },
});

/** "This is..." One go, and it's over. */
export const introduce = mutation({
  args: { code: v.string(), key: v.string(), words: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, key, words }) => {
    const door = await mine(ctx, code, key, "you");
    if (!during(door, "door", "introduce")) return null;
    if (asksInstead(words)) throw new ConvexError("Just the name!");
    const called = trimTo(nameIn(trimTo(words, MAX_WORDS)), 30);
    if (!called) throw new ConvexError("Nobody caught that. Say the name again.");
    await finish(ctx, door, sameName(called, door.name ?? "") ? "right" : "wrong", called);
    return null;
  },
});

/** The clock. If they've already moved on, there's nothing to do. */
export const timeUp = internalMutation({
  args: { doorId: v.id("doors"), phase: v.union(v.literal("door"), v.literal("introduce")), /** Which clock this is. If the time's been moved since, there's a newer one. */ endsAt: v.optional(v.number()) },
  returns: v.null(),
  handler: async (ctx, { doorId, phase, endsAt }) => {
    const door = await ctx.db.get("doors", doorId);
    if (door?.phase !== phase || (endsAt !== undefined && door.endsAt !== endsAt)) return null;
    if (phase === "door") await move(ctx, door, "introduce", NAME_SECONDS);
    else await finish(ctx, door, "silent");
    return null;
  },
});

/** Something holds your partner up, or hurries them along, and the clock moves. Once a round at most, and never while an answer's being thought of. */
export const twist = internalMutation({
  args: { doorId: v.id("doors"), kind: s.twistKind },
  returns: v.null(),
  handler: async (ctx, { doorId, kind }) => {
    const door = await ctx.db.get("doors", doorId), now = Date.now();
    if (door?.phase !== "door" || door.twist || !door.endsAt) return null;
    const at = SECONDS - (door.endsAt - now) / 1000, { seconds } = TWISTS[kind], endsAt = door.endsAt + seconds * 1000;
    if (at > TWIST_TO + 1 || Math.min(door.endsAt, endsAt) - now < TWIST_CLEAR * 1000) return null;
    if (door.thinking !== undefined) { await ctx.scheduler.runAfter(1000, internal.games.twist, { doorId, kind }); return null; }
    await ctx.db.patch("doors", doorId, { endsAt, twist: { at: Math.round(at * 10) / 10, seconds, kind } });
    await ctx.scheduler.runAt(endsAt, internal.games.timeUp, { doorId, phase: "door", endsAt }); // the old one finds it's out of date
    return null;
  },
});

const vCard = v.object({ code: v.string(), person: s.person, name: v.string(), called: v.union(v.string(), v.null()), how: s.how, message: v.string(), goes: v.number(), at: v.number(), spare: v.optional(v.number()) });
const showCard = ({ code, person, name, called, how, message, goes, at, spare }: Doc<"cards">): CardView => ({ code, person, name, called, how, message, goes, at, ...(spare ? { spare } : {}) });

export const cards = query({
  args: { key: v.string() },
  returns: v.array(vCard),
  handler: async (ctx, { key }) => (await ctx.db.query("cards").withIndex("by_key", (q) => q.eq("key", key)).order("desc").take(12)).map(showCard),
});

export const card = query({
  args: { code: v.string() },
  returns: v.union(vCard, v.null()),
  handler: async (ctx, { code }) => {
    const found = await ctx.db.query("cards").withIndex("by_code", (q) => q.eq("code", code.toUpperCase())).unique();
    return found ? showCard(found) : null;
  },
});

/** What the street's been calling them. It changes on everybody's screen as each game ends. */
export const street = query({
  args: { person: s.person },
  returns: v.object({ day: v.string(), played: v.number(), right: v.number(), names: v.array(v.object({ name: v.string(), count: v.number() })) }),
  handler: async (ctx, { person }) => await nowCalled(ctx, person),
});

/** What a friend's about to be told, from where they're standing. */
const FORGOTTEN: Record<PersonId, string> = {
  neighbour: "Your neighbour's forgotten your name. Don't tell them.",
  gym: "Somebody at the gym's forgotten your name. Don't tell them.",
  boss: "Your dinner guest's forgotten your name. Don't tell them.",
};

/** The words for a link in a chat. The name only turns up once the game's over. */
export const preview = internalQuery({
  args: { code: v.string() },
  returns: v.object({ title: v.string(), text: v.string() }),
  handler: async (ctx, { code }) => {
    const door = await doorByCode(ctx, code);
    if (door?.ending) {
      const { how } = door.ending, called = politely(door.ending.called);
      if (how === "right") return { title: `A Christmas card, with love from ${door.name}`, text: "They got the name right. It was close." };
      if (how === "wrong") return { title: `A Christmas card, with love from ${called}, apparently`, text: `It's ${door.name}. It's always been ${door.name}.` };
      return { title: `A Christmas card from ${door.name}. Yes, ${door.name}`, text: how === "caught" ? "They noticed." : "There was a very long silence." };
    }
    if (door?.mode === "friend") return { title: FORGOTTEN[door.person], text: door.phase === "waiting" ? "Open the door, get a secret name, and give nothing away for about 90 seconds." : "It's happening right now. Come and watch." };
    return { title: TITLE, text: "You've known him six years. You've got about 90 seconds to find out his name without asking." };
  },
});

/** Everything's thrown away after a week, a few at a time. */
export const tidy = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const cutoff = Date.now() - WEEK, SOME = 25;
    const doors = await ctx.db.query("doors").withIndex("by_creation_time", (q) => q.lt("_creationTime", cutoff)).take(SOME);
    for (const door of doors) {
      if (door.mode === "friend") await presence.removeRoom(ctx, door.code);
      await ctx.db.delete("doors", door._id);
    }
    const cards = await ctx.db.query("cards").withIndex("by_creation_time", (q) => q.lt("_creationTime", cutoff)).take(SOME);
    for (const card of cards) await ctx.db.delete("cards", card._id);
    const news = await ctx.db.query("news").withIndex("by_creation_time", (q) => q.lt("_creationTime", cutoff)).take(SOME);
    for (const day of news) await forget(ctx, day);
    const street = await ctx.db.query("street").withIndex("by_creation_time", (q) => q.lt("_creationTime", cutoff)).take(SOME);
    for (const row of street) await ctx.db.delete("street", row._id);
    if ((await tidyClips(ctx)) || [doors, cards, news, street].some((list) => list.length === SOME)) await ctx.scheduler.runAfter(0, internal.games.tidy, {});
    else {
      await ctx.scheduler.runAfter(0, internal.memory.forget, {});
      await ctx.scheduler.runAfter(0, internal.alerts.tidied, {});
    }
    return null;
  },
});
