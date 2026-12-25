import { ConvexError, v } from "convex/values";
import { MAX_CHAT, sidesInChat, type Row } from "../shared/chat.ts";
import { RIVAL } from "../shared/topics.ts";
import { gutFeeling, LADDERS, losers, roxyRaises, step, TAUNTS, TOP, turnAt, type Taunt } from "../shared/nerve.ts";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { action, internalAction, internalMutation, internalQuery, mutation, type MutationCtx } from "./_generated/server";
import { domainOf } from "../shared/proof.ts";
import { earlier } from "./checked";
import { startSearch } from "./find";
import { asPlayer, checkKey, currentRound, newRound, roomByCode, trimTo } from "./lib/host.ts";
import { modelFromSettings } from "./lib/outside.ts";
import { allowed, homeAllowed, limits, searchBudget } from "./limits";
import { LETTERS } from "./rooms";
import { settle } from "./votes";

/**
 * A game of nerve about a real argument. You send a link, and the proof is found
 * while it's on its way. Once you're both in, the line goes up blacked out. Raise,
 * and the dare gets bigger and a few more words come off. Or back down. Neither
 * phone is sent anything it isn't showing.
 */
const LONG_CODE = 8; // nobody's typing this one in, so make it hard to guess
const who = { code: v.string(), key: v.string() };
const vRow = v.object({ question: v.string(), a: v.string(), b: v.string(), aName: v.string(), bName: v.string() });

/** One question and two sides, from what you typed or from a chat you pasted. Nothing's saved yet. */
export const read = action({
  args: { key: v.string(), from: v.union(v.object({ mine: v.string(), theirs: v.string() }), v.object({ chat: v.string() })) },
  returns: v.union(v.null(), vRow),
  handler: async (ctx, { key, from }): Promise<Row | null> => {
    checkKey(key);
    const ask = modelFromSettings();
    if (!ask) throw new ConvexError("It can’t think straight today. Try again later.");
    if (!(await allowed(ctx, "understand", key))) throw new ConvexError("It’s read enough arguments from here today. Play Roxy instead, or try one of the examples.");
    if ("chat" in from) return await sidesInChat(from.chat.trim().slice(-MAX_CHAT), ask); // the end of it is where they're still going
    const [me, other] = ["Asker", "Friend"], row = await sidesInChat(`${me}: ${trimTo(from.mine, 160)}\n${other}: ${trimTo(from.theirs, 160)}`, ask);
    if (!row) return null;
    const swapped = row.aName === other || row.bName === me; // whichever it read first, "a" is always the person typing
    return { question: row.question, a: swapped ? row.b : row.a, b: swapped ? row.a : row.b, aName: "", bName: "" };
  },
});

const NO_MORE = "The internet’s had enough for today. Play Roxy, or try again tomorrow.";
/** Starts looking, or says why it can’t. The code's own cap means one link can't be reworded for ever. */
async function seal(ctx: MutationCtx, room: Pick<Doc<"rooms">, "_id" | "code">, number: number, says: { question: string; a: string; b: string; aName: string; bName: string }) {
  const question = trimTo(says.question, 200), a = trimTo(says.a, 80), b = trimTo(says.b, 80);
  if (!question || !a || !b) throw new ConvexError("Fill in the question and both sides first.");
  if (a.toLowerCase() === b.toLowerCase()) throw new ConvexError("You’re both saying the same thing.");
  const known = await earlier(ctx, question, a, b), via = known ? null : await searchBudget(ctx, room.code);
  if (!known && !via) return NO_MORE;
  const roundId = await newRound(ctx, room._id, number, { question, a, b, aName: says.aName, bName: says.bName });
  if (known) {
    const sites = [...new Set(known.verdict.proofs.map((p) => domainOf(p.url)))];
    await ctx.db.patch("rounds", roundId, {
      verdict: known.verdict, checkedAt: known.at, ...(known.clues ? { clues: known.clues } : {}), ...(known.picture ? { picture: known.picture } : {}),
      search: { step: "done", sites, lines: known.verdict.proofs.length, thrownOut: known.verdict.thrownOut },
    });
    return null;
  }
  if (!via) return null;
  await ctx.db.patch("rounds", roundId, {
    search: { step: "searching", sites: [], lines: 0, thrownOut: 0 }, searchedAt: Date.now(),
  });
  await startSearch(ctx, { roundId, question, a, b, via });
  return null;
}

const percent = (n: number) => Math.max(0, Math.min(100, Math.round(n) || 0));

