/**
 * A round of Have You Two Met?, start to finish.
 *   start      picks a name nobody's sent, and books the clock (our own component, convex-pausable-clock)
 *   think      you're still holding the button: AssemblyAI's words so far come here, and he starts on an answer and his voice
 *   say        you've let go: saves your line, uses that answer if you said what he expected, and asks Claude if not
 *   answered   saves his line, what it earned, any strike, and starts the clock again. Hearing his name wins
 *   introduce  your partner's here, and you say who he is
 *   finish     the ending, the card, and the gossip Supermemory passes on to the next one
 *   view       the one live query every phone watches. It leaves the name out till it's over
 * What he says is in shared/brain.ts, and the three strikes are in shared/strikes.ts. When a partner fails, alerts.ts tells Sentry.
 */
import { TITLE } from "../shared/title.ts";
import { createFunctionHandle } from "convex/server";
import { ConvexError, v, type Infer } from "convex/values";
import { alike, draw, TWIST_CLEAR, TWIST_TO, TWISTS } from "../shared/arrival.ts";
import { afterwards, asking, feels, PAUSE_FROM } from "../shared/met.ts";
import { answer, type Answer, type Asked, nameIn, opener, openerFor, sameName, says } from "../shared/brain.ts";
import { strikes } from "../shared/strikes.ts";
import { CAUGHT, FIRST_SECONDS, FRIEND_SECONDS, MAX_WORDS, MID_WORD, NAME_SECONDS, PARTNER, SAVE_SECONDS, SECONDS, waitFor, type CardView, type Ending, type GameView, type PersonId, type Who } from "../shared/game.ts";
import { greeting, isGood, plainFit, safe, type Fact, type Went } from "../shared/gossip.ts";
import { asksInstead, changedTo, knownNames } from "../shared/names.ts";
import { PEOPLE } from "../shared/people.ts";
import { nextFront, sort } from "../shared/fronts.ts";
import { QUIT_CARDS } from "../shared/quitting.ts";
import { callWith } from "../shared/asked.ts";
import { rings, seedFrom } from "../shared/ringing.ts";
import { byId, pickTonight } from "../shared/tonight.ts";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { action, type ActionCtx, internalMutation, internalQuery, mutation, query, type MutationCtx } from "./_generated/server";
import { newTrace, vTrace, type vPart } from "./alerts";
import type { Clock } from "convex-pausable-clock";
import { presence } from "./lib/here.ts";
import { comeRound, seen, tidyGuests } from "./guests";
import { checkKey, doorByCode, roleOf, trimTo } from "./lib/host.ts";
import { quickModel } from "./lib/outside.ts";
import { called as nowCalled, count, ordinary } from "./lib/street.ts";
import { lastWords, LOST } from "./lib/speech.ts";
import { aloud, politely } from "./lib/polite.ts";
import { quotes } from "./lib/quote.ts";
import { allowed, connection } from "./limits";
import { fitting, grudge, heardBy, keep, tellOnce, vHeard } from "./memory";
import { forget, storyFor } from "./news";
import * as s from "./schema";
import { offerPair } from "./twos";
import { asideFor, forPhone, tidyClips, voice } from "./speech";

/**
 * One round at one front door. The name and the clock are kept here, and `view` decides what each phone's sent.
 *
 * Your voice turns into words on your phone (AssemblyAI, src/ears.ts, with a pass from voice.ts), and they arrive at `say`.
 * `say` asks Claude for an answer through shared/brain.ts, which never sends it his name (tests/never-told.test.ts).
 * Then `answered` checks it's still wanted, and speech.ts has it read out (ElevenLabs).
 * The gossip's in memory.ts (Supermemory), the paper's in news.ts (Firecrawl), and how long it all took goes to alerts.ts (Sentry).
 */
const LETTERS = "BCDFGHJKLMNPQRSTVWXZ"; // no vowels, so no accidental words
export const MAX_GOES = 30; // more than anybody can say in one round, and each one costs money
const MAX_LINES = 80;
const GOSSIPS_FIRST = 0.35;
const PATIENCE = 12_000; // how long the AI gets before they just say something
const SPEAKING = 8_000; // and the longest he's given to say it
const MID = 3_000; // heard from this lately, and they're still saying it
const WEEK = 7 * 24 * 60 * 60 * 1000;
const GONE = "That link has run out.";

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;

/** A new door, shut, with nobody at it yet. */
async function build(ctx: MutationCtx, key: string, person: Who, mode: "solo" | "friend", { guest, from }: Pick<Doc<"doors">, "guest" | "from"> = {}): Promise<Doc<"doors">> {
  checkKey(key);
  if (!(await allowed(ctx, "Start"))) throw new ConvexError("That's a lot of front doors for one day. Try again tomorrow.");
  // The code decides what your partner's wearing, so it's one that looks nothing like last time.
  const last = await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", key)).order("desc").first();
  let code: string, tries = 0;
  do code = Array.from({ length: 8 }, () => pick([...LETTERS])).join(""); while ((last && alike(code, last.code) && tries++ < 50) || (await doorByCode(ctx, code)));
  const id = await ctx.db.insert("doors", { code, mode, person, ...(guest ? { guest, from } : {}), you: key, phase: "waiting", suspicion: 0, lines: [], goes: 0 });
  return (await ctx.db.get("doors", id))!;
}

/** What changes once they've passed on a bit of gossip: a trick they'll be ready for, or a little goodwill. */
function after(door: Doc<"doors">, fact: Fact<Who>, spent?: string): Partial<Doc<"doors">> {
  const trick = (fact.kind === "trick" || fact.kind === "keen") && fact.what !== spent;
  return { heard: (door.heard ?? 0) + 1, ...(trick ? { wary: [...(door.wary ?? []), fact.what] } : {}), ...(isGood(fact) ? { slack: true } : {}) };
}

