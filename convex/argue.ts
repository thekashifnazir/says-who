import { ConvexError, v } from "convex/values";
import { DEMO } from "../shared/demo.ts";
import { internal } from "./_generated/api";
import { internalMutation, internalQuery, mutation } from "./_generated/server";
import { startSearch } from "./find";
import { asHost, newRound, trimTo } from "./lib/host.ts";
import { limits, TOO_BUSY } from "./limits";
import { phase } from "./schema";

const host = { code: v.string(), ownerKey: v.string() };

/** The host's microphone, shared with every phone as the words arrive. */
export const hear = mutation({
  args: { ...host, transcript: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, ownerKey, transcript }) => {
    const { round } = await asHost(ctx, code, ownerKey);
    if (round.phase === "talk") await ctx.db.patch("rounds", round._id, { transcript: transcript.slice(0, 4000) });
    return null;
  },
});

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
    if (round.phase === "check") await ctx.db.patch("rounds", round._id, { phase: "talk", transcript: "" });
    return null;
  },
});

/** The host agrees the wording. Voting opens and the search starts in the same moment. */
export const openVote = mutation({
  args: { ...host, question: v.string(), a: v.string(), b: v.string(), aName: v.string(), bName: v.string() },
  returns: v.null(),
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
    if (!(await limits.limit(ctx, "roomFindProof", { key: room._id })).ok) throw new ConvexError("Give it a minute before the next one.");
    if (!(await limits.limit(ctx, "findProof")).ok) throw new ConvexError(TOO_BUSY);
    await ctx.db.patch("rounds", round._id, {
      phase: "vote", question, a, b,
      aName: trimTo(args.aName, 24) || "One side",
      bName: trimTo(args.bName, 24) || "The other side",
      search: { step: "searching", sites: [], lines: 0, thrownOut: 0 },
    });
    await startSearch(ctx, { roundId: round._id, question, a, b });
    return null;
  },
});

export const next = mutation({
  args: host,
  returns: v.null(),
  handler: async (ctx, { code, ownerKey }) => {
    const { room, round } = await asHost(ctx, code, ownerKey);
    if (round.phase === "proof") await newRound(ctx, room._id, round.number + 1, false);
    return null;
  },
});
