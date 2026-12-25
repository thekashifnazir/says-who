import { ConvexError, v } from "convex/values";
import { MAX_CHAT, sidesInChat, type Row } from "../shared/chat.ts";
import { RIVAL } from "../shared/jury.ts";
import type { Doc } from "./_generated/dataModel";
import { action, internalQuery, mutation, type MutationCtx } from "./_generated/server";
import { startSearch } from "./find";
import { asPlayer, checkKey, currentRound, newRound, roomByCode, trimTo } from "./lib/host.ts";
import { modelFromSettings } from "./lib/outside.ts";
import { allowed, homeAllowed, limits, searchBudget, TOO_BUSY } from "./limits";
import { LETTERS } from "./rooms";
import { settle } from "./votes";

/**
 * Arguing with somebody who isn't here. You send a link, and the search runs
 * while it's on its way. The answer stays sealed until they've locked in their
 * side, then it opens on both phones at once.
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
    if (!(await allowed(ctx, "understand", key))) throw new ConvexError(TOO_BUSY);
    if ("chat" in from) return await sidesInChat(from.chat.trim().slice(-MAX_CHAT), ask); // the end of it is where they're still going
    const [me, other] = ["Asker", "Friend"], row = await sidesInChat(`${me}: ${trimTo(from.mine, 160)}\n${other}: ${trimTo(from.theirs, 160)}`, ask);
    if (!row) return null;
    const swapped = row.aName === other || row.bName === me; // whichever it read first, "a" is always the person typing
    return { question: row.question, a: swapped ? row.b : row.a, b: swapped ? row.a : row.b, aName: "", bName: "" };
  },
});

/** Starts looking. The code's own cap means one link can't be reworded for ever. */
async function seal(ctx: MutationCtx, room: Pick<Doc<"rooms">, "_id" | "code">, number: number, says: { question: string; a: string; b: string; aName: string; bName: string }) {
  const question = trimTo(says.question, 200), a = trimTo(says.a, 80), b = trimTo(says.b, 80);
  if (!question || !a || !b) throw new ConvexError("Fill in the question and both sides first.");
  if (a.toLowerCase() === b.toLowerCase()) throw new ConvexError("You’re both saying the same thing.");
  const via = await searchBudget(ctx, room.code);
  if (!via) throw new ConvexError("The internet’s had enough for today. Try again tomorrow.");
  await newRound(ctx, room._id, number, false);
  const { round } = (await currentRound(ctx, room.code))!;
  await ctx.db.patch("rounds", round._id, {
    phase: "vote", question, a, b, aName: says.aName, bName: says.bName,
    search: { step: "searching", sites: [], lines: 0, thrownOut: 0 }, searchedAt: Date.now(),
  });
  await startSearch(ctx, { roundId: round._id, question, a, b, via });
}

export const send = mutation({
  args: { key: v.string(), name: v.string(), toName: v.string(), question: v.string(), mine: v.string(), theirs: v.string(), forfeit: v.string() },
  returns: v.string(),
  handler: async (ctx, args) => {
    checkKey(args.key);
    const name = trimTo(args.name, 14), toName = trimTo(args.toName, 14);
    if (!name) throw new ConvexError("Pop your name in first, so they know who sent it.");
    if (!(await limits.limit(ctx, "createRoom")).ok || !(await homeAllowed(ctx, "houseRoom"))) throw new ConvexError("Too many sent from here today. Try again tomorrow.");
    const code = Array.from(crypto.getRandomValues(new Uint32Array(LONG_CODE)), (n) => LETTERS[n % LETTERS.length]).join("");
    if (await roomByCode(ctx, code)) throw new ConvexError("That didn’t work. Try again.");
    // Nobody hosts one of these, so nobody is given the host's key.
    const roomId = await ctx.db.insert("rooms", { code, ownerKey: crypto.randomUUID() + crypto.randomUUID(), players: 1, keep: true });
    const from = await ctx.db.insert("players", { roomId, key: args.key, name, face: "🦊", score: 0 });
    await ctx.db.patch("rooms", roomId, { dare: { from, toName, forfeit: trimTo(args.forfeit, 60), opened: false, paid: [] } });
    await seal(ctx, { _id: roomId, code }, 1, { question: args.question, a: args.mine, b: args.theirs, aName: name, bName: toName });
    return code;
  },
});

async function dared(ctx: MutationCtx, code: string) {
  const now = await currentRound(ctx, code);
  if (!now?.room.dare) throw new ConvexError("That link has run out. They last a week.");
  return { ...now, dare: now.room.dare };
}

