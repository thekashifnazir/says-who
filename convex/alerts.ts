import { v } from "convex/values";
import { env, internalAction, query } from "./_generated/server";

/** Where the browser sends crash reports. Sentry addresses are public by design. */
export const address = query({ args: {}, returns: v.union(v.string(), v.null()), handler: () => env.SENTRY_DSN ?? null });

export const failure = v.union(v.literal("search-failed"), v.literal("mic-pass-failed"), v.literal("listener-failed"), v.literal("picture-failed"), v.literal("searches-used-up"), v.literal("search-fell-back"), v.literal("mic-fell-back"));

/**
 * Tells Sentry when a partner lets us down on the server, where the browser
 * can't see it. A fixed code and a status number. Never what anybody said.
 */
export const report = internalAction({
  args: { code: failure, status: v.optional(v.number()) },
  returns: v.null(),
  handler: async (_ctx, { code, status }) => {
    const dsn = env.SENTRY_DSN;
    if (!dsn) return null;
    const { username, host, pathname } = new URL(dsn);
    const id = crypto.randomUUID().replaceAll("-", "");
    const event = {
      event_id: id, timestamp: Date.now() / 1000, platform: "javascript", level: "error", logger: "convex",
      message: code, fingerprint: [code], tags: { where: "server", status: String(status ?? "none") },
    };
    const lines = [{ event_id: id, sent_at: new Date().toISOString() }, { type: "event" }, event];
    await fetch(`https://${host}/api${pathname}/envelope/?sentry_version=7&sentry_key=${username}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-sentry-envelope" },
      signal: AbortSignal.timeout(10_000),
      body: lines.map((l) => JSON.stringify(l)).join("\n"),
    }).catch(() => null); // a failed report shouldn't cause another failure
    return null;
  },
});
