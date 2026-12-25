import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx } from "./_generated/server";
import { asPlayer, currentRound } from "./lib/host.ts";
import { side } from "./schema";

/** Who you are, and who you're backing. Kept apart so the game's view can be shared by everyone. */
export const mine = query({
  args: { code: v.string(), key: v.string() },
  returns: v.union(v.null(), v.object({ playerId: v.id("players"), side: v.union(side, v.null()) })),
  handler: async (ctx, { code, key }) => {
    const now = await currentRound(ctx, code);
    const me = now ? await asPlayer(ctx, now.room._id, key) : null;
    if (!now || !me) return null;
    const vote = await ctx.db.query("votes").withIndex("by_round_and_player", (q) => q.eq("roundId", now.round._id).eq("playerId", me._id)).unique();
    return { playerId: me._id, side: vote?.side ?? null };
  },
});

/** Anybody else with the link can back a side, or change their mind, until it opens. */
export const cast = mutation({
  args: { code: v.string(), key: v.string(), side },
  returns: v.null(),
  handler: async (ctx, { code, key, side: pick }) => {
    const now = await currentRound(ctx, code);
    if (now?.round.phase !== "vote") throw new ConvexError("It’s open now. Too late to pick.");
    const { room, round } = now, me = await asPlayer(ctx, room._id, key);
    if (!me) throw new ConvexError("Join first.");
    if (me._id === room.dare?.from || me._id === room.dare?.to) throw new ConvexError("You’ve picked your side already.");
    const before = await ctx.db.query("votes").withIndex("by_round_and_player", (q) => q.eq("roundId", round._id).eq("playerId", me._id)).unique();
    if (before?.side === pick) return null;
    if (before) await ctx.db.patch("votes", before._id, { side: pick });
    else await ctx.db.insert("votes", { roundId: round._id, playerId: me._id, side: pick });
    const votes = { ...round.votes };
    votes[pick]++;
    if (before) votes[before.side]--;
    await ctx.db.patch("rounds", round._id, { votes });
    return null;
  },
});

const BEATS = [900, 2300, 1500];

/** It opens. The server keeps time, so no phone can get ahead of another. */
export async function settle(ctx: MutationCtx, round: Doc<"rounds">, bottled = false) { // somebody backing down gets a moment to itself
  await ctx.db.patch("rounds", round._id, { phase: "proof", beat: 0 });
  await ctx.scheduler.runAfter(bottled ? 2000 : BEATS[0]!, internal.votes.nextBeat, { roundId: round._id });
}

export const nextBeat = internalMutation({
  args: { roundId: v.id("rounds") },
  returns: v.null(),
  handler: async (ctx, { roundId }) => {
    const round = await ctx.db.get("rounds", roundId);
    if (round?.phase !== "proof" || round.beat === undefined || round.beat >= 3) return null;
    const beat = round.beat + 1;
    await ctx.db.patch("rounds", roundId, { beat });
    if (beat < 3) await ctx.scheduler.runAfter(BEATS[beat]!, internal.votes.nextBeat, { roundId });
    return null;
  },
});
