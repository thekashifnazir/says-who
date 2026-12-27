import { DAY, HOUR, RateLimiter } from "@convex-dev/rate-limiter";
import { components, internal } from "./_generated/api";
import type { ActionCtx, MutationCtx } from "./_generated/server";

/**
 * Everything that costs money has two caps: one for the whole site, and a smaller
 * one for each internet connection, so nobody can use up everybody's day. How much
 * can be said in one game is capped by the game itself (MAX_GOES).
 */
export const limits = new RateLimiter(components.rateLimiter, {
  dayStart: { kind: "token bucket", rate: 150, period: HOUR, capacity: 1000 }, // it fills back up, so nobody can shut the door for a whole day
  homeStart: { kind: "fixed window", rate: 200, period: DAY },
  // Making somebody up. A look-up is one Firecrawl credit, or five if the first page is no good. There are 1,000 a month and the paper has about half, so 100 is safe at the very worst.
  // Without one, they still turn up, only without their true fact, and shared/facts.ts has the common ones for nothing.
  playerMake: { kind: "fixed window", rate: 5, period: DAY },
  homeMake: { kind: "fixed window", rate: 25, period: DAY },
  dayMake: { kind: "fixed window", rate: 200, period: DAY },
  dayLook: { kind: "fixed window", rate: 8, period: DAY },
  monthLook: { kind: "fixed window", rate: 98, period: 30 * DAY },
  dayReply: { kind: "fixed window", rate: 4000, period: DAY },
  // 300 wasn't enough: a day of our own testing used up the maker's, and two real players that evening got nothing but stand-in lines.
  homeReply: { kind: "token bucket", rate: 150, period: HOUR, capacity: 1500 }, // it fills back up, so nobody's stuck with stand-ins till tomorrow
  // A microphone pass does a whole round, or two if the backup's needed. See voice.ts for what this doesn't stop.
  dayListen: { kind: "fixed window", rate: 400, period: DAY },
  homeListen: { kind: "fixed window", rate: 100, period: DAY },
  browserListen: { kind: "token bucket", rate: 40, period: HOUR, capacity: 30 }, // five games in a row, even on the backup
  browserTrouble: { kind: "fixed window", rate: 5, period: DAY },
  dayTrouble: { kind: "fixed window", rate: 100, period: DAY },
  // Supermemory's $5 a month, from its price list: a search is a two-thousandth of a cent, and a game's six notes at most are about a hundredth. With every limit here used up every day, a month is under 70 cents.
  dayMemory: { kind: "fixed window", rate: 60, period: DAY },
  playerMemory: { kind: "fixed window", rate: 10, period: DAY },
  dayRecall: { kind: "fixed window", rate: 3000, period: DAY },
  // In letters, for new speech. Recordings already made cost nothing to play again.
  daySpeech: { kind: "fixed window", rate: 300_000, period: DAY },
  homeSpeech: { kind: "fixed window", rate: 40_000, period: DAY }, // about 60 games
  speechCapAlert: { kind: "fixed window", rate: 1, period: DAY },
  speechAlert: { kind: "fixed window", rate: 1, period: DAY },
  /** Used once when Supermemory says there are too many, and then it's left alone for a minute. */
  memoryBusy: { kind: "token bucket", rate: 1, period: 60 * 1000, capacity: 1 },
  memoryAlert: { kind: "fixed window", rate: 1, period: DAY },
  homeAlert: { kind: "fixed window", rate: 1, period: DAY },
  capAlert: { kind: "fixed window", rate: 1, period: DAY },
});

/** The connection's cap comes first, so a greedy one doesn't touch the shared one. */
export async function allowed(ctx: MutationCtx | ActionCtx, what: "Start" | "Reply" | "Listen" | "Speech", count = 1, whose?: string | null): Promise<boolean> {
  const home = whose === undefined ? await connection(ctx) : whose;
  if (home && !(await limits.limit(ctx, `home${what}`, { key: home, count })).ok) {
    if (what === "Reply" && (await limits.limit(ctx, "homeAlert")).ok) await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "replies-used-up" }); // stand-ins from here on, so we need to know
    return false;
  }
  if ((await limits.limit(ctx, `day${what}`, { count })).ok) return true;
  if (what === "Reply" && (await limits.limit(ctx, "capAlert")).ok) await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "replies-used-up" });
  return false;
}

/** We count by internet connection, and only keep a scrambled number for it. */
export async function connection(ctx: MutationCtx | ActionCtx): Promise<string | null> {
  const { ip } = await ctx.meta.getRequestMetadata();
  if (!ip) return null;
  const home = ip.includes(":") ? household(ip) : ip;
  let n = 0xcbf29ce484222325n;
  for (const c of `${home}|whats-his-name`) n = BigInt.asUintN(64, (n ^ BigInt(c.charCodeAt(0))) * 0x100000001b3n);
  return n.toString(36);
}

/** One household gets billions of the newer addresses. They all share the first 56 bits. */
export function household(ip: string): string {
  const [before, after] = ip.toLowerCase().split("::");
  const left = before ? before.split(":") : [];
  const right = after ? after.split(":") : [];
  const full = after === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  const [a, b, c, d = "0"] = full.map((g) => g.replace(/^0+(?=.)/, ""));
  return [a, b, c, d.padStart(4, "0").slice(0, 2)].join(":");
}
