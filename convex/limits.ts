import { DAY, MINUTE, RateLimiter, SECOND } from "@convex-dev/rate-limiter";
import { components } from "./_generated/api";

/** Caps for the whole site, so a public link can't run up a bill. */
export const limits = new RateLimiter(components.rateLimiter, {
  createRoom: { kind: "fixed window", rate: 500, period: DAY },
  listen: { kind: "fixed window", rate: 120, period: DAY },
  understand: { kind: "fixed window", rate: 200, period: DAY },
  findProof: { kind: "fixed window", rate: 100, period: DAY },
  roomFindProof: { kind: "token bucket", rate: 3, period: MINUTE, capacity: 3 },
  heckle: { kind: "token bucket", rate: 2, period: SECOND, capacity: 6 },
});

export const TOO_BUSY = "That's all the free checks for today. The demo still works.";