/** Picks a name this player hasn't had lately, and starts the clock. */
async function open(ctx: MutationCtx, door: Doc<"doors">, them?: string, /** Something about what they love is still being looked up, and it'll bring its own paper. */ waiting = false) {
  const lately = await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", door.you)).order("desc").take(8);
  // On your own, they've got something to say for themselves, and it might be about today's paper.
  const alone = door.mode === "solo", had = lately.filter((d) => d._id !== door._id).flatMap((d) => [...(d.paper ? [d.paper.text] : []), ...(d.turned ?? [])]);
  // Somebody made up has their own true thing to talk about, if there was time to find one.
  const { person, guest } = door, paper = guest?.fact ?? (alone && !waiting ? await storyFor(ctx, had) : null);
  // Somebody rang them about you, and you saw it happen, so it's the first thing they say.
  const caller = alone ? lately.find((d) => d.rang?.to === person && !d.rang.told) : undefined, rang = caller?.rang;
  const used = lately.map((d) => d.name), names = (guest || person === "guest" ? [guest?.name ?? ""] : PEOPLE[person].names).filter((n) => !rang || safe(rang.fact, n)), fresh = names.filter((n) => !used.includes(n)), name = pick(fresh.length ? fresh : names);
  const memories = alone ? grudge(lately.find((d) => d._id !== door._id && d.mode === "solo" && d.person === person && d.from === door.from), name) : [];
  // Their last few rounds together, so tonight's something else, and nothing's said twice.
  const rounds = alone ? (await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", door.you)).order("desc").take(30)).filter((d) => d._id !== door._id && d.mode === "solo" && d.person === person).slice(0, 12) : [], recent = rounds.slice(0, 3);
  const tonight = alone && person !== "guest" ? pickTonight(person, recent.map((d) => d.tonight), Math.random()) : undefined, past = recent.flatMap((d) => d.lines.filter((l) => l.who === "them").map((l) => l.text));
  // Otherwise, now and then the first thing they say is what somebody else said about you.
  const [gossip] = rang ? [{ ...rang.fact, id: rang.gossip }] : alone && person !== "guest" && Math.random() < GOSSIPS_FIRST ? await heardBy(ctx, door, name) : [];
  const hello = () => (person === "guest" ? "" : greeting(person, gossip!, Math.floor(Math.random() * 1000), Boolean(rang)));
  // The first thing somebody made up says to you was got ready before they knocked. After that it's a different one.
  let text = guest ? openerFor(guest, lately.some((d) => d._id !== door._id && d.from === door.from) ? door.code : (door.from ?? door.code)) : person === "guest" ? "" : gossip ? hello() : alone ? opener(person, paper, door.code, memories, tonight, [...past, ...rounds.flatMap((d) => d.lines.slice(0, 1).map((l) => l.text))]) : "";
  for (let i = 0; gossip && i < 20 && past.some((l) => l.startsWith(text)); i++) text = hello();
  if (gossip && tonight) text = `${text} ${tonight.brief}`;
  const lines = alone ? [{ who: "them" as const, text, mood: "warm" as const }] : [];
  await ctx.db.patch("doors", door._id, { them, lines, name, memories, ...(alone ? { past } : {}), ...(tonight ? { tonight: tonight.id } : {}), ...(paper ? { paper } : {}), ...(gossip ? after(door, gossip) : {}), ...(rang ? { heard: 0 } : {}) }); // the call's extra, so there's still as much for Supermemory to choose
  if (gossip) await tellOnce(ctx, gossip.id, door);
  if (caller && rang) await ctx.db.patch("doors", caller._id, { rang: { ...rang, told: true } });
  // Everybody's first game's a slow one. The clock starts when they've finished saying hello.
  const total = !alone ? FRIEND_SECONDS : lately.length === 1 ? FIRST_SECONDS : SECONDS;
  await ctx.db.patch("doors", door._id, { total });
  await move(ctx, door, "door", total, alone ? waitFor(text) : 0);
  const turn = draw(door.code, Math.random);
  if (turn) await ctx.scheduler.runAfter(turn.at * 1000, internal.games.twist, { doorId: door._id, kind: turn.kind, due: turn.at });
  if (alone) await voice(ctx, { doorId: door._id, person, voiceId: guest?.voice, line: 0, text, mood: "warm", whose: await connection(ctx) });
}

/** What's left of their own time, in milliseconds. It doesn't go down while the clock's stopped. */
const leftOf = ({ endsAt = 0, resumes = 0 }: Doc<"doors">) => endsAt - Math.max(Date.now(), resumes);

const clock = components.pausableClock.lib;
/** The door keeps a copy of its clock, saved in the same go, so a phone's `view` has only the one thing to read. */
const copied = ({ endsAt, from, setAt }: Clock): Partial<Doc<"doors">> => ({ endsAt: endsAt ?? undefined, resumes: from !== null && from > setAt ? from : undefined, setAt, timed: true });

/** Starts the clock again: `left` milliseconds, from `wait` milliseconds from now. There's one for each door, so any older one's gone. */
async function setClock(ctx: MutationCtx, door: Doc<"doors">, phase: "door" | "introduce", left: number, wait = 0, more: Partial<Doc<"doors">> = {}) {
  const set = await ctx.runMutation(clock.start, { key: door._id, seconds: left / 1000, onDone: await createFunctionHandle(internal.games.rung), ...(wait ? { at: Date.now() + wait } : {}) });
  await ctx.db.patch("doors", door._id, { ...more, phase, ...copied(set) });
}

/** Stops it, lets it go or moves it. A round from before the clock was a component hands its time over first. */
async function change(ctx: MutationCtx, door: Doc<"doors">, how: () => Promise<Clock | null>, more: Partial<Doc<"doors">> = {}) {
  if (!door.timed) await setClock(ctx, door, door.phase === "introduce" ? "introduce" : "door", leftOf(door), Math.max(0, (door.resumes ?? 0) - Date.now()));
  const set = await how();
  if (set) await ctx.db.patch("doors", door._id, { ...more, ...copied(set) }); // otherwise the time's up, and it's about to say so
}

/** The next part, with its own clock. The clock's here, not on anybody's phone. */
const move = (ctx: MutationCtx, door: Doc<"doors">, phase: "door" | "introduce", seconds: number, wait = 0) => setClock(ctx, door, phase, seconds * 1000, wait * 1000, { phase, thinking: undefined, busy: undefined, grace: undefined });

/** They're here, and they ask. The clock for the name starts once they've said it. */
async function arrive(ctx: MutationCtx, door: Doc<"doors">, seconds: number) {
  const text = asking(door.code);
  await move(ctx, door, "introduce", seconds, waitFor(text));
  await voice(ctx, { doorId: door._id, person: "partner", line: 0, text, mood: "warm", whose: await connection(ctx) });
}

/** Whole seconds they've got to spare, if there are any. */
const spareOf = (door: Doc<"doors">) => { const left = Math.floor(leftOf(door) / 1000); return left > 0 ? left : undefined; };

const LATELY = 60; // cards, looking back for the pictures they've had
/** A card they haven't had, or the one they had longest ago. */
async function newest(ctx: MutationCtx, door: Doc<"doors">, from: string[]): Promise<string> {
  const had = (await ctx.db.query("cards").withIndex("by_key", (q) => q.eq("key", door.you)).order("desc").take(30)).filter((c) => c.person === door.person);
  const ago = (m: string) => { const at = had.findIndex((c) => m.replaceAll("{name}", c.name).replaceAll("{called}", c.called ?? c.name) === c.message); return at < 0 ? 99 : at; };
  const most = Math.max(...from.map(ago));
  return pick(from.filter((m) => ago(m) === most));
}

/** However it went, there's a card. */
async function finish(ctx: MutationCtx, door: Doc<"doors">, how: Ending, called: string | null = null, { gaveUp = false, pause, first }: { gaveUp?: boolean; pause?: number; /** What they said before his face fell, if it isn't what they ended up with. */ first?: string } = {}) {
  const { person, guest, name = "" } = door, cards = person === "guest" ? guest!.cards : PEOPLE[person].cards;
  const left = how !== "right" ? undefined : door.phase === "door" ? spareOf(door) : door.spare; // only if they went before the clock did
  const spare = first && left ? Math.floor(left / 2) || undefined : left; // saved by his face, so it's worth half
  const shown = politely(called), message = (await newest(ctx, door, gaveUp ? (person === "guest" ? guest!.cards.caught : QUIT_CARDS[person]) : cards[how])).replaceAll("{name}", () => name).replaceAll("{called}", () => shown ?? name);
  await ctx.db.patch("doors", door._id, { phase: "over", endsAt: undefined, resumes: undefined, thinking: undefined, past: undefined, ending: { how, called, ...(first ? { first } : {}) }, fall: undefined, aside: undefined, timed: undefined }); // the copy of the past is only for while they're talking
  await ctx.runMutation(clock.stop, { key: door._id });
  const had = (await ctx.db.query("cards").withIndex("by_key", (q) => q.eq("key", door.you)).order("desc").take(LATELY)).filter((c) => c.person === door.person).map((c) => c.front ?? 0);
  await ctx.db.insert("cards", { front: nextFront(person, had, Math.random), key: door.you, code: door.code, person, ...(guest ? { guest: seen(guest) } : {}), name, called: shown, ...(first ? { first: politely(first)! } : {}), how, message, goes: door.goes, at: Date.now(), spare, pause, extra: spare && door.total && door.total > SECONDS ? door.total - SECONDS : undefined });
  // Whatever you called him, your partner believes you. If you gave up, they never got here. What's said between friends is never sent to be spoken.
  if (!gaveUp) await voice(ctx, { doorId: door._id, person: "partner", line: 1, text: afterwards(how, door.code, aloud(how === "right" ? name : door.mode === "solo" ? called : null)), mood: feels(how), whose: await connection(ctx) });
  if (door.mode !== "solo") return;
  const goodbye = async () => { if (how !== "caught") await voice(ctx, { doorId: door._id, person, voiceId: guest?.voice, line: door.lines.length, text: lastWords(how, name), mood: ({ right: "delighted", wrong: "hurt", silent: "puzzled" } as const)[how], whose: await connection(ctx) }); }; // that one's been said already
  // One true thing and one made up: a guest's own if they've got one, or today's.
  await offerPair(ctx, door);
  if (person !== "guest") await count(ctx, person, how, called); // the board and the phone are only for the three who live round here
  const kept = await keep(ctx, door, gaveUp ? "caught" : how, called, first); // they do know you'd forgotten
  if (kept && person !== "guest" && kept.fact.from !== "guest") await ctx.db.patch("doors", door._id, { rang: { to: rings(person), fact: { from: kept.fact.from, kind: kept.fact.kind as Went, what: kept.fact.what }, gossip: kept.id } });
  await goodbye();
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
  args: { key: v.string(), person: s.who, /** Which one, if they're made up: see guests.ts. */ guest: v.optional(v.string()) },
  returns: v.object({ code: v.string() }),
  handler: async (ctx, { key, person, guest }) => {
    if (person === "guest") checkKey(key);
    const them = person === "guest" ? await comeRound(ctx, guest ?? "", key) : undefined;
    const door = await build(ctx, key, person, "solo", them);
    await open(ctx, door, undefined, them?.waiting);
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
  code: v.string(), mode: s.mode, role: v.union(v.literal("you"), v.literal("them"), v.literal("watcher")), phase: s.phase, person: s.who, guest: v.union(s.guestSeen, v.null()), /** Where to send a friend for them. */ from: v.union(v.string(), v.null()),
  endsAt: v.union(v.number(), v.null()), resumes: v.union(v.number(), v.null()), setAt: v.union(v.number(), v.null()), total: v.number(), grace: v.boolean(), /** When the chat would have ended, if they've gone early. */ before: v.union(v.number(), v.null()), twist: v.union(s.twist, v.null()), tonight: v.union(v.string(), v.null()), suspicion: v.number(), lines: v.array(s.line), thinking: v.boolean(), goes: v.number(),
  name: v.union(v.string(), v.null()), /** Their name, once they've let it out themselves. For the notepad. */ heard: v.union(v.string(), v.null()), ending: v.union(v.null(), v.object({ how: s.how, called: v.union(v.string(), v.null()), /** What the card says, which anybody could see. */ shown: v.union(v.string(), v.null()), first: v.optional(v.string()) })), /** How he took the name they've started to say. */ fell: v.union(v.literal("warm"), v.literal("cold"), v.null()), joined: v.boolean(),
  clues: v.array(v.string()), wondering: v.boolean(), /** They let your last one go. */ spared: v.boolean(), tells: v.array(v.string()),
  quit: v.union(v.null(), v.object({ by: v.union(v.literal("you"), v.literal("them")), told: v.boolean() })),
  /** Who they rang about you afterwards, and what they said. Only yours to see. */ rang: v.union(v.null(), v.object({ to: s.person, says: v.string(), /** Something you really said. */ quote: v.union(v.string(), v.null()) })),
  /** Your own funniest questions, word for word. Only once it's over, only for you, and never kept anywhere else. */ quotes: v.union(v.null(), v.object({ card: v.union(v.string(), v.null()), asked: v.array(v.string()) })),
  /** How the AI never knew the name. Only once it's over, and only for you. */ gap: v.union(v.null(), v.object({ by: v.union(v.literal("ai"), v.literal("us"), v.literal("you"), v.null()), line: v.union(v.string(), v.null()), thrown: v.number() })),
  aside: v.union(v.null(), v.object({ line: v.number(), text: v.string(), coming: v.boolean(), clips: v.array(v.union(v.string(), v.null())) })),
  voice: v.union(v.null(), v.object({ line: v.number(), coming: v.boolean(), clips: v.array(v.union(v.string(), v.null())) })),
  paper: v.union(v.null(), v.object({ text: v.string(), site: v.string(), url: v.string(), picture: v.optional(v.string()) })),
});

/** What one phone shows. The name is only in it if they're the one hiding it, or it's all over. */
export const view = query({
  args: { code: v.string(), key: v.string() },
  returns: v.union(vView, v.null()),
  handler: async (ctx, { code, key }): Promise<(Required<GameView> & { from: string | null; paper: { url: string } | null; heard: string | null; before: number | null; rang: { to: PersonId; says: string; quote: string | null } | null; quotes: ReturnType<typeof quotes> | null; quit: { by: "you" | "them"; told: boolean } | null; gap: { by: "ai" | "us" | "you" | null; line: string | null; thrown: number } | null; voice: Awaited<ReturnType<typeof forPhone>> }) | null> => {
    const door = await doorByCode(ctx, code);
    if (!door) return null;
    const { mode, phase, person, suspicion, goes, name = "" } = door, role = roleOf(door, key), mine = role === "you";
    // A card gets passed around, so whoever opens it sees where the name slipped out, and none of what you said.
    const slip = door.lines.find((l) => l.who === "them" && says(name, l.text));
    const lines = role === "watcher" && mode === "solo" && phase === "over" ? (slip ? [slip] : []) : door.lines;
    const photo = door.paper?.picture ? await ctx.storage.getUrl(door.paper.picture) : null;
    const best = mine && phase === "over" ? quotes(door.lines, name) : null;
    return {
      code: door.code, mode, role, phase, person, guest: door.guest ? seen(door.guest) : null, from: mine ? (door.from ?? null) : null, suspicion, lines, goes,
      endsAt: door.endsAt ?? null, resumes: door.resumes ?? null, setAt: door.setAt ?? null, total: door.total ?? SECONDS, grace: Boolean(door.grace), before: phase === "introduce" && !door.fall ? (door.before ?? null) : null, twist: door.twist ?? null, tonight: byId(door.tonight)?.id ?? null,
      thinking: door.thinking !== undefined,
      name: role === "them" || phase === "over" ? (door.name ?? null) : null,
      heard: mode === "solo" && slip ? name : null, // the line that says it is already on your screen
      ending: door.ending ? { how: door.ending.how, called: mine ? door.ending.called : politely(door.ending.called), shown: politely(door.ending.called), ...(door.ending.first ? { first: mine ? door.ending.first : politely(door.ending.first)! } : {}) } : null,
      fell: phase === "introduce" && door.fall ? (door.fall.warm ? "warm" : "cold") : null,
      joined: door.them !== undefined,
      clues: role === "them" ? [] : (door.clues ?? []),
      wondering: !door.ending && Boolean(door.wondering),
      spared: mine && phase === "door" && door.thinking === undefined && door.free === goes,
      tells: door.ending && mine ? (door.tells ?? []) : [],
      quit: door.quit ?? null,
      rang: mine && door.rang ? { to: door.rang.to, ...callWith(door.rang.fact, seedFrom(door.code), best?.asked.slice(1) ?? []) } : null, // the best one's on the card
      quotes: best,
      gap: mine && mode === "solo" && phase === "over" && !(door.quit && !door.quit.told) ? { by: door.gap?.by ?? null, line: door.gap?.line ?? null, thrown: door.thrown ?? 0 } : null,
      aside: await asideFor(ctx, door),
      voice: role === "watcher" && door.ending ? null : await forPhone(ctx, door),
      paper: door.paper ? { text: door.paper.text, site: door.paper.site, url: door.paper.url, ...(photo ? { picture: photo } : {}) } : null,
    };
  },
});

/** What they need to know to answer you. */
const vAbout = v.object({ doorId: v.id("doors"), go: v.number(), person: s.who, guest: v.optional(s.guest), name: v.string(), lines: v.array(s.line), said: v.string(), suspicion: v.number(), worn: v.array(v.string()), clues: v.array(v.string()), paper: v.union(v.string(), v.null()), memories: v.array(v.string()), gossip: v.array(vHeard), heard: v.number(), slack: v.boolean(), first: v.boolean(), left: v.number(), tonight: v.optional(v.string()), past: v.array(v.string()) });
type About = Infer<typeof vAbout>;
type Worked = { said: Answer; asked: boolean; came: boolean; checked: number };

/** Thinks of an answer. It changes nothing, so it can be done early, and thrown away. */
async function work(ctx: ActionCtx, key: string, heard: About, parts: Infer<typeof vPart>[]): Promise<Worked> {
  const { doorId: _door, go: _go, person, guest, ...about } = heard, model = quickModel();
  const recall = async () => { const from = Date.now(), got = await fitting(ctx, key, person, about.said); parts.push({ part: "recall", from, to: Date.now() }); return got; };
  const [smalltalk, chosen] = await Promise.all([ctx.runQuery(internal.news.today, {}), about.heard < 2 && about.gossip.some((g) => g.sent) ? recall() : null]);
  // Supermemory's pick comes first. The plain match covers for it, and for anything too new for it to have read.
  const place = (id: string) => { const at = chosen?.indexOf(id) ?? -1; return at < 0 ? 99 : at; };
  const gossip = about.gossip.map((g) => ({ ...g, fits: (g.clash && !g.clash.from) || place(g.id) < 99 || plainFit(g, about.said) })).sort((a, b) => Number(!!b.clash && !b.clash.from) - Number(!!a.clash && !a.clash.from) || place(a.id) - place(b.id)); // caught out just now beats everything
  const input = { ...about, smalltalk, gossip };
  let checked = 0;
  let asked = false, came = false;
  const ask = async (system: string, user: string) => {
    // Counted here, so it's every real question to the AI and nothing else. Without it, the brain has lines of its own.
    if (!model || !(await allowed(ctx, "Reply"))) throw new Error("No AI to ask");
    asked = true;
    const from = Date.now();
    if (checked) parts.push({ part: "check", from: checked, to: from }); // it wasn't good enough, so this is another go
    try {
      const text = await model(system, user);
      came = true;
      return text;
    } finally { parts.push({ part: "ask", from, to: (checked = Date.now()) }); }
  };
  const said: Answer = await answer({ ...input, person, ...(guest ? { guest } : {}) }, ask).catch((error: unknown) => {
    console.warn("The brain fell over:", error instanceof Error ? error.name : "unknown"); // never what was said
    return { text: pick(LOST), mood: "puzzled" as const, suspicion: about.suspicion, slipped: false, trick: "" };
  });
  return { said: strikes({ ...input, person: guest ?? person } as Asked, said, known), asked, came, checked };
}

/** The same words, whatever the full stops and capitals did while they were being tidied up. */
const gistOf = (words: string) => words.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const AHEADS = 3; // goes at guessing what you're about to say, for each thing you say
const KEPT = 60_000;

/** Starts on an answer to what you've said so far, while you're still holding the button. If that's what you turn out to have said, it's ready, and so's his voice. */
export const think = action({
  args: { code: v.string(), key: v.string(), words: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, key, words }): Promise<null> => {
    const early = await ctx.runMutation(internal.games.guessing, { code, key, words });
    if (!early) return null;
    const { id, about } = early, { person, guest } = about;
    try {
      const got = await work(ctx, key, about, []);
      await ctx.runMutation(internal.games.guessed, { id, got: JSON.stringify(got) });
      const voiceId = person === "guest" ? guest?.voice : person;
      if (voiceId) await ctx.runAction(internal.speech.prepare, { voiceId, text: got.said.text, mood: got.said.mood, whose: await connection(ctx), doorId: about.doorId });
    } catch { await ctx.runMutation(internal.games.guessed, { id }); }
    return null;
  },
});
export const guessing = internalMutation({
  args: { code: v.string(), key: v.string(), words: v.string() },
  returns: v.union(v.null(), v.object({ id: v.id("ahead"), about: vAbout })),
  handler: async (ctx, { code, key, words }) => {
    const door = await mine(ctx, code, key, "you"), said = trimTo(words, MAX_WORDS), gist = gistOf(said);
    if (!gist || MORE_NEWS.test(said) || door.mode !== "solo" || !during(door, "door") || door.thinking !== undefined || door.goes >= MAX_GOES || door.lines.length >= MAX_LINES) return null;
    const go = door.goes + 1, had = await ctx.db.query("ahead").withIndex("by_door_and_go", (q) => q.eq("doorId", door._id).eq("go", go)).collect();
    if (had.length >= AHEADS || had.some((h) => h.gist === gist)) return null;
    const id = await ctx.db.insert("ahead", { doorId: door._id, go, gist });
    await ctx.scheduler.runAfter(KEPT, internal.games.forgetGuess, { id });
    return { id, about: await aboutIt(ctx, door, key, said, go, leftOf(door)) };
  },
});
export const guessed = internalMutation({ args: { id: v.id("ahead"), got: v.optional(v.string()) }, returns: v.null(), handler: async (ctx, { id, got }) => { if (await ctx.db.get("ahead", id)) await ctx.db.patch("ahead", id, got ? { got } : { failed: true }); return null; } });
export const forgetGuess = internalMutation({ args: { id: v.id("ahead") }, returns: v.null(), handler: async (ctx, { id }) => { if (await ctx.db.get("ahead", id)) await ctx.db.delete("ahead", id); return null; } });
export const guessFor = internalQuery({
  args: { doorId: v.id("doors"), go: v.number(), gist: v.string() },
  returns: v.union(v.null(), v.object({ got: v.union(v.string(), v.null()) })),
  handler: async (ctx, { doorId, go, gist }) => { const g = (await ctx.db.query("ahead").withIndex("by_door_and_go", (q) => q.eq("doorId", doorId).eq("go", go)).collect()).find((x) => x.gist === gist); return g && !g.failed ? { got: g.got ?? null } : null; },
});
/** The answer he'd already started on, if you said what he thought you were going to. */
async function alreadyThought(ctx: ActionCtx, { doorId, go, said }: { doorId: Id<"doors">; go: number; said: string }): Promise<Worked | null> {
  for (const till = Date.now() + 5000; Date.now() < till; await new Promise((r) => setTimeout(r, 60))) {
    const g = await ctx.runQuery(internal.games.guessFor, { doorId, go, gist: gistOf(said) });
    if (!g) return null;
    if (g.got) return JSON.parse(g.got) as Worked;
  }
  return null;
}