/** Both in, and the search is back? Then it opens, for everybody at once. */
async function openIfReady(ctx: MutationCtx, room: Doc<"rooms">, round: Doc<"rounds">) {
  if (room.dare?.to && round.phase === "vote" && round.search?.step === "done") await settle(ctx, room, round);
}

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
  args: { ...who, name: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, key, name }) => {
    checkKey(key);
    const { room, round, dare } = await dared(ctx, code);
    if (dare.to) throw new ConvexError("Somebody’s already taken that side.");
    const called = trimTo(name, 14), me = await asPlayer(ctx, room._id, key);
    if (me?._id === dare.from) throw new ConvexError("You can’t argue with yourself. Send it to somebody.");
    if (!called) throw new ConvexError("Pop your name in first.");
    const sender = await ctx.db.get("players", dare.from);
    const unique = called.toLowerCase() === sender?.name.toLowerCase() ? `${trimTo(called, 12)} 2` : called;
    if (me) await dropVote(ctx, round, me._id); // they were only watching a minute ago
    await sit(ctx, room, round, dare, me ? (await ctx.db.patch("players", me._id, { name: unique }), me._id)
      : await ctx.db.insert("players", { roomId: room._id, key, name: unique, face: "🐙", score: 0 }), unique, me ? 0 : 1);
    return null;
  },
});

async function dropVote(ctx: MutationCtx, round: Doc<"rounds">, playerId: Doc<"players">["_id"]) {
  const vote = await ctx.db.query("votes").withIndex("by_round_and_player", (q) => q.eq("roundId", round._id).eq("playerId", playerId)).unique();
  if (!vote) return;
  await ctx.db.delete("votes", vote._id);
  await ctx.db.patch("rounds", round._id, { votes: { ...round.votes, [vote.side]: round.votes[vote.side] - 1 } });
}

async function sit(ctx: MutationCtx, room: Doc<"rooms">, round: Doc<"rounds">, dare: NonNullable<Doc<"rooms">["dare"]>, to: Doc<"players">["_id"], name: string, extra: number) {
  await ctx.db.patch("rooms", room._id, { players: room.players + extra, dare: { ...dare, to, opened: true } });
  await ctx.db.patch("rounds", round._id, { bName: name });
  await openIfReady(ctx, (await ctx.db.get("rooms", room._id))!, (await ctx.db.get("rounds", round._id))!);
}

/** Nobody about? Roxy takes the other side, and she never needs asking twice. */
export const askRoxy = mutation({
  args: who,
  returns: v.null(),
  handler: async (ctx, { code, key }) => {
    const { room, round, dare } = await dared(ctx, code);
    if (dare.to || (await asPlayer(ctx, room._id, key))?._id !== dare.from) return null;
    const roxy = await ctx.db.insert("players", { roomId: room._id, key: `roxy:${crypto.randomUUID()}`, name: RIVAL.name, face: RIVAL.face, score: 0, scripted: true });
    await sit(ctx, room, round, dare, roxy, RIVAL.name, 1);
    return null;
  },
});

/** "That's not what I said." The other person can fix their own side, and the sender can fix the lot, until somebody locks in. */
export const reword = mutation({
  args: { ...who, question: v.string(), a: v.string(), b: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, key, question, a, b }) => {
    const { room, round, dare } = await dared(ctx, code);
    const failed = round.search?.step === "failed"; // our fault, so either of them can have another go
    if (round.phase !== "vote" || (dare.to && !failed)) throw new ConvexError("It’s too late to change it. You’re both locked in.");
    const sender = (await asPlayer(ctx, room._id, key))?._id === dare.from;
    const { aName, bName } = round;
    await seal(ctx, room, round.number + 1, dare.to ? { question: round.question, a: round.a, b: round.b, aName, bName } : { question: sender ? question : round.question, a: sender ? a : round.a, b, aName, bName });
    return null;
  },
});

/** They locked in before the search was back. Any screen that sees it finish can open it. */
export const open = mutation({
  args: { code: v.string() },
  returns: v.null(),
  handler: async (ctx, { code }) => {
    const { room, round } = await dared(ctx, code);
    await openIfReady(ctx, room, round);
    return null;
  },
});

/** Done your forfeit? Say so, and it goes on the page. */
export const paid = mutation({
  args: who,
  returns: v.null(),
  handler: async (ctx, { code, key }) => {
    const { room, round, dare } = await dared(ctx, code);
    const me = await asPlayer(ctx, room._id, key);
    if (!me || round.phase !== "proof" || dare.paid.includes(me._id)) return null;
    const outcome = round.verdict?.outcome;
    const owes = (me._id === dare.from && (outcome === "b" || outcome === "both_wrong")) || (me._id === dare.to && (outcome === "a" || outcome === "both_wrong"));
    if (owes) await ctx.db.patch("rooms", room._id, { dare: { ...dare, paid: [...dare.paid, me._id] } });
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
    return { title: `${aName} says “${a}”. ${bName ? `${bName} says` : "You say"} “${b}”.`, text: `The proof’s sealed until you lock in.${dare.forfeit ? ` Loser ${dare.forfeit}.` : ""}` };
  },
});
