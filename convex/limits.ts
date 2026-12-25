import { DAY, HOUR, RateLimiter } from "@convex-dev/rate-limiter";
import { components, internal } from "./_generated/api";
import type { ActionCtx, MutationCtx } from "./_generated/server";

/**
 * Everything that costs money has two caps: one for the whole site, and a smaller
 * one for each internet connection, so nobody can use up everybody's day. How much
 * can be said in one game is capped by the game itself (MAX_GOES).
 */
export const limits = new RateLimiter(components.rateLimiter, {
  dayStart: { kind: "fixed window", rate: 2000, period: DAY },
  homeStart: { kind: "fixed window", rate: 200, period: DAY },
  dayReply: { kind: "fixed window", rate: 1500, period: DAY },
  homeReply: { kind: "fixed window", rate: 300, period: DAY }, // about 30 games: enough for an office full of judges
  // A microphone pass lasts 75 seconds, so a game takes two or three, and twice that if the backup's needed.
  dayListen: { kind: "fixed window", rate: 1000, period: DAY },
  homeListen: { kind: "fixed window", rate: 250, period: DAY },
  browserListen: { kind: "token bucket", rate: 120, period: HOUR, capacity: 40 }, // five games in a row, with room to spare
  // Supermemory's $5 a month: a search is a two-thousandth of a cent and a game's notes are under a hundredth, so a full month is about 50 cents.
  dayMemory: { kind: "fixed window", rate: 60, period: DAY },
  playerMemory: { kind: "fixed window", rate: 10, period: DAY },
  dayRecall: { kind: "fixed window", rate: 3000, period: DAY },
  memoryAlert: { kind: "fixed window", rate: 1, period: DAY },
  capAlert: { kind: "fixed window", rate: 1, period: DAY },
});

/** The connection's cap comes first, so a greedy one doesn't touch the shared one. */
export async function allowed(ctx: MutationCtx | ActionCtx, what: "Start" | "Reply" | "Listen"): Promise<boolean> {
  const home = await connection(ctx);
  if (home && !(await limits.limit(ctx, `home${what}`, { key: home })).ok) return false;
  if ((await limits.limit(ctx, `day${what}`)).ok) return true;
  if (what === "Reply" && (await limits.limit(ctx, "capAlert")).ok) await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "replies-used-up" });
  return false;
}

/** We count by internet connection, and only keep a scrambled number for it. */
async function connection(ctx: MutationCtx | ActionCtx): Promise<string | null> {
  const { ip } = await ctx.meta.getRequestMetadata();
  if (!ip) return null;
  const home = ip.includes(":") ? firstHalf(ip) : ip;
  let n = 0xcbf29ce484222325n;
  for (const c of `${home}|whats-his-name`) n = BigInt.asUintN(64, (n ^ BigInt(c.charCodeAt(0))) * 0x100000001b3n);
  return n.toString(36);
}

/** One household gets billions of the newer addresses. They all share the first half. */
export function firstHalf(ip: string): string {
  const [before, after] = ip.toLowerCase().split("::");
  const left = before ? before.split(":") : [];
  const right = after ? after.split(":") : [];
  const full = after === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return full.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":");
}