/** You say something. It shows straight away, and the answer follows when they've thought of one. */
export const say = action({
  args: { code: v.string(), key: v.string(), words: v.string(), /** How long their last words took to turn into text, if they said it out loud. Only for the timings. */ listened: v.optional(v.number()) },
  returns: v.null(),
  handler: async (ctx, { code, key, words, listened = 0 }): Promise<null> => {
    const began = Date.now(), heard = await ctx.runMutation(internal.games.heard, { code, key, words });
    if (!heard) return null; // too late, or it's a friend who'll answer
    const { doorId, go, person } = heard;
    const trace = newTrace(), parts: Infer<typeof vPart>[] = [{ part: "save", from: began, to: Date.now() }];
    if (listened > 0 && listened < 10_000) parts.unshift({ part: "hear", from: began - listened, to: began });
    const early = await alreadyThought(ctx, heard), { said, asked, came, checked } = early ?? await work(ctx, key, heard, parts);
    const { text, mood, suspicion, clue, told, spent, eased, wondering, free, gap, thrown } = said, from = Date.now();
    await ctx.runMutation(internal.games.answered, { doorId, go, text, mood, suspicion, clue, told, spent, eased, wondering, free, gap, thrown, whose: await connection(ctx), ...(asked && !early ? { trace } : {}) });
    if (asked && !early) {
      parts.push({ part: "check", from: checked, to: from });
      await ctx.scheduler.runAfter(0, internal.alerts.timing, { parts: [...parts, { part: "keep", from, to: Date.now() }], ok: came, person, trace });
      if (!came) await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "reply-failed" });
    }
    return null;
  },
});

