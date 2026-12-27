import { v } from "convex/values";
import { env, internalAction, query } from "./_generated/server";
import { who } from "./schema";

/** Where the browser sends crash reports. Sentry addresses are public by design. */
export const address = query({ args: {}, returns: v.union(v.string(), v.null()), handler: () => env.SENTRY_DSN ?? null });

export const failure = v.union(
  v.literal("reply-failed"), v.literal("replies-used-up"), v.literal("mic-pass-failed"), v.literal("mic-fell-back"), v.literal("mic-in-browser"),
  v.literal("news-failed"), v.literal("voice-failed"), v.literal("voice-used-up"), v.literal("memory-failed"),
);

/** The same words as Trouble in src/ready.ts. */
export const micTrouble = v.union(v.literal("blocked"), v.literal("none"), v.literal("busy"), v.literal("stuck"), v.literal("line"), v.literal("unanswered"));

const hex = (n: number) => crypto.randomUUID().replaceAll("-", "").slice(0, n);

/** One note to Sentry. A failed one shouldn't cause another failure. */
async function send(type: "event" | "transaction" | "check_in", make: (id: string) => object) {
  const dsn = env.SENTRY_DSN;
  if (!dsn) return;
  const { username, host, pathname } = new URL(dsn);
  const id = hex(32);
  const lines = [{ event_id: id, sent_at: new Date().toISOString() }, { type }, make(id)];
  const sent = await fetch(`https://${host}/api${pathname}/envelope/?sentry_version=7&sentry_key=${username}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-sentry-envelope" },
    signal: AbortSignal.timeout(10_000),
    body: lines.map((l) => JSON.stringify(l)).join("\n"),
  }).catch(() => null);
  if (!sent?.ok) console.warn(`Sentry didn't take the ${type}: ${sent?.status ?? "no answer"}`);
}

/** The parts of a reply, one for each partner that has a hand in it. A second go at the AI is another "ask", with a check after each. */
const PARTS = {
  hear: "AssemblyAI finishes their last words", save: "Convex saves what they said", recall: "Supermemory finds gossip that fits", ask: "Claude thinks of an answer",
  check: "Our code checks it", keep: "Convex shows it", speak: "ElevenLabs says it",
} as const;
export const vPart = v.object({ part: v.union(v.literal("hear"), v.literal("save"), v.literal("recall"), v.literal("ask"), v.literal("check"), v.literal("keep"), v.literal("speak")), from: v.number(), to: v.number() });
/** Which reply this is, so the voice, which is made afterwards, goes on the same timeline. */
export const vTrace = v.object({ id: v.string(), root: v.string() });
export const newTrace = () => ({ id: hex(32), root: hex(16) });
/** Their test games shouldn't be mixed up with players'. */
const environment = /127\.0\.0\.1|localhost/.test(process.env.CONVEX_SITE_URL ?? "") ? "practice" : "live";

/** How long each part of an answer took, as a trace, so a slow one shows up. Times only, never what was said. */
export const timing = internalAction({
  args: { parts: v.array(vPart), ok: v.boolean(), person: who, trace: vTrace },
  returns: v.null(),
  handler: async (_ctx, { parts, ok, person, trace: { id: trace_id, root } }) => {
    if (!parts.length) return null;
    const status = ok ? "ok" : "internal_error";
    const spans = parts.map(({ part, from, to }) => ({ trace_id, span_id: hex(16), parent_span_id: root, op: `reply.${part}`, description: PARTS[part], start_timestamp: from / 1000, timestamp: to / 1000 }));
    await send("transaction", (event_id) => ({
      event_id, type: "transaction", platform: "javascript", environment, transaction: "answer at the door",
      start_timestamp: Math.min(...parts.map((p) => p.from)) / 1000, timestamp: Math.max(...parts.map((p) => p.to)) / 1000, spans,
      contexts: { trace: { trace_id, span_id: root, op: "reply", status } }, tags: { person },
    }));
    return null;
  },
});

/** The voice, once the first bit of it's ready to play. It hangs off the same reply. */
export const spoke = internalAction({
  args: { trace: vTrace, from: v.number(), to: v.number() },
  returns: v.null(),
  handler: async (_ctx, { trace, from, to }) => {
    await send("transaction", (event_id) => ({
      event_id, type: "transaction", platform: "javascript", environment, transaction: "voice at the door", start_timestamp: from / 1000, timestamp: to / 1000, spans: [],
      contexts: { trace: { trace_id: trace.id, span_id: hex(16), parent_span_id: trace.root, op: "reply.speak", description: PARTS.speak, status: "ok" } },
    }));
    return null;
  },
});

/**
 * The hourly clean-up checks in, so Sentry notices if it ever stops and old games aren't being thrown away.
 * The monitor's name is from an earlier version: a new one would leave that one ringing.
 */
export const tidied = internalAction({
  args: {},
  returns: v.null(),
  handler: async () => {
    await send("check_in", (check_in_id) => ({
      check_in_id, monitor_slug: "throw-away-old-rooms", status: "ok",
      monitor_config: { schedule: { type: "interval", value: 1, unit: "hour" }, checkin_margin: 20, max_runtime: 10, timezone: "UTC" },
    }));
    return null;
  },
});

/**
 * Tells Sentry when a partner lets us down on the server, where the browser
 * can't see it. A fixed code and a status number. Never what anybody said.
 */
export const report = internalAction({
  args: { code: failure, status: v.optional(v.number()), /** For a microphone that never started. */ why: v.optional(micTrouble) },
  returns: v.null(),
  handler: async (_ctx, { code, status, why }) => {
    await send("event", (id) => ({
      event_id: id, timestamp: Date.now() / 1000, platform: "javascript", environment, level: "error", logger: "convex",
      message: code, fingerprint: why ? [code, why] : [code], tags: { where: why ? "browser" : "server", status: String(status ?? "none"), ...(why ? { why } : {}) },
    }));
    return null;
  },
});
