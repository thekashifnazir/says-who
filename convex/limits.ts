import { DAY, HOUR, RateLimiter, SECOND } from "@convex-dev/rate-limiter";
import { components } from "./_generated/api";
import type { ActionCtx, MutationCtx } from "./_generated/server";

/**
 * Two caps on everything that costs money: one for the whole site, and a smaller
 * one for each room, so a single room can't use up everybody's day.
 */
export const limits = new RateLimiter(components.rateLimiter, {
  createDemo: { kind: "fixed window", rate: 20_000, period: DAY },
  createRoom: { kind: "fixed window", rate: 1000, period: DAY },
  listen: { kind: "fixed window", rate: 150, period: DAY },
  understand: { kind: "fixed window", rate: 250, period: DAY },
  // Firecrawl's free plan is about 1,000 credits a month. A check costs around 8, and at most 13.
  findProof: { kind: "fixed window", rate: 20, period: DAY },
  monthfindProof: { kind: "fixed window", rate: 90, period: 30 * DAY },
  homefindProof: { kind: "fixed window", rate: 10, period: DAY }, // per internet connection
  homeRoom: { kind: "fixed window", rate: 40, period: DAY },
  playSolo: { kind: "fixed window", rate: 20_000, period: DAY },
  roomlisten: { kind: "token bucket", rate: 8, period: HOUR, capacity: 5 },
  roomunderstand: { kind: "token bucket", rate: 10, period: HOUR, capacity: 6 },
  roomfindProof: { kind: "token bucket", rate: 8, period: HOUR, capacity: 5 },
  heckle: { kind: "token bucket", rate: 2, period: SECOND, capacity: 6 },
});

export const TOO_BUSY = "That's all the live checks for now. The demo still works.";

/**
 * One person with a script shouldn't be able to spend everybody's checks. We
 * count by internet connection, scrambled, and the count is gone in a day.
 */
export async function homeAllowed(ctx: MutationCtx, what: "homefindProof" | "homeRoom") {
  const { ip } = await ctx.meta.getRequestMetadata();
  if (!ip) return true;
  let n = 0xcbf29ce484222325n;
  for (const c of `${ip}|says-who`) n = BigInt.asUintN(64, (n ^ BigInt(c.charCodeAt(0))) * 0x100000001b3n);
  return (await limits.limit(ctx, what, { key: n.toString(36) })).ok;
}

/** The room's cap is checked first, so a greedy room doesn't touch the shared one. */
export async function allowed(ctx: MutationCtx | ActionCtx, what: "listen" | "understand" | "findProof", code: string) {
  const room = await limits.limit(ctx, `room${what}`, { key: code.toUpperCase() });
  return room.ok && (await limits.limit(ctx, what)).ok;
}