async function aboutIt(ctx: MutationCtx, door: Doc<"doors">, key: string, said: string, go: number, left: number): Promise<About> {
  const { person, guest, name = "", lines, suspicion, wary = [], clues = [], paper, memories = [], heard = 0, slack = false } = door;
  return { doorId: door._id, go, person, guest, name, lines, said, suspicion, worn: wary, clues, paper: paper?.text ?? null, memories, gossip: await heardBy(ctx, door, name, [...lines.filter((l) => l.who === "you").map((l) => l.text), said]), heard, slack, first: (await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", key)).order("asc").first())?._id === door._id, left: Math.max(0, Math.round(left / 1000)), ...(door.tonight ? { tonight: door.tonight } : {}), past: door.past ?? [] }; // nobody should lose their first game for not knowing the rules
}

/** Saves what you said, and hands over what they need to answer it. Null if there's nothing to answer. */
export const heard = internalMutation({
  args: { code: v.string(), key: v.string(), words: v.string() },
  returns: v.union(v.null(), vAbout),
  handler: async (ctx, { code, key, words }) => {
    let door = await mine(ctx, code, key, "you"); const said = trimTo(words, MAX_WORDS);
    if (!said || !during(door, "door")) return null;
    if (door.thinking !== undefined) throw new ConvexError("Hang on, let them answer.");
    if (door.goes >= MAX_GOES || door.lines.length >= MAX_LINES) throw new ConvexError("That's plenty of chat. Time to introduce them.");
    if (MORE_NEWS.test(said) && (await turnPage(ctx, door))) door = (await ctx.db.get("doors", door._id))!;
    const go = door.goes + 1, solo = door.mode === "solo";
    await ctx.db.patch("doors", door._id, { goes: go, lines: [...door.lines, { who: "you", text: said }], ...(solo ? { thinking: go } : {}) });
    if (!solo) return null;
    // The rest is their time, not yours. The clock stops here, and answered() says when it starts again. If that somehow never
    // comes, it starts by itself.
    const left = leftOf(door);
    await change(ctx, door, () => ctx.runMutation(clock.hold, { key: door._id, atMost: (PATIENCE + SPEAKING) / 1000 }));
    // If the AI's slow, or the server restarts, this answers instead. The real one is then too late to count.
    await ctx.scheduler.runAfter(PATIENCE, internal.games.answered, { doorId: door._id, go, text: pick(LOST), mood: "puzzled", suspicion: door.suspicion });
    return await aboutIt(ctx, door, key, said, go, left);
  },
});

/** Their answer, if you're both still at the door and it's still the one being waited for. */
export const answered = internalMutation({
  args: { doorId: v.id("doors"), go: v.number(), text: v.string(), mood: s.mood, suspicion: v.number(), clue: v.optional(v.string()), told: v.optional(v.string()), spent: v.optional(v.string()), free: v.optional(v.boolean()), gap: v.optional(v.object({ by: v.union(v.literal("ai"), v.literal("us"), v.literal("you")), line: v.optional(v.string()) })), thrown: v.optional(v.number()), eased: v.optional(v.boolean()), wondering: v.optional(v.boolean()), whose: v.optional(v.union(v.string(), v.null())), trace: v.optional(vTrace) },
  returns: v.null(),
  handler: async (ctx, { doorId, go, text, mood, suspicion, clue, told, spent, eased, wondering, free, gap, thrown = 0, whose = null, trace }) => {
    const door = await ctx.db.get("doors", doorId);
    if (!door || door.phase !== "door" || door.thinking !== go) return null;
    const now = Math.max(0, Math.min(CAUGHT, suspicion)), lines = [...door.lines, { who: "them" as const, text, mood }];
    const { clues = [], tells = [], name = "" } = door, yours = door.lines.findLast((l) => l.who === "you")?.text;
    // A clue can only have the name in it once they've said the name out loud.
    const fair = clue && !clues.includes(clue) && (!says(name, clue) || lines.some((l) => l.who === "them" && says(name, l.text)));
    const id = told ? ctx.db.normalizeId("gossip", told) : null, gossip = id ? await ctx.db.get("gossip", id) : null;
    if (gossip) await tellOnce(ctx, gossip._id, door);
    const wary = door.wary?.filter((t) => t !== spent); // one more go, and it works again
    await ctx.db.patch("doors", doorId, {
      thinking: undefined, suspicion: now, lines, wondering,
      ...(gap && !door.gap ? { gap } : {}),
      ...(thrown ? { thrown: (door.thrown ?? 0) + thrown } : {}),
      wary,
      ...(eased ? { slack: false } : {}),
      ...(free ? { free: go } : {}),
      ...(gossip ? after({ ...door, wary }, gossip.fact, spent) : {}),
      ...(fair ? { clues: [...clues, trimTo(clue, 60)] } : {}),
      ...(now > door.suspicion && yours ? { tells: [...tells, yours] } : {}),
    });
    await voice(ctx, { doorId, person: door.person, voiceId: door.guest?.voice, line: lines.length - 1, text, mood, whose, trace });
    if (now >= CAUGHT) await finish(ctx, door, "caught");
    // You've called him by his right name, out loud. That's the game: nobody should have to press a button and say it again.
    else if (gap && door.mode === "solo") await ctx.scheduler.runAfter((gap.by === "you" ? Math.min(waitFor(text), 2.4) : waitFor(text) + 1.2) * 1000, internal.games.gotIt, { doorId });
    else await change(ctx, door, () => ctx.runMutation(clock.resume, { key: doorId, at: Date.now() + waitFor(text) * 1000 }));
    return null;
  },
});

/** You've got it, whether you said it or he let it slip. Your partner's timing is perfect, so nobody has to press anything. */
export const gotIt = internalMutation({
  args: { doorId: v.id("doors") },
  returns: v.null(),
  handler: async (ctx, { doorId }) => {
    const door = await ctx.db.get("doors", doorId);
    if (door && (door.phase === "door" || door.phase === "introduce")) await finish(ctx, door, "right", door.name ?? null);
    return null;
  },
});

/** They've finished saying it, so the clock starts now. `line` is which one, so news of an old line can't cut a newer one short. It can only ever start it sooner. */
export const finished = mutation({
  args: { code: v.string(), key: v.string(), line: v.number() },
  returns: v.null(),
  handler: async (ctx, { code, key, line }) => {
    const door = await mine(ctx, code, key, "you");
    const early = (door.resumes ?? 0) - Date.now(), theirs = door.phase === "introduce";
    if (early <= 0 || door.thinking !== undefined || (theirs ? line !== PARTNER : door.phase !== "door" || line !== door.lines.length - 1)) return null;
    // The chat you could go back to has been waiting for the same thing.
    await change(ctx, door, () => ctx.runMutation(clock.resume, { key: door._id }), theirs && door.before ? { before: Math.round(door.before - early) } : {});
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
    // If they were still talking, you've cut them off, so your time starts now, once your partner's asked.
    const left = leftOf(door);
    await ctx.db.patch("doors", door._id, { before: Math.round(Date.now() + waitFor(asking(door.code)) * 1000 + left), spare: spareOf(door) });
    await arrive(ctx, door, Math.max(NAME_SECONDS, left / 1000)); // being quick never costs you time to think
    return null;
  },
});

/**
 * "Not yet!" Back to chatting, with the clock where it would have been anyway, so there's never any time to be gained.
 */
const PAGES = 6;
/** Turns the page: another of the day's stories, that they haven't had this round. True if there was one. */
async function turnPage(ctx: MutationCtx, door: Doc<"doors">): Promise<boolean> {
  const { paper, turned = [] } = door;
  if (!paper || door.guest || door.mode !== "solo" || turned.length >= PAGES) return false;
  const had = [paper.text, ...turned], next = await storyFor(ctx, had);
  if (!next || had.includes(next.text)) return false;
  await ctx.db.patch("doors", door._id, { paper: next, turned: had });
  return true;
}
export const another = mutation({
  args: { code: v.string(), key: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { code, key }) => { const door = await mine(ctx, code, key, "you"); return during(door, "door") && door.thinking === undefined ? await turnPage(ctx, door) : false; },
});
/** "Any other news?" is asking for a new story, so he has one ready before he answers. */
const MORE_NEWS = /\b(any|what|some|got|tell me)\b.{0,20}\b(other|more|else|different|another)\b.{0,24}\b(news|stor(y|ies)|headlines?|paper)\b|\b(anything|what) else\b.{0,24}\b(news|paper|happening)\b|\bturn the page\b/i;

export const notYet = mutation({
  args: { code: v.string(), key: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, key }) => {
    const door = await mine(ctx, code, key, "you"), before = (door.before ?? 0) - Math.max(0, (door.resumes ?? 0) - Date.now()); // cut your partner off, and the rest of the question isn't yours
    if (!during(door, "introduce") || door.fall || before <= Date.now()) return null; // once you've seen his face, there's no going back to ask
    await setClock(ctx, door, "door", before - Date.now(), 0, { phase: "door", before: undefined, spare: undefined, aside: undefined, busy: undefined, grace: undefined });
    return null;
  },
});

const known = (name: string) => knownNames(name).length > 0 || ordinary(name) !== null;
/** His face falls, and they've a few seconds to save it. */
const falls = (ctx: MutationCtx, door: Doc<"doors">, first: string, again: boolean) =>
  setClock(ctx, door, "introduce", SAVE_SECONDS * 1000, 0, { fall: { first, warm: false, again, since: door.fall?.since ?? door.setAt ?? Date.now() } });

/**
 * They're halfway through "This is Barry", and he's heard the name. All a phone's ever told is whether he lit up or his face fell.
 * Once a round, on their own, and only once it's time to say it, so it can't be used to go through a list.
 */
export const started = mutation({
  args: { code: v.string(), key: v.string(), words: v.string() },
  returns: v.union(v.literal("warm"), v.literal("cold"), v.null()),
  handler: async (ctx, { code, key, words }) => {
    const door = await mine(ctx, code, key, "you"), said = trimTo(words, MAX_WORDS);
    if (door.mode !== "solo" || !during(door, "introduce") || door.fall || (door.resumes ?? 0) > Date.now() || asksInstead(said)) return null;
    const first = trimTo(nameIn(said), 30);
    if (!first) return null;
    if (!sameName(first, door.name ?? "")) { await falls(ctx, door, first, false); return "cold"; }
    await ctx.db.patch("doors", door._id, { fall: { first, warm: true, again: false, since: door.setAt ?? Date.now() } });
    return "warm";
  },
});

/** "This is..." One go, and it's over, unless his face has fallen and they've not had their go at saving it. True if it's over. */
export const introduce = mutation({
  args: { code: v.string(), key: v.string(), words: v.string(), /** Seconds between your partner's question and the first sound out of you. Only a joke for the card. */ pause: v.optional(v.number()), /** Nobody could see his face while they were still typing it, so they get the same chance after. */ typed: v.optional(v.boolean()) },
  returns: v.boolean(),
  handler: async (ctx, { code, key, words, pause = 0, typed = false }) => {
    const door = await mine(ctx, code, key, "you");
    if (!during(door, "door", "introduce")) return true;
    if (asksInstead(words)) throw new ConvexError("Just the name!");
    // It can't have been longer than they've had, whatever the phone says.
    const stood = door.phase === "introduce" && pause >= PAUSE_FROM && pause <= (Date.now() - (door.fall?.since ?? door.setAt ?? 0)) / 1000 + 1 ? Math.floor(pause) : undefined;
    const { fall } = door, said = trimTo(words, MAX_WORDS), right = (name: string) => sameName(name, door.name ?? "");
    const second = fall ? trimTo(changedTo(said, fall.first, known), 30) : "";
    const called = second || (fall?.warm ? fall.first : trimTo(nameIn(said), 30)); // once he's lit up, a last-second mishearing can't undo it
    if (!called) throw new ConvexError("Nobody caught that. Say the name again.");
    const same = !fall || sameName(called, fall.first);
    // Let go before they could see it, or the microphone's changed its mind about what it heard. They get their go now.
    if (!right(called) && (fall ? !fall.warm && !fall.again && !second : typed && door.mode === "solo" && door.phase === "introduce")) { await falls(ctx, door, called, true); return false; }
    // If the first name isn't in what they said in the end, they never said it. It was misheard, and that isn't held against them.
    const first = fall && !same && (fall.again || second) ? fall.first : undefined;
    await finish(ctx, door, right(called) ? "right" : "wrong", called, { pause: stood, first });
    return true;
  },
});

/**
 * Out of a round before it's done. `tell` is giving up: he says his name, and there's a card. Otherwise you've just gone, and there
 * isn't. Either way it's over for good, for both of you if it's a friend, so nobody can see the name and then play on.
 */
export const leave = mutation({
  args: { code: v.string(), key: v.string(), tell: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { code, key, tell }) => {
    checkKey(key);
    const door = await doorByCode(ctx, code);
    if (!door) throw new ConvexError(GONE);
    const by = roleOf(door, key);
    if (by === "watcher") throw new ConvexError("You're only watching this one.");
    if (door.phase !== "door" && door.phase !== "introduce") return null;
    const told = tell && by === "you";
    await ctx.db.patch("doors", door._id, { quit: { by, told } });
    if (told) await finish(ctx, door, "silent", null, { gaveUp: true });
    else {
      await ctx.db.patch("doors", door._id, { phase: "over", endsAt: undefined, resumes: undefined, thinking: undefined, past: undefined, ending: { how: "silent", called: null }, aside: undefined, timed: undefined });
      await ctx.runMutation(clock.stop, { key: door._id });
    }
    return null;
  },
});

/** They're talking or typing right now, and the time's nearly up. */
export const stillGoing = mutation({
  args: { code: v.string(), key: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, key }) => {
    const door = await mine(ctx, code, key, "you");
    if (during(door, "introduce") && !door.grace && Date.now() - (door.busy ?? 0) > 500) await ctx.db.patch("doors", door._id, { busy: Date.now() });
    return null;
  },
});