export const send = mutation({
  args: { key: v.string(), name: v.string(), toName: v.string(), question: v.string(), mine: v.string(), theirs: v.string(), ladder: v.number(), sure: v.number(), roxy: v.optional(v.boolean()) },
  returns: v.union(v.object({ code: v.string() }), v.object({ sorry: v.string() })),
  handler: async (ctx, args): Promise<{ code: string } | { sorry: string }> => {
    checkKey(args.key);
    const name = trimTo(args.name, 14), toName = trimTo(args.toName, 14);
    if (!name) throw new ConvexError("Pop your name in first, so they know who sent it.");
    if (!(await limits.limit(ctx, "createRoom")).ok || !(await homeAllowed(ctx, "houseRoom"))) throw new ConvexError("Too many sent from here today. Try again tomorrow.");
    const code = Array.from(crypto.getRandomValues(new Uint32Array(LONG_CODE)), (n) => LETTERS[n % LETTERS.length]).join("");
    if (await roomByCode(ctx, code)) throw new ConvexError("That didn’t work. Try again.");
    const roomId = await ctx.db.insert("rooms", { code, players: 1 });
    const from = await ctx.db.insert("players", { roomId, key: args.key, name });
    await ctx.db.patch("rooms", roomId, { dare: { from, toName, ladder: LADDERS[args.ladder] ? args.ladder : 0, rung: 0, sure: { a: percent(args.sure) }, opened: false, paid: [] } });
    const sorry = await seal(ctx, { _id: roomId, code }, 1, { question: args.question, a: args.mine, b: args.theirs, aName: name, bName: toName });
    if (sorry) {
      // Handed back, not thrown, or the note to us would be undone with everything else.
      await ctx.db.delete("players", from);
      await ctx.db.delete("rooms", roomId);
      if ((await limits.limit(ctx, "capAlert")).ok) await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "searches-used-up" });
      return { sorry };
    }
    if (args.roxy) await seatRoxy(ctx, code);
    return { code };
  },
});

async function dared(ctx: MutationCtx, code: string) {
  const now = await currentRound(ctx, code);
  if (!now?.room.dare) throw new ConvexError("That link has run out. They last a week.");
  return { ...now, dare: now.room.dare };
}

type Now = Awaited<ReturnType<typeof dared>>;
type Dare = NonNullable<Doc<"rooms">["dare"]>;
const save = async (ctx: MutationCtx, { room, dare }: Pick<Now, "room" | "dare">, change: Partial<Dare>) => { await ctx.db.patch("rooms", room._id, { dare: { ...dare, ...change } }); };

/** Both in, and the search is back? Then the line goes up, blacked out. If nothing settled it there's nothing to be nervous about, so it just says so. */
async function startIfReady(ctx: MutationCtx, code: string) {
  const now = await dared(ctx, code), { round, dare } = now;
  if (!dare.to || dare.playing || round.phase !== "vote" || round.search?.step !== "done") return;
  if (!round.verdict || round.verdict.outcome === "cant_settle" || !round.verdict.proofs.length) return await settle(ctx, round);
  await save(ctx, now, { playing: true, moved: Date.now() });
}

/** Whoever's go it is, and only if it really is their go. */
async function myGo(ctx: MutationCtx, code: string, key: string) {
  const now = await dared(ctx, code), me = await asPlayer(ctx, now.room._id, key), side = turnAt(now.dare.rung ?? 0);
  if (!now.dare.playing || now.round.phase !== "vote" || !me || me._id !== (side === "a" ? now.dare.from : now.dare.to)) throw new ConvexError("It isn’t your go.");
  return { ...now, side };
}

async function goUp(ctx: MutationCtx, now: Now, said?: string) {
  const rung = (now.dare.rung ?? 0) + 1;
  await save(ctx, now, { rung, moved: Date.now(), ...(said ? { said } : {}) });
  const next = turnAt(rung) === "b" && now.dare.to ? await ctx.db.get("players", now.dare.to) : null;
  if (next?.scripted) await ctx.scheduler.runAfter(2200 + Math.random() * 2200, internal.dare.roxyMoves, { code: now.room.code, rung }); // she likes to make you wait
}

const giveIn = async (ctx: MutationCtx, now: Now, folded: "a" | "b", said?: string) => {
  await save(ctx, now, { folded, moved: Date.now(), ...(said ? { said } : {}) });
  await settle(ctx, now.round, true);
};

