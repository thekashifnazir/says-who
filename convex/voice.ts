import { ConvexError, v, type Infer } from "convex/values";
import { internal } from "./_generated/api";
import { action, env, type ActionCtx } from "./_generated/server";
import { checkKey } from "./lib/host.ts";
import { allowed, limits } from "./limits";

const LISTEN_SECONDS = 60;

/** AssemblyAI's own short pass. The real key never leaves the server. */
async function assemblyaiPass(key: string): Promise<Response> {
  // Their European servers. AssemblyAI says it doesn't train on what's sent there.
  return await fetch("https://token.eu.assemblyai.com/v1/token", {
    method: "POST",
    headers: { Authorization: key, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(6000),
    body: JSON.stringify({
      product: "streaming",
      expires_in_seconds: 10,
      max_session_duration_seconds: LISTEN_SECONDS + 15,
      // Live speech to text only. Anything not switched off here would be open.
      access: {
        sync: { enabled: false },
        dictation: { enabled: false },
        speech_to_speech: { enabled: false },
        tts: { enabled: false },
        llm_gateway: { enabled: false },
      },
    }),
  });
}

/** The backup's pass. It works once, for live speech only. */
async function elevenlabsPass(key: string): Promise<Response> {
  return await fetch(`https://api.elevenlabs.io/v1/single-use-token/realtime_scribe?max_session_duration_seconds=${LISTEN_SECONDS + 15}`, {
    method: "POST",
    headers: { "xi-api-key": key },
    signal: AbortSignal.timeout(6000),
  });
}

const vPass = v.object({ via: v.union(v.literal("assemblyai"), v.literal("elevenlabs")), token: v.string() });

type Pass = Infer<typeof vPass>;
/** If AssemblyAI won't give a pass, or gave one that didn't work, ElevenLabs does. */
async function passFor(ctx: ActionCtx, key: string, backup?: boolean): Promise<Pass> {
  const services = [
    { via: "assemblyai" as const, key: backup || env.SPARE_ASSEMBLYAI ? undefined : env.ASSEMBLYAI_API_KEY, ask: assemblyaiPass },
    { via: "elevenlabs" as const, key: env.ELEVENLABS_API_KEY, ask: elevenlabsPass },
  ];
  if (!services.some((s) => s.key)) throw new ConvexError("The microphone isn't set up yet. You can type instead.");
  if (!(await limits.limit(ctx, "browserListen", { key })).ok || !(await allowed(ctx, "Listen"))) throw new ConvexError("The microphone needs a rest. You can type instead.");
  if (backup) await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "mic-fell-back" });
  for (const { via, key: secret, ask } of services) {
    if (!secret) continue;
    const response = await ask(secret).catch(() => null);
    const body = response?.ok ? ((await response.json().catch(() => null)) as { token?: unknown } | null) : null;
    if (typeof body?.token === "string") return { via, token: body.token };
    await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "mic-pass-failed", status: response?.status ?? 0 });
  }
  throw new ConvexError("The microphone wouldn't start. You can type instead.");
}

/** A one-minute pass, for talking at the door. The real key never leaves the server. */
export const hear = action({
  args: { key: v.string(), backup: v.optional(v.boolean()) },
  returns: vPass,
  handler: async (ctx, { key, backup }): Promise<Pass> => {
    checkKey(key);
    return await passFor(ctx, key, backup);
  },
});