/** What happens when the clock runs out. */
async function ranOut(ctx: MutationCtx, door: Doc<"doors">) {
  if (door.phase === "door") await arrive(ctx, door, NAME_SECONDS);
  // Never in the middle of a word. The phone says they're still going, but it's decided here, and it's only the once.
  else if (!door.grace && Date.now() - (door.busy ?? 0) <= MID) await setClock(ctx, door, "introduce", MID_WORD * 1000, 0, { grace: true });
  else if (door.fall) await finish(ctx, door, door.fall.warm ? "right" : "wrong", door.fall.first); // they did say something
  else await finish(ctx, door, "silent");
}

/** The clock's component calls this when the time's up. */
export const rung = internalMutation({
  args: { key: v.string() },
  returns: v.null(),
  handler: async (ctx, { key }) => {
    const id = ctx.db.normalizeId("doors", key), door = id && (await ctx.db.get("doors", id));
    if (door?.phase === "door" || door?.phase === "introduce") await ranOut(ctx, door);
    return null;
  },
});

/** The same, for rounds that began before the clock was a component. Their jobs were booked with these arguments. It can go once they have. */
export const timeUp = internalMutation({
  args: { doorId: v.id("doors"), phase: v.union(v.literal("door"), v.literal("introduce")), /** Which clock this is. If the time's been moved since, there's a newer one. */ endsAt: v.optional(v.number()) },
  returns: v.null(),
  handler: async (ctx, { doorId, phase, endsAt }) => {
    const door = await ctx.db.get("doors", doorId);
    if (door?.phase === phase && !door.timed && (endsAt === undefined || door.endsAt === endsAt)) await ranOut(ctx, door);
    return null;
  },
});