/** The dare gets bigger, a few more words come off, and it's their problem now. At the top there's nowhere left to go, so it opens. */
export const raise = mutation({
  args: { ...who, rung: v.number() }, // the one you were looking at, so a double tap can't raise twice
  returns: v.null(),
  handler: async (ctx, { code, key, rung }) => {
    const now = await myGo(ctx, code, key);
    if ((now.dare.rung ?? 0) !== rung) return null;
    if (rung >= TOP) await settle(ctx, now.round);
    else await goUp(ctx, now);
    return null;
  },
});

/** You owe what you'd already agreed to. It opens anyway, so you find out whether you needed to. */
export const backDown = mutation({
  args: who,
  returns: v.null(),
  handler: async (ctx, { code, key }) => {
    const now = await myGo(ctx, code, key);
    await giveIn(ctx, now, now.side);
    return null;
  },
});

/** They've wandered off. Two minutes is long enough to think about it. */
export const PATIENCE = 120_000;
export const openAnyway = mutation({
  args: who,
  returns: v.null(),
  handler: async (ctx, { code, key }) => {
    const { room, round, dare } = await dared(ctx, code), me = await asPlayer(ctx, room._id, key);
    if (!dare.playing || round.phase !== "vote" || !me || (me._id !== dare.from && me._id !== dare.to)) return null;
    if (Date.now() - (dare.moved ?? 0) < PATIENCE) throw new ConvexError("Give them two minutes.");
    await settle(ctx, round);
    return null;
  },
});

/** Somebody who isn't the sender has the page open. It's worth telling the sender. */
export const opened = mutation({
  args: who,
  returns: v.null(),
  handler: async (ctx, { code, key }) => {
    const { room, dare } = await dared(ctx, code);
    if (dare.opened || (await asPlayer(ctx, room._id, key))?._id === dare.from) return null;
    await ctx.db.patch("rooms", room._id, { dare: { ...dare, opened: true } });
    return null;
  },
});

/** Lock in on the other side. First come, first served, and there's no backing out after. */
export const take = mutation({
  args: { ...who, name: v.string(), sure: v.number() },
  returns: v.null(),
  handler: async (ctx, { code, key, name, sure }) => {
    checkKey(key);
    const { room, round, dare } = await dared(ctx, code);
    if (dare.to) throw new ConvexError("Somebody’s already taken that side.");
    const called = trimTo(name, 14), me = await asPlayer(ctx, room._id, key);
    if (me?._id === dare.from) throw new ConvexError("You can’t argue with yourself. Send it to somebody.");
    if (!called) throw new ConvexError("Pop your name in first.");
    const sender = await ctx.db.get("players", dare.from);
    const unique = called.toLowerCase() === sender?.name.toLowerCase() ? `${trimTo(called, 12)} 2` : called;
    if (me) await dropVote(ctx, round, me._id); // they were only watching a minute ago
    await sit(ctx, room, round, { ...dare, sure: { ...dare.sure, b: percent(sure) } }, me ? (await ctx.db.patch("players", me._id, { name: unique }), me._id)
      : await ctx.db.insert("players", { roomId: room._id, key, name: unique }), unique, me ? 0 : 1);
    return null;
  },
});

async function dropVote(ctx: MutationCtx, round: Doc<"rounds">, playerId: Doc<"players">["_id"]) {
  const vote = await ctx.db.query("votes").withIndex("by_round_and_player", (q) => q.eq("roundId", round._id).eq("playerId", playerId)).unique();
  if (!vote) return;
  await ctx.db.delete("votes", vote._id);
  await ctx.db.patch("rounds", round._id, { votes: { ...round.votes, [vote.side]: round.votes[vote.side] - 1 } });
}

async function sit(ctx: MutationCtx, room: Doc<"rooms">, round: Doc<"rounds">, dare: Dare, to: Doc<"players">["_id"], name: string, extra: number) {
  await ctx.db.patch("rooms", room._id, { players: room.players + extra, dare: { ...dare, to, opened: true } });
  await ctx.db.patch("rounds", round._id, { bName: name });
  await startIfReady(ctx, room.code);
}

const line = (mood: Taunt) => `${mood}-${1 + Math.floor(Math.random() * TAUNTS[mood].length)}`;

/** Nobody about? Roxy takes the other side. She plays from memory, and never sees the proof. */
async function seatRoxy(ctx: MutationCtx, code: string) {
  const { room, round, dare } = await dared(ctx, code);
  if (dare.to) return;
  const roxy = await ctx.db.insert("players", { roomId: room._id, key: `roxy:${crypto.randomUUID()}`, name: RIVAL.name, scripted: true });
  await ctx.scheduler.runAfter(0, internal.dare.roxyThinks, { code, question: round.question, a: round.a, b: round.b });
  await sit(ctx, room, round, { ...dare, said: line("sit") }, roxy, RIVAL.name, 1);
}

