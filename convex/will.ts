import { ConvexError, v } from "convex/values";
import type { Infer } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, mutation, type MutationCtx } from "./_generated/server";
import { asHost, asPlayer, currentRound } from "./lib/host.ts";
import { MAX_PLAYERS } from "./rooms";
import { side, willTurn } from "./schema";

type Turn = Infer<typeof willTurn>;
type Will = NonNullable<Doc<"rounds">["will"]>;
/** How long each turn lasts. The two sides get the same. */
const LASTS = { a: 20_000, b: 20_000, vote: 15_000 };
const PER_MIND = 100;

/**
 * Force of will: one person from each side gets a last pitch, then everyone votes
 * again. They're paid for every mind they change, even if they turn out to be wrong.
 * It comes before the proof, or on its own when there's nothing to look up.
 */
export const start = mutation({
  args: { code: v.string(), ownerKey: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, ownerKey }) => {
    const { room, round } = await asHost(ctx, code, ownerKey);
    if (round.phase === "will") return null;
    const unsettled = round.phase === "proof" && round.beat === 3 && !round.will && (!round.verdict || round.verdict.outcome === "cant_settle");
    if (room.quiz || round.demo || (!unsettled && round.phase !== "vote")) throw new ConvexError("That one’s already settled.");
    if (round.votes.a + round.votes.b === 0) throw new ConvexError("Somebody has to pick a side first.");
    const votes = await votesIn(ctx, round);
    const players = await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", room._id)).take(MAX_PLAYERS);
    const speaker = (s: "a" | "b", taken: Will["speakers"]["a"]) => {
      const name = s === "a" ? round.aName : round.bName;
      // Whoever was arguing it keeps arguing it, if they're playing. Otherwise somebody who picked that side.
      if (name) return players.find((p) => p.name.toLowerCase() === name.slice(0, 14).trim().toLowerCase())?._id ?? null;
      const backers = votes.filter((x) => x.side === s && x.playerId !== taken);
      return backers.length ? backers[Math.floor(Math.random() * backers.length)].playerId : null;
    };
    const a = speaker("a", null);
    const will: Will = { turn: "a", speakers: { a, b: speaker("b", a) }, movers: [], after: { a: 0, b: 0 } };
    const empty = !round.aName && !round.bName ? (["a", "b"] as const).find((s) => !votes.some((x) => x.side === s)) : undefined;
    const others = players.filter((p) => votes.some((x) => x.playerId === p._id));
    if (empty && others.length > 1) {
      // Everyone agrees, which is no fun. One of them gets the other side, and there's no need to preach to the rest.
      const devil = others[Math.floor(Math.random() * others.length)]._id;
      will.devil = true;
      will.speakers = { a: null, b: null, [empty]: devil };
    }
    await goTo(ctx, round, will, speaks(round, will, "a") ? "a" : "b");
    return null;
  },
});

const votesIn = (ctx: MutationCtx, round: Doc<"rounds">) =>
  ctx.db.query("votes").withIndex("by_round", (q) => q.eq("roundId", round._id)).take(MAX_PLAYERS);

/** Nobody on that side means nobody to listen to, so it's skipped. */
const speaks = (round: Doc<"rounds">, will: Will, s: "a" | "b") => Boolean(will.speakers[s] || (s === "a" ? round.aName : round.bName));

async function goTo(ctx: MutationCtx, round: Doc<"rounds">, will: Will, turn: Exclude<Turn, "done">) {
  await ctx.db.patch("rounds", round._id, { phase: "will", will: { ...will, turn }, until: Date.now() + LASTS[turn] });
  await ctx.scheduler.runAfter(LASTS[turn], internal.will.timeUp, { roundId: round._id, turn });
}

export async function advance(ctx: MutationCtx, round: Doc<"rounds">) {
  const { will } = round;
  if (round.phase !== "will" || !will || will.turn === "done") return;
  if (will.turn !== "vote") return await goTo(ctx, round, will, will.turn === "a" && speaks(round, will, "b") ? "b" : "vote");
  const after = { a: 0, b: 0 };
  const movers = [];
  for (const vote of await votesIn(ctx, round)) {
    const now = vote.second ?? vote.side; // no answer means no change
    after[now]++;
    if (now !== vote.side) movers.push({ playerId: vote.playerId, to: now });
  }
  for (const s of ["a", "b"] as const) {
    const id = will.speakers[s];
    const player = id && (await ctx.db.get("players", id));
    const minds = movers.filter((m) => m.to === s && m.playerId !== id).length;
    if (player && minds) await ctx.db.patch("players", player._id, { score: player.score + minds * PER_MIND });
  }
  await ctx.db.patch("rounds", round._id, { will: { ...will, turn: "done", movers, after } });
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

/** Stay or switch. If you missed the first vote you can still pick now, but you weren't there to be won over. */
export const again = mutation({
  args: { code: v.string(), key: v.string(), side },
  returns: v.null(),
  handler: async (ctx, { code, key, side: pick }) => {
    const now = await currentRound(ctx, code);
    if (now?.round.phase !== "will" || now.round.will?.turn !== "vote") throw new ConvexError("Voting is closed.");
    const me = await asPlayer(ctx, now.room._id, key);
    if (!me) throw new ConvexError("Join the room first.");
    const vote = await ctx.db
      .query("votes")
      .withIndex("by_round_and_player", (q) => q.eq("roundId", now.round._id).eq("playerId", me._id))
      .unique();
    if (!vote) await ctx.db.insert("votes", { roundId: now.round._id, playerId: me._id, side: pick, stake: 1, late: true });
    else await ctx.db.patch("votes", vote._id, vote.late ? { side: pick } : { second: pick });
    return null;
  },
});