/**
 * Only for going back to a version from before the component: every round that's going gets its clock booked the old way. See
 * docs/going-live.md. How many there were.
 */
export const handBack = internalMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const doors = await ctx.db.query("doors").withIndex("by_timed", (q) => q.eq("timed", true)).collect();
    for (const { _id: doorId, phase, endsAt } of doors) {
      if (endsAt && (phase === "door" || phase === "introduce")) await ctx.scheduler.runAt(endsAt, internal.games.timeUp, { doorId, phase, endsAt });
      await ctx.runMutation(clock.stop, { key: doorId });
      await ctx.db.patch("doors", doorId, { timed: undefined });
    }
    return doors.length;
  },
});

/** Something holds your partner up, or hurries them along, and the clock moves. Once a round at most, and only while it's going. */
export const twist = internalMutation({
  args: { doorId: v.id("doors"), kind: s.twistKind, /** How far into their own time, in seconds. */ due: v.optional(v.number()) },
  returns: v.null(),
  handler: async (ctx, { doorId, kind, due = 0 }) => {
    const door = await ctx.db.get("doors", doorId), now = Date.now();
    if (door?.phase !== "door" || door.twist || !door.endsAt) return null;
    const left = leftOf(door), at = (door.total ?? SECONDS) - left / 1000, { seconds } = TWISTS[kind], still = Math.max(0, (door.resumes ?? 0) - now);
    if (at > TWIST_TO + 1 || Math.min(left, left + seconds * 1000) < TWIST_CLEAR * 1000) return null;
    // Their time's been stopped since this was booked, or it's stopped now. Come back later.
    const wait = Math.max(due - at, 0) * 1000 + still;
    if (wait > 50 || door.thinking !== undefined) { await ctx.scheduler.runAfter(door.thinking !== undefined ? 1000 : wait, internal.games.twist, { doorId, kind, due }); return null; }
    await change(ctx, door, () => ctx.runMutation(clock.add, { key: doorId, seconds }), { twist: { at: Math.round(at * 10) / 10, seconds, kind } });
    return null;
  },
});

