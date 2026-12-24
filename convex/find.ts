import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";
import { modelFromSettings } from "./lib/model.ts";
import { searchPages } from "./lib/search.ts";
import { settle } from "./lib/settle.ts";

/** Runs while the room votes: search, find a line, check it, rule on it. */
export const run = internalAction({
  args: { roundId: v.id("rounds"), question: v.string(), a: v.string(), b: v.string() },
  returns: v.null(),
  handler: async (ctx, { roundId, question, a, b }) => {
    try {
      const ask = modelFromSettings();
      const key = process.env.FIRECRAWL_API_KEY;
      if (!ask || !key) throw new Error("A key is missing");
      const result = await settle({ question, a, b }, await searchPages(question, key), ask);
      await ctx.runMutation(internal.rooms.saveVerdict, {
        roundId,
        verdict: {
          outcome: result.outcome,
          reason: result.reason,
          proofs: result.proofs.slice(0, 3).map((p) => ({ ...p, title: p.title.slice(0, 160) })),
          thrownOut: result.rejected.length,
        },
      });
    } catch (error) {
      console.error("Proof search failed:", error instanceof Error ? error.message : "unknown");
      await ctx.runMutation(internal.rooms.saveVerdict, { roundId, verdict: null });
    }
    return null;
  },
});