export const askRoxy = mutation({
  args: who,
  returns: v.null(),
  handler: async (ctx, { code, key }) => {
    const { room, dare } = await dared(ctx, code);
    if ((await asPlayer(ctx, room._id, key))?._id === dare.from) await seatRoxy(ctx, code);
    return null;
  },
});

export const roxyThinks = internalAction({
  args: { code: v.string(), question: v.string(), a: v.string(), b: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, ...argument }) => {
    const ask = modelFromSettings();
    const gut = ask && (await allowed(ctx, "understand", code)) ? await gutFeeling(argument, ask).catch(() => null) : null;
    if (gut !== null) await ctx.runMutation(internal.dare.roxyFeels, { code, gut });
    return null;
  },
});

export const roxyFeels = internalMutation({
  args: { code: v.string(), gut: v.number() },
  returns: v.null(),
  handler: async (ctx, { code, gut }) => { const now = await dared(ctx, code); await save(ctx, now, { gut, sure: { ...now.dare.sure, b: gut } }); return null; },
});

export const roxyMoves = internalMutation({
  args: { code: v.string(), rung: v.number() },
  returns: v.null(),
  handler: async (ctx, { code, rung }) => {
    const now = await dared(ctx, code);
    if (!now.dare.playing || now.round.phase !== "vote" || now.dare.rung !== rung) return null;
    if (roxyRaises(now.dare.gut ?? 50, rung, Math.random())) await goUp(ctx, now, line("raise"));
    else await giveIn(ctx, now, "b", line("fold"));
    return null;
  },
});

/** "That's not what I said." The other person can fix their own side, and the sender can fix the lot or swap them round, until somebody's in. */
export const reword = mutation({
  args: { ...who, question: v.string(), a: v.string(), b: v.string(), swap: v.optional(v.boolean()) },
  returns: v.null(),
  handler: async (ctx, { code, key, question, a, b, swap }) => {
    const { room, round, dare } = await dared(ctx, code);
    const failed = round.search?.step === "failed"; // our fault, so either of them can have another go
    if (round.phase !== "vote" || (dare.to && !failed)) throw new ConvexError("It’s too late to change it. You’re both in.");
    const sender = (await asPlayer(ctx, room._id, key))?._id === dare.from, { aName, bName } = round;
    const as = dare.to ? { question: round.question, a: round.a, b: round.b } : !sender ? { question: round.question, a: round.a, b } : swap ? { question: round.question, a: round.b, b: round.a } : { question, a, b };
    const sorry = await seal(ctx, room, round.number + 1, { ...as, aName, bName });
    if (sorry) throw new ConvexError(sorry);
    return null;
  },
});

/** They were both in before the search was back. Any screen that sees it finish can start the game. */
export const open = mutation({
  args: { code: v.string() },
  returns: v.null(),
  handler: async (ctx, { code }) => {
    await startIfReady(ctx, code);
    return null;
  },
});

/** Done your dare? Say so, and it goes on the page. */
export const paid = mutation({
  args: who,
  returns: v.null(),
  handler: async (ctx, { code, key }) => {
    const now = await dared(ctx, code), { round, dare } = now, me = await asPlayer(ctx, now.room._id, key);
    if (!me || round.phase !== "proof" || dare.paid.includes(me._id)) return null;
    const mine = me._id === dare.from ? "a" : me._id === dare.to ? "b" : null;
    if (mine && losers(round.verdict?.outcome, dare.folded).includes(mine)) await save(ctx, now, { paid: [...dare.paid, me._id] });
    return null;
  },
});

/** What a chat app shows under the link. It never says who's right. */
export const preview = internalQuery({
  args: { code: v.string() },
  returns: v.union(v.null(), v.object({ title: v.string(), text: v.string() })),
  handler: async (ctx, { code }) => {
    const now = await currentRound(ctx, code), dare = now?.room.dare;
    if (!now || !dare) return null;
    const { question, a, b, aName, bName, phase } = now.round;
    if (phase === "proof") return { title: `Settled: ${question}`, text: `${aName} said “${a}”. ${bName} said “${b}”. See the line that settled it.` };
    return { title: `${aName} says “${a}”. ${bName ? `${bName} says` : "You say"} “${b}”.`, text: `The proof’s been found. Who’s going to back down first? Loser ${step(dare.ladder ?? 0, dare.rung ?? 0)}, and it only goes up.` };
  },
});