const vCard = v.object({ code: v.string(), person: s.who, guest: v.optional(s.guestSeen), name: v.string(), called: v.union(v.string(), v.null()), how: s.how, message: v.string(), goes: v.number(), at: v.number(), spare: v.optional(v.number()), first: v.optional(v.string()), pause: v.optional(v.number()), extra: v.optional(v.number()), front: v.optional(v.number()) });
const showCard = ({ code, person, guest, name, called, how, message, goes, at, spare, first, pause, extra, front }: Doc<"cards">): CardView => ({ code, person, ...(guest ? { guest } : {}), name, called, how, message, goes, at, ...(spare ? { spare } : {}), ...(first ? { first } : {}), ...(pause ? { pause } : {}), ...(extra ? { extra } : {}), ...(front ? { front } : {}) });

export const cards = query({
  args: { key: v.string() },
  returns: v.array(vCard),
  handler: async (ctx, { key }) => {
    // One of each picture, the newest, so the shelf's a collection.
    const all = await ctx.db.query("cards").withIndex("by_key", (q) => q.eq("key", key)).order("desc").take(LATELY), got = new Set<string>();
    return all.filter((c) => !got.has(sort(c)) && got.add(sort(c))).map(showCard);
  },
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

const GO = "Could you do any better?";
/** The words for a link in a chat. The name only turns up once the game's over. */
export const preview = internalQuery({
  args: { code: v.string() },
  returns: v.object({ title: v.string(), text: v.string(), how: v.optional(s.how) }),
  handler: async (ctx, { code }) => {
    const door = await doorByCode(ctx, code);
    if (door?.ending) {
      const { how } = door.ending, called = politely(door.ending.called);
      if (how === "right") return { title: `A Christmas card, with love from ${door.name}`, text: `${door.ending.first ? "They got the name right, second go." : "They got the name right. It was close."} ${GO}`, how };
      if (how === "wrong") return { title: `A Christmas card, with love from ${called}, apparently`, text: `It's ${door.name}. It's always been ${door.name}. ${GO}`, how };
      return { title: `A Christmas card from ${door.name}. Yes, ${door.name}`, text: `${how === "caught" ? "They noticed." : door.quit ? "They gave up, and asked." : "There was a very long silence."} ${GO}`, how };
    }
    if (door?.mode === "friend") return { title: FORGOTTEN[door.person === "guest" ? "neighbour" : door.person], text: door.phase === "waiting" ? "Open the door, get a secret name, and give nothing away for two and a half minutes." : "It's happening right now. Come and watch." };
    return { title: TITLE, text: "You've known him six years. You've got about two minutes to find out his name without asking." };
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
    if ((await tidyClips(ctx)) || (await tidyGuests(ctx)) || [doors, cards, news, street].some((list) => list.length === SOME)) await ctx.scheduler.runAfter(0, internal.games.tidy, {});
    else {
      await ctx.scheduler.runAfter(0, internal.memory.forget, {});
      await ctx.scheduler.runAfter(0, internal.alerts.tidied, {});
    }
    return null;
  },
});
