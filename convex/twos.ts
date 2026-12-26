import { v } from "convex/values";
import { knownQuiz } from "../shared/facts.ts";
import type { Who } from "../shared/game.ts";
import { siteOf, type Box, type Two } from "../shared/twos.ts";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { checkKey, doorByCode, roleOf } from "./lib/host.ts";
import { twosToday } from "./news";
import { box, guestSeen, who } from "./schema";

/**
 * "One of these is true. He made up the other." One pair at the end of a round, if there's one they haven't had.
 * Which is which stays here till they've tapped. The pairs are made with the morning paper: see news.ts and shared/twos.ts.
 */
export type Made = Two & { boxes: Box[]; shot?: Id<"_storage"> };

/** Puts a pair at the end of this round, in either order. A guest's own true fact goes in the same way. */
export async function offer(ctx: MutationCtx, door: Doc<"doors">, two: Made) {
  const { fact, fib, url, boxes, shot } = two;
  await ctx.db.patch("doors", door._id, { two: { fact, fib, url, boxes, ...(shot ? { shot } : {}), first: Math.random() < 0.5 } });
}

/** As a round ends. If they've come about something they love, it's about that, unless you've had it already. */
export async function offerPair(ctx: MutationCtx, door: Doc<"doors">) {
  if (door.guest && door.from) {
    const row = await ctx.db.query("guests").withIndex("by_code", (q) => q.eq("code", door.from!)).unique(), two = row?.quiz ?? knownQuiz(row?.topic || door.guest.look.love || "");
    if (two && !(await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", door.you)).order("desc").take(200)).some((d) => d.two?.fact === two.fact)) return await offer(ctx, door, { ...two, boxes: [] });
  }
  await offerToday(ctx, door);
}

/** The one about the story they've been chatting about if they can, and never one they've had before. */
export async function offerToday(ctx: MutationCtx, door: Doc<"doors">) {
  if (door.mode !== "solo") return;
  const today = await twosToday(ctx);
  if (!today.length) return;
  // Rounds are kept as long as the paper is, so this is every pair they could have seen.
  const had = new Set((await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", door.you)).order("desc").take(200)).map((d) => d.two?.fact));
  const fresh = today.filter((t) => !had.has(t.fact)), about = fresh.filter((t) => t.url === door.paper?.url), from = about.length ? about : fresh;
  if (from.length) await offer(ctx, door, from[Math.floor(Math.random() * from.length)]!);
}

const which = v.union(v.literal(0), v.literal(1));
export const view = query({
  args: { code: v.string(), key: v.string() },
  returns: v.union(v.null(), v.object({
    person: who, /** For the little words, if they're made up. */ they: v.optional(guestSeen.fields.they), lines: v.array(v.string()),
    /** Not till they've tapped. */
    told: v.union(v.null(), v.object({ picked: which, real: which, site: v.string(), url: v.string(), picture: v.union(v.string(), v.null()), boxes: v.array(box) })),
  })),
  handler: async (ctx, { code, key }): Promise<{ person: Who; they?: "he" | "she" | "they"; lines: string[]; told: { picked: 0 | 1; real: 0 | 1; site: string; url: string; picture: string | null; boxes: Box[] } | null } | null> => {
    const door = await doorByCode(ctx, code), two = door?.two;
    if (!door || !two || door.phase !== "over" || roleOf(door, key) !== "you") return null;
    const { fact, fib, url, boxes, shot, first, pick } = two;
    return {
      person: door.person, ...(door.guest ? { they: door.guest.they } : {}), lines: first ? [fact, fib] : [fib, fact],
      told: pick === undefined ? null : { picked: pick, real: first ? 0 : 1, site: siteOf(url), url, picture: shot ? await ctx.storage.getUrl(shot) : null, boxes },
    };
  },
});

/** One tap, and no second go. */
export const choose = mutation({
  args: { code: v.string(), key: v.string(), pick: which },
  returns: v.null(),
  handler: async (ctx, { code, key, pick }) => {
    checkKey(key);
    const door = await doorByCode(ctx, code);
    if (door?.two && door.two.pick === undefined && door.phase === "over" && roleOf(door, key) === "you") await ctx.db.patch("doors", door._id, { two: { ...door.two, pick } });
    return null;
  },
});
