import { ConvexError, v } from "convex/values";
import { cardById } from "../shared/bank.ts";
import { DEBATES } from "../shared/debates.ts";
import { TARGET } from "../shared/scoring.ts";
import { DEMO } from "../shared/demo.ts";
import { internal } from "./_generated/api";
import { internalMutation, internalQuery, mutation } from "./_generated/server";
import { startSearch } from "./find";
import { asHost, newRound, trimTo } from "./lib/host.ts";
import { limits, searchBudget, TOO_BUSY } from "./limits";
import { MAX_PLAYERS } from "./rooms";
import { phase } from "./schema";
import { deal } from "./solo";

const host = { code: v.string(), ownerKey: v.string() };

/** Actions can't read the database, so they ask here who the host is. */
export const hosting = internalQuery({
  args: host,
  returns: v.object({ roundId: v.id("rounds"), phase }),
  handler: async (ctx, { code, ownerKey }) => {
    const { round } = await asHost(ctx, code, ownerKey);
    return { roundId: round._id, phase: round.phase };
  },
});

export const understood = internalMutation({
  args: { roundId: v.id("rounds"), question: v.string(), a: v.string(), b: v.string() },
  returns: v.null(),
  handler: async (ctx, { roundId, question, a, b }) => {
    const round = await ctx.db.get("rounds", roundId);
    if (round?.phase !== "talk") return null;
    await ctx.db.patch("rounds", roundId, {
      phase: "check", question: trimTo(question, 200), a: trimTo(a, 120), b: trimTo(b, 120),
    });
    return null;
  },
});

export const again = mutation({
  args: host,
  returns: v.null(),
  handler: async (ctx, { code, ownerKey }) => {
    const { round } = await asHost(ctx, code, ownerKey);
    if (round.phase === "check") await ctx.db.patch("rounds", round._id, { phase: "talk" });
    return null;
  },
});

/** The host agrees the wording. Voting opens and the search starts in the same moment. */
export const openVote = mutation({
  args: { ...host, question: v.string(), a: v.string(), b: v.string(), aName: v.string(), bName: v.string(), opinion: v.optional(v.boolean()) },
  returns: v.union(v.string(), v.null()), // what to tell the host if there are no searches left
  handler: async (ctx, args) => {
    const { room, round } = await asHost(ctx, args.code, args.ownerKey);
    if (round.phase !== "talk" && round.phase !== "check") throw new ConvexError("Voting is already open.");
    if (round.demo) {
      const { question, a, b, aName, bName, verdict } = DEMO;
      const search = { step: "searching" as const, sites: [], lines: 0, thrownOut: 0 };
      await ctx.db.patch("rounds", round._id, { phase: "vote", question, a, b, aName, bName, verdict, search });
      await ctx.scheduler.runAfter(1500, internal.progress.replayDemo, { roundId: round._id });
      return null;
    }
    const question = trimTo(args.question, 200);
    const a = trimTo(args.a, 120);
    const b = trimTo(args.b, 120);
    if (!question || !a || !b) throw new ConvexError("Fill in the question and both sides first.");
    if (a.toLowerCase() === b.toLowerCase()) throw new ConvexError("Both sides say the same thing.");
    const names = { aName: trimTo(args.aName, 24), bName: trimTo(args.bName, 24) };
    if (args.opinion) {
      await ctx.db.patch("rounds", round._id, { phase: "vote", opinion: true, question, a, b, ...names });
      return null;
    }
    const via = await searchBudget(ctx, room.code);
    if (!via) {
      // Returned, not thrown, or the alert would be undone with everything else.
      if ((await limits.limit(ctx, "capAlert")).ok) await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "searches-used-up" });
      return TOO_BUSY;
    }
    await ctx.db.patch("rounds", round._id, {
      phase: "vote", question, a, b, ...names,
      search: { step: "searching", sites: [], lines: 0, thrownOut: 0 },
    });
    await startSearch(ctx, { roundId: round._id, question, a, b, via });
    return null;
  },
});

/** Nobody's got one? Here's an argument most people get wrong, checked in advance. */
export const giveUsOne = mutation({
  args: { ...host, opinion: v.optional(v.boolean()) },
  returns: v.null(),
  handler: async (ctx, { code, ownerKey, opinion }) => {
    const { room, round } = await asHost(ctx, code, ownerKey);
    if (round.phase !== "talk") return null;
    const had = await ctx.db.query("rounds").withIndex("by_room", (q) => q.eq("roomId", room._id)).order("desc").take(60);
    if (opinion) {
      const fresh = DEBATES.filter((d) => !had.some((r) => r.question === d.question));
      const pool = fresh.length > 0 ? fresh : DEBATES;
      const debate = pool[Math.floor(Math.random() * pool.length)];
      await ctx.db.patch("rounds", round._id, { phase: "vote", opinion: true, ...debate });
      return null;
    }
    const [id] = deal(Math.random, had.flatMap((r) => r.card ?? []), 1);
    const card = cardById(id)!;
    await ctx.db.patch("rounds", round._id, {
      phase: "vote", card: id, question: card.question, a: card.a, b: card.b, aName: "", bName: "",
      // Checked in advance, so there's no search to show and no waiting.
      search: { step: "done", sites: [card.proof.site], lines: 1, thrownOut: 0 },
      verdict: {
        outcome: card.right, reason: "", thrownOut: 0,
        proofs: [{ url: card.proof.url, title: card.proof.site, quote: card.proof.quote, supports: card.right }],
      },
    });
    return null;
  },
});

export const next = mutation({
  args: host,
  returns: v.null(),
  handler: async (ctx, { code, ownerKey }) => {
    const { room, round } = await asHost(ctx, code, ownerKey);
    if (round.phase !== "proof" && round.will?.turn !== "done") return null;
    if (round.demo) {
      const players = await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", room._id)).take(MAX_PLAYERS);
      // The demo's over. Everybody goes home, and the real room starts from nothing.
      for (const p of players) await ctx.db.delete("players", p._id);
      await ctx.db.patch("rooms", room._id, { players: 0, versus: undefined });
      await newRound(ctx, room._id, 1, false);
      return null;
    }
    await newRound(ctx, room._id, round.number + 1, false);
    return null;
  },
});

/** Somebody has reached the target. Everything stops for them. */
export const crown = mutation({
  args: host,
  returns: v.null(),
  handler: async (ctx, { code, ownerKey }) => {
    const { room, round } = await asHost(ctx, code, ownerKey);
    if (round.phase !== "proof" && round.will?.turn !== "done") return null;
    const players = await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", room._id)).take(MAX_PLAYERS);
    if (players.some((p) => p.score >= TARGET)) await ctx.db.patch("rounds", round._id, { phase: "final" });
    return null;
  },
});

/** Same people, clean slate. */
export const newGame = mutation({
  args: host,
  returns: v.null(),
  handler: async (ctx, { code, ownerKey }) => {
    const { room, round } = await asHost(ctx, code, ownerKey);
    if (round.phase !== "final") return null;
    const players = await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", room._id)).take(MAX_PLAYERS);
    for (const player of players) await ctx.db.patch("players", player._id, { score: 0 });
    await ctx.db.patch("rooms", room._id, { versus: undefined });
    await newRound(ctx, room._id, round.number + 1, false);
    return null;
  },
});
