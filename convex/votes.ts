import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { asHost, asPlayer, currentRound } from "./lib/host.ts";
import { MAX_PLAYERS } from "./rooms";
import { side, stake } from "./schema";

/** Being right pays 100 for each step of "how sure". Being wrong costs half that. */
export function points(pick: "a" | "b", sure: 1 | 2 | 3, outcome: string | undefined): number {
  if (outcome === "a" || outcome === "b") return pick === outcome ? 100 * sure : -50 * sure;
  return outcome === "both_wrong" ? -50 * sure : 0;
}

/** Just your own pick. Kept apart so the room's view can be shared by everyone. */
export const mine = query({
  args: { code: v.string(), key: v.string() },
  returns: v.union(
    v.null(),
    v.object({ playerId: v.id("players"), vote: v.union(v.object({ side, stake }), v.null()) }),
  ),
  handler: async (ctx, { code, key }) => {
    const now = await currentRound(ctx, code);
    const me = now ? await asPlayer(ctx, now.room._id, key) : null;
    if (!now || !me) return null;
    const vote = await ctx.db
      .query("votes")
      .withIndex("by_round_and_player", (q) => q.eq("roundId", now.round._id).eq("playerId", me._id))
      .unique();
    return { playerId: me._id, vote: vote && { side: vote.side, stake: vote.stake } };
  },
});

/** Pick a side, change it, or change how sure you are, until the proof goes up. */
export const cast = mutation({
  args: { code: v.string(), key: v.string(), side, stake },
  returns: v.null(),
  handler: async (ctx, { code, key, side: pick, stake: sure }) => {
    const now = await currentRound(ctx, code);
    if (now?.round.phase !== "vote") throw new ConvexError("Voting is closed.");
    const { room, round } = now;
    const me = await asPlayer(ctx, room._id, key);
    if (!me) throw new ConvexError("Join the room first.");
    const before = await ctx.db
      .query("votes")
      .withIndex("by_round_and_player", (q) => q.eq("roundId", round._id).eq("playerId", me._id))
      .unique();
    if (before) {
      await ctx.db.patch("votes", before._id, { side: pick, stake: sure });
    } else {
      await ctx.db.insert("votes", { roundId: round._id, playerId: me._id, side: pick, stake: sure });
      await ctx.db.patch("players", me._id, { votedRound: round._id });
    }
    if (before?.side !== pick) {
      const votes = { ...round.votes };
      votes[pick]++;
      if (before) votes[before.side]--;
      await ctx.db.patch("rounds", round._id, { votes });
    }
    return null;
  },
});

/** The reveal. Scores and picks are settled once, in the same step the proof goes up. */
export const reveal = mutation({
  args: { code: v.string(), ownerKey: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, ownerKey }) => {
    const { round } = await asHost(ctx, code, ownerKey);
    if (round.phase !== "vote") return null;
    if (round.search?.step !== "done" && round.search?.step !== "failed") throw new ConvexError("Still looking. Nearly there.");
    const outcome = round.search.step === "done" ? round.verdict?.outcome : undefined;
    const votes = await ctx.db.query("votes").withIndex("by_round", (q) => q.eq("roundId", round._id)).take(MAX_PLAYERS);
    const results = [];
    for (const vote of votes) {
      const player = await ctx.db.get("players", vote.playerId);
      if (!player) continue;
      const won = points(vote.side, vote.stake, outcome);
      const score = Math.max(0, player.score + won);
      if (score !== player.score) await ctx.db.patch("players", player._id, { score });
      results.push({ playerId: player._id, side: vote.side, stake: vote.stake, points: score - player.score });
    }
    await ctx.db.patch("rounds", round._id, { phase: "proof", results });
    return null;
  },
});
