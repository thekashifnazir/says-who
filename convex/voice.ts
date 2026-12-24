import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { action } from "./_generated/server";
import { modelFromSettings } from "./lib/model.ts";
import { understand } from "./lib/understand.ts";
import { limits, TOO_BUSY } from "./limits";

const LISTEN_SECONDS = 60;

/** A one-minute pass for the host's browser. The real AssemblyAI key never leaves the server. */
export const listenPass = action({
  args: { code: v.string(), ownerKey: v.string() },
  returns: v.string(),
  handler: async (ctx, args): Promise<string> => {
    const round = await ctx.runQuery(internal.rooms.hostRound, args);
    if (round.phase !== "talk") throw new ConvexError("This argument has already been heard.");
    const key = process.env.ASSEMBLYAI_API_KEY;
    if (!key) throw new ConvexError("The microphone isn't set up yet. Type the argument instead.");
    const { ok } = await limits.limit(ctx, "listen");
    if (!ok) throw new ConvexError(TOO_BUSY);
    const response = await fetch("https://token.assemblyai.com/v1/token", {
      method: "POST",
      headers: { Authorization: key, "Content-Type": "application/json" },
      body: JSON.stringify({
        product: "streaming",
        expires_in_seconds: 60,
        max_session_duration_seconds: LISTEN_SECONDS + 15,
      }),
    });
    const body = response.ok ? ((await response.json()) as { token?: unknown }) : null;
    if (typeof body?.token !== "string") throw new ConvexError("The microphone wouldn't start. Type the argument instead.");
    return body.token;
  },
});

/** Turns what was heard into one question and two sides. The host can correct it. */
export const wrapUp = action({
  args: { code: v.string(), ownerKey: v.string(), transcript: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { code, ownerKey, transcript }): Promise<boolean> => {
    const round = await ctx.runQuery(internal.rooms.hostRound, { code, ownerKey });
    if (round.phase !== "talk") return false;
    const heard = transcript.trim().slice(0, 4000);
    let result = null;
    const ask = modelFromSettings();
    if (ask && heard.length > 10) {
      const { ok } = await limits.limit(ctx, "understand");
      if (!ok) throw new ConvexError(TOO_BUSY);
      try {
        result = await understand(heard, ask);
      } catch (error) {
        console.error("Couldn't sum up:", error instanceof Error ? error.message : "unknown");
      }
    }
    // Nothing clear? The host still gets the form, just empty.
    await ctx.runMutation(internal.rooms.understood, { roundId: round.roundId, ...(result ?? { question: "", a: "", b: "" }) });
    return result !== null;
  },
});
