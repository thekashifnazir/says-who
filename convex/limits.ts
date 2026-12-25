import { DAY, HOUR, RateLimiter, SECOND } from "@convex-dev/rate-limiter";
import { components } from "./_generated/api";
import type { ActionCtx, MutationCtx } from "./_generated/server";
import { searchReady, type Provider } from "./lib/search.ts";

/**
 * Two caps on everything that costs money: one for the whole site, and a smaller
 * one for each room, so a single room can't use up everybody's day.
 */
export const limits = new RateLimiter(components.rateLimiter, {
  createDemo: { kind: "fixed window", rate: 20_000, period: DAY },
  createRoom: { kind: "fixed window", rate: 1000, period: DAY },
  listen: { kind: "fixed window", rate: 150, period: DAY },
  understand: { kind: "fixed window", rate: 1000, period: DAY },
  rival: { kind: "fixed window", rate: 100, period: DAY }, // a minute or two of ElevenLabs each. The agent has the same cap at their end
  // Tavily does the searching, at one credit a check. Firecrawl's 1,000 free credits a month
  // go on photographing the page, at one each, with some kept back in case Tavily is down (about 7 a search).
  dayPicture: { kind: "fixed window", rate: 80, period: DAY },
  monthPicture: { kind: "fixed window", rate: 350, period: 30 * DAY },
  dayFirecrawl: { kind: "fixed window", rate: 8, period: DAY },
  monthFirecrawl: { kind: "fixed window", rate: 25, period: 30 * DAY },
  dayTavily: { kind: "fixed window", rate: 200, period: DAY },
  monthTavily: { kind: "fixed window", rate: 2500, period: 30 * DAY },
  housefindProof: { kind: "fixed window", rate: 80, period: DAY }, // per internet connection: enough for an office full of judges
  capAlert: { kind: "fixed window", rate: 1, period: DAY },
  houseRoom: { kind: "fixed window", rate: 200, period: DAY },
  houseDemo: { kind: "fixed window", rate: 300, period: DAY },
  houseSolo: { kind: "fixed window", rate: 300, period: DAY },
  houselisten: { kind: "fixed window", rate: 50, period: DAY },
  houserival: { kind: "fixed window", rate: 30, period: DAY },
  houseunderstand: { kind: "fixed window", rate: 250, period: DAY },
  playSolo: { kind: "fixed window", rate: 20_000, period: DAY },
  roomlisten: { kind: "token bucket", rate: 8, period: HOUR, capacity: 5 },
  roomunderstand: { kind: "token bucket", rate: 10, period: HOUR, capacity: 6 },
  roomrival: { kind: "token bucket", rate: 10, period: HOUR, capacity: 6 },
  roomfindProof: { kind: "token bucket", rate: 8, period: HOUR, capacity: 5 },
  heckle: { kind: "token bucket", rate: 2, period: SECOND, capacity: 6 },
});

export const TOO_BUSY = "The internet’s had enough for today. Call it opinion and settle it by force of will, or go back and ask for a ready-made fact.";

/**
 * One person with a script shouldn't be able to spend everybody's checks. We
 * count by internet connection, and only keep a scrambled number for it.
 */
export async function homeAllowed(ctx: MutationCtx | ActionCtx, what: `house${"findProof" | "listen" | "understand" | "rival" | "Room" | "Demo" | "Solo"}`) {
  const { ip } = await ctx.meta.getRequestMetadata();
  if (!ip) return true;
  const home = ip.includes(":") ? firstHalf(ip) : ip;
  let n = 0xcbf29ce484222325n;
  for (const c of `${home}|says-who`) n = BigInt.asUintN(64, (n ^ BigInt(c.charCodeAt(0))) * 0x100000001b3n);
  return (await limits.limit(ctx, what, { key: n.toString(36) })).ok;
}

/** One household gets billions of the newer addresses. They all share the first half. */
export function firstHalf(ip: string): string {
  const [before, after] = ip.toLowerCase().split("::");
  const left = before ? before.split(":") : [];
  const right = after ? after.split(":") : [];
  const full = after === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return full.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":");
}

/** Which search this check can use, or null if there's nothing left. The home and room caps come first. */
export async function searchBudget(ctx: MutationCtx, code: string): Promise<Provider | null> {
  if (!(await homeAllowed(ctx, "housefindProof")) || !(await limits.limit(ctx, "roomfindProof", { key: code.toUpperCase() })).ok) return null;
  if (searchReady("tavily") && (await spare(ctx, "Tavily"))) return "tavily";
  return searchReady("firecrawl") && (await spare(ctx, "Firecrawl")) ? "firecrawl" : null;
}

/** Counts one use against the day and the month. False if either is used up. */
export async function spare(ctx: MutationCtx | ActionCtx, what: "Tavily" | "Firecrawl" | "Picture"): Promise<boolean> {
  return (await limits.limit(ctx, `day${what}`)).ok && (await limits.limit(ctx, `month${what}`)).ok;
}

/** The room's cap is checked first, so a greedy room doesn't touch the shared one. */
export async function allowed(ctx: MutationCtx | ActionCtx, what: "listen" | "understand" | "rival", code: string) {
  if (!(await homeAllowed(ctx, `house${what}`))) return false;
  const room = await limits.limit(ctx, `room${what}`, { key: code.toUpperCase() });
  return room.ok && (await limits.limit(ctx, what)).ok;
}
