import { v } from "convex/values";
import { env, internalAction, query } from "./_generated/server";
import { live, took } from "./schema";

/** Where the browser sends crash reports. Sentry addresses are public by design. */
export const address = query({ args: {}, returns: v.union(v.string(), v.null()), handler: () => env.SENTRY_DSN ?? null });

export const failure = v.union(v.literal("search-failed"), v.literal("mic-pass-failed"), v.literal("listener-failed"), v.literal("picture-failed"), v.literal("searches-used-up"), v.literal("rival-no-answer"), v.literal("jury-failed"), v.literal("rival-no-answer"), v.literal("jury-failed"), v.literal("search-fell-back"), v.literal("mic-fell-back"));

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

/** How long each step of a real search took, as a trace, so a slow partner shows up. Times only, never the question. */
export const timing = internalAction({
  args: { began: v.number(), took, settled: v.boolean(), ok: v.optional(v.boolean()), live: v.optional(live) },
  returns: v.null(),
  handler: async (_ctx, { began, took: t, settled, ok = true, live }) => {
    const trace_id = hex(32), root = hex(16);
    let from = 0;
    const spans = ([["read", "Search and read pages"], ["pick", "Claude offers lines, code checks them"], ["check", "Second look and ruling"], ["photo", "Firecrawl photographs the page"]] as const).flatMap(([step, description]) => {
      const to = t[step];
      if (to === undefined) return [];
      const span = { trace_id, span_id: hex(16), parent_span_id: root, op: `settle.${step}`, description, start_timestamp: (began + from) / 1000, timestamp: (began + to) / 1000 };
      from = to;
      return [span];
    });
    await send("transaction", (event_id) => ({
      event_id, type: "transaction", platform: "javascript", transaction: "settle an argument",
      start_timestamp: began / 1000, timestamp: (began + from) / 1000, spans,
      contexts: { trace: { trace_id, span_id: root, op: "settle", status: ok ? "ok" : "internal_error" } }, tags: { settled: String(settled), "live page": live ?? "not opened" },
    }));
    return null;
  },
});

/** The hourly clean-up checks in, so Sentry notices if it ever stops and people's rooms aren't being thrown away. */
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
  args: { code: failure, status: v.optional(v.number()) },
  returns: v.null(),
  handler: async (_ctx, { code, status }) => {
    await send("event", (id) => ({
      event_id: id, timestamp: Date.now() / 1000, platform: "javascript", level: "error", logger: "convex",
      message: code, fingerprint: [code], tags: { where: "server", status: String(status ?? "none") },
    }));
    return null;
  },
});
