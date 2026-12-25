import { ConvexError, v } from "convex/values";
import { points, QUIZ } from "../shared/scoring.ts";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx } from "./_generated/server";
import { gone } from "./lib/here.ts";
import { asHost, asPlayer, currentRound, proofToCome } from "./lib/host.ts";
import { MAX_PLAYERS } from "./rooms";
import { side, stake } from "./schema";

/** Just your own pick. Kept apart so the room's view can be shared by everyone. */
export const mine = query({
  args: { code: v.string(), key: v.string() },
  returns: v.union(
    v.null(),
    v.object({ playerId: v.id("players"), vote: v.union(v.object({ side, stake, second: v.union(side, v.null()), late: v.boolean() }), v.null()) }),
  ),
  handler: async (ctx, { code, key }) => {
    const now = await currentRound(ctx, code);
    const me = now ? await asPlayer(ctx, now.room._id, key) : null;
    if (!now || !me) return null;
    const vote = await ctx.db
      .query("votes")
      .withIndex("by_round_and_player", (q) => q.eq("roundId", now.round._id).eq("playerId", me._id))
      .unique();
    return { playerId: me._id, vote: vote && { side: vote.side, stake: vote.stake, second: vote.second ?? null, late: vote.late ?? false } };
  },
});

/** Pick a side, change it, or change how sure you are, until the proof goes up. */
export const cast = mutation({
  args: { code: v.string(), key: v.string(), side, stake, still: v.optional(v.boolean()) }, // still choosing how sure
  returns: v.null(),
  handler: async (ctx, { code, key, side: pick, stake: sure, still }) => {
    const now = await currentRound(ctx, code);
    if (now?.round.phase !== "vote") throw new ConvexError("Voting is closed.");
    const { room, round } = now;
    const me = await asPlayer(ctx, room._id, key);
    if (!me) throw new ConvexError("Join the room first.");
    if (room.dare && (me._id === room.dare.from || me._id === room.dare.to)) throw new ConvexError("You’ve picked your side already.");
    const before = await ctx.db
      .query("votes")
      .withIndex("by_round_and_player", (q) => q.eq("roundId", round._id).eq("playerId", me._id))
      .unique();
    if (before) {
      await ctx.db.patch("votes", before._id, { side: pick, stake: sure });
    } else {
      await ctx.db.insert("votes", { roundId: round._id, playerId: me._id, side: pick, stake: sure });
    }
    if (!still && me.votedRound !== round._id) await ctx.db.patch("players", me._id, { votedRound: round._id });
    if (before?.side !== pick) {
      const votes = { ...round.votes };
      votes[pick]++;
      if (before) votes[before.side]--;
      await ctx.db.patch("rounds", round._id, { votes });
    }
    if (room.quiz && !still) {
      const everyone = await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", room._id)).take(MAX_PLAYERS);
      // Nobody left to wait for, so don't make them watch the clock.
      const left = everyone.some((p) => p.votedRound !== round._id) ? await gone(ctx, room.code) : new Set<string>();
      if (everyone.every((p) => p.votedRound === round._id || left.has(p._id))) await ctx.scheduler.runAfter(QUIZ.grace, internal.quiz.timeUp, { roundId: round._id });
    }
    return null;
  },
});

/** The reveal. Scores and picks are settled once, in the same step the proof goes up. */
export const reveal = mutation({
  args: { code: v.string(), ownerKey: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, ownerKey }) => {
    const { room, round } = await asHost(ctx, code, ownerKey);
    const persuaded = proofToCome(round) && round.will?.turn === "done";
    if (round.opinion || (round.phase !== "vote" && !persuaded)) return null;
    if (round.search?.step !== "done" && round.search?.step !== "failed") throw new ConvexError("Still looking. Nearly there.");
    await settle(ctx, room, round);
    return null;
  },
});

/** Scores and picks, once, in the same step the proof goes up. */
export async function settle(ctx: MutationCtx, room: Doc<"rooms">, round: Doc<"rounds">) {
  const outcome = round.search?.step === "done" ? round.verdict?.outcome : undefined;
  const votes = await ctx.db.query("votes").withIndex("by_round", (q) => q.eq("roundId", round._id)).take(MAX_PLAYERS);
  const results = [];
  for (const vote of votes) {
    const player = await ctx.db.get("players", vote.playerId);
    if (!player) continue;
    const side = vote.second ?? vote.side; // if they were talked round, the bet goes with them
    const won = round.rival && player.scripted ? 0 : points(side, vote.stake, outcome); // the jury isn't playing
    const score = player.score + won; // can go below zero, or swearing on it would be free
    if (won !== 0) await ctx.db.patch("players", player._id, { score });
    results.push({ playerId: player._id, side, stake: vote.stake, points: won });
  }
  // The room gets one if most of it knew. If not, the internet does. A split room is nobody's.
  const versus = room.versus ?? { room: 0, internet: 0 };
  if ((outcome === "a" || outcome === "b") && results.length > 0 && !round.rival) {
    const knew = results.filter((r) => r.side === outcome).length * 2 - results.length;
    if (knew !== 0) await ctx.db.patch("rooms", room._id, { versus: knew > 0 ? { ...versus, room: versus.room + 1 } : { ...versus, internet: versus.internet + 1 } });
  }
  await ctx.db.patch("rounds", round._id, { phase: "proof", results, beat: 0, versusBefore: versus });
  await ctx.scheduler.runAfter(beats({ ...round, results })[0], internal.votes.nextBeat, { roundId: round._id });
}

const BEATS = [2400, 3400, 2200];
const QUICK = [1100, 2300, 1400]; // a quiz has nine more to get through
const ALONE = [250, 1500, 1200]; // nobody picked a side, so there's nothing to wait for
const beats = (round: Doc<"rounds">) => (round.results?.length === 0 && !round.until ? ALONE : round.until && !round.will ? QUICK : BEATS); // only a quiz question has a clock and no pitches

/** The server keeps time, so no phone can get ahead of the big screen. */
export const nextBeat = internalMutation({
  args: { roundId: v.id("rounds") },
  returns: v.null(),
  handler: async (ctx, { roundId }) => {
    const round = await ctx.db.get("rounds", roundId);
    if (round?.phase !== "proof" || round.beat === undefined || round.beat >= 3) return null;
    const beat = round.beat + 1;
    await ctx.db.patch("rounds", roundId, { beat });
    if (beat < 3) await ctx.scheduler.runAfter(beats(round)[beat], internal.votes.nextBeat, { roundId });
    else if ((await ctx.db.get("rooms", round.roomId))?.quiz) await ctx.scheduler.runAfter(QUIZ.reading * 1000, internal.quiz.moveOn, { roundId });
    return null;
  },
});
