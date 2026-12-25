import { v } from "convex/values";
import { cardById } from "../shared/bank.ts";
import { QUIZ } from "../shared/scoring.ts";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, mutation, type MutationCtx } from "./_generated/server";
import { asHost, newRound } from "./lib/host.ts";
import { deal } from "./solo";
import { settle } from "./votes";

/**
 * The quick quiz: ready-made questions on everybody's phone, no arguing. After
 * the host starts it, the server keeps time and moves it on by itself.
 */
export const begin = mutation({
  args: { code: v.string(), ownerKey: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, ownerKey }) => {
    const { room, round } = await asHost(ctx, code, ownerKey);
    if (room.quiz && round.phase === "talk") await ask(ctx, round);
    return null;
  },
});

/** Puts a ready-made question up. Its proof was checked in advance, so there's no search to wait for. */
export async function putUp(ctx: MutationCtx, round: Doc<"rounds">) {
  const had = await ctx.db.query("rounds").withIndex("by_room", (q) => q.eq("roomId", round.roomId)).order("desc").take(60);
  const [id] = deal(Math.random, had.flatMap((r) => r.card ?? []), 1);
  const card = cardById(id)!;
  await ctx.db.patch("rounds", round._id, {
    phase: "vote", card: id, question: card.question, a: card.a, b: card.b, aName: "", bName: "",
    search: { step: "done", sites: [card.proof.site], lines: 1, thrownOut: 0 },
    verdict: {
      outcome: card.right, reason: "", thrownOut: 0,
      proofs: [{ url: card.proof.url, title: card.proof.site, quote: card.proof.quote, supports: card.right }],
    },
  });
}

async function ask(ctx: MutationCtx, round: Doc<"rounds">) {
  await putUp(ctx, round);
  await ctx.db.patch("rounds", round._id, { until: Date.now() + QUIZ.seconds * 1000 });
  await ctx.scheduler.runAfter(QUIZ.seconds * 1000, internal.quiz.timeUp, { roundId: round._id });
}

/** Out of time, or everybody's in. Whichever comes second finds it already settled. */
export const timeUp = internalMutation({
  args: { roundId: v.id("rounds") },
  returns: v.null(),
  handler: async (ctx, { roundId }) => {
    const round = await ctx.db.get("rounds", roundId);
    const room = round && (await ctx.db.get("rooms", round.roomId));
    if (round && room?.quiz && round.phase === "vote") await settle(ctx, room, round);
    return null;
  },
});

async function onwards(ctx: MutationCtx, room: Doc<"rooms">, round: Doc<"rounds">) {
  if (!room.quiz || room.roundId !== round._id || round.phase !== "proof" || round.beat !== 3) return;
  if (round.number >= room.quiz) return await ctx.db.patch("rounds", round._id, { phase: "final" });
  await newRound(ctx, room._id, round.number + 1, false);
  const { roundId } = (await ctx.db.get("rooms", room._id))!;
  await ask(ctx, (await ctx.db.get("rounds", roundId!))!);
}

/** Long enough to read the line, then the next question comes up by itself. */
export const moveOn = internalMutation({
  args: { roundId: v.id("rounds") },
  returns: v.null(),
  handler: async (ctx, { roundId }) => {
    const round = await ctx.db.get("rounds", roundId);
    const room = round && (await ctx.db.get("rooms", round.roomId));
    if (room) await onwards(ctx, room, round);
    return null;
  },
});

/** The host can hurry it along. */
export const next = mutation({
  args: { code: v.string(), ownerKey: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, ownerKey }) => {
    const { room, round } = await asHost(ctx, code, ownerKey);
    await onwards(ctx, room, round);
    return null;
  },
});
