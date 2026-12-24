import { ConvexError, v } from "convex/values";
import type { Infer } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, mutation, type MutationCtx } from "./_generated/server";
import { asHost, asPlayer, currentRound } from "./lib/host.ts";
import { MAX_PLAYERS } from "./rooms";
import { side, willTurn } from "./schema";

type Turn = Infer<typeof willTurn>;
/** How long each turn lasts. The two sides get the same. */
const LASTS = { a: 20_000, b: 20_000, vote: 15_000 };
const AFTER = { a: "b", b: "vote", vote: "done" } as const;

/**
 * Force of will: when there's nothing to look up, each side gets one last pitch,
 * then everyone votes again. Whoever changes the most minds wins.
 */
export const start = mutation({
  args: { code: v.string(), ownerKey: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, ownerKey }) => {
    const { round } = await asHost(ctx, code, ownerKey);
    if (round.phase === "will") return null;
    const unsettled = round.phase === "proof" && round.beat === 3 && (!round.verdict || round.verdict.outcome === "cant_settle");
    if (!unsettled && !(round.phase === "vote" && round.opinion)) throw new ConvexError("That one’s already settled.");
    if (round.votes.a + round.votes.b === 0) throw new ConvexError("Somebody has to pick a side first.");
    await goTo(ctx, round, "a");
    return null;
  },
});

async function goTo(ctx: MutationCtx, round: Doc<"rounds">, turn: Exclude<Turn, "done">) {
  await ctx.db.patch("rounds", round._id, { phase: "will", will: { turn, movers: [], after: { a: 0, b: 0 } } });
  await ctx.scheduler.runAfter(LASTS[turn], internal.will.timeUp, { roundId: round._id, turn });
}

async function advance(ctx: MutationCtx, round: Doc<"rounds">) {
  if (round.phase !== "will" || !round.will || round.will.turn === "done") return;
  const turn = AFTER[round.will.turn];
  if (turn !== "done") return await goTo(ctx, round, turn);
  const votes = await ctx.db.query("votes").withIndex("by_round", (q) => q.eq("roundId", round._id)).take(MAX_PLAYERS);
  const after = { a: 0, b: 0 };
  const movers = [];
  for (const vote of votes) {
    const now = vote.second ?? vote.side; // no answer means no change
    after[now]++;
    if (now !== vote.side) movers.push({ playerId: vote.playerId, to: now });
  }
  await ctx.db.patch("rounds", round._id, { will: { turn, movers, after } });
}

/** A timer that's been overtaken by the host's button does nothing. */
export const timeUp = internalMutation({
  args: { roundId: v.id("rounds"), turn: willTurn },
  returns: v.null(),
  handler: async (ctx, { roundId, turn }) => {
    const round = await ctx.db.get("rounds", roundId);
    if (round?.will?.turn === turn) await advance(ctx, round);
    return null;
  },
});

/** They've run out of things to say. The turn is named, so a double tap can't skip two. */
export const skip = mutation({
  args: { code: v.string(), ownerKey: v.string(), turn: willTurn },
  returns: v.null(),
  handler: async (ctx, { code, ownerKey, turn }) => {
    const { round } = await asHost(ctx, code, ownerKey);
    if (round.will?.turn === turn) await advance(ctx, round);
    return null;
  },
});

/** Stay or switch. Only people who picked a side the first time can change it. */
export const again = mutation({
  args: { code: v.string(), key: v.string(), side },
  returns: v.null(),
  handler: async (ctx, { code, key, side: pick }) => {
    const now = await currentRound(ctx, code);
    if (now?.round.phase !== "will" || now.round.will?.turn !== "vote") throw new ConvexError("Voting is closed.");
    const me = await asPlayer(ctx, now.room._id, key);
    const vote = me && await ctx.db
      .query("votes")
      .withIndex("by_round_and_player", (q) => q.eq("roundId", now.round._id).eq("playerId", me._id))
      .unique();
    if (!vote) throw new ConvexError("You didn’t pick a side the first time.");
    await ctx.db.patch("votes", vote._id, { second: pick });
    return null;
  },
});
