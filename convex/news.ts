import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, internalMutation, internalQuery } from "./_generated/server";
import { dayOf, isWeather, pickBits, SPARE_BITS } from "../shared/smalltalk.ts";
import { canReadNews, modelFromSettings, readPage, searchNews } from "./lib/outside.ts";

const DAY = 24 * 60 * 60 * 1000;
const FEWEST = 3; // fewer than this and yesterday's are better

/** The pages with the lightest news in Britain. */
const PAGES = [
  "https://www.bbc.co.uk/news/topics/cx2pk70323et", // Uplifting stories
  "https://www.bbc.co.uk/news/topics/clm1wxp533pt", // Animals
  "https://www.bbc.co.uk/newsround",
  "https://weather.metoffice.gov.uk/forecast/uk",
];

/** Finds today's small talk, about 9 Firecrawl credits. Run it again and it does nothing if today's is in. */
export const refresh = internalAction({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const ask = modelFromSettings();
    if (!canReadNews() || !ask) return null; // a practice copy, or no keys. The spare lines do fine
    const now = Date.now(), day = dayOf(now);
    if (await ctx.runQuery(internal.news.has, { day })) return null;
    try {
      // One page being down shouldn't lose the rest.
      const got = await Promise.allSettled([...PAGES.map(readPage), searchNews("BBC stories to make you smile this week", "bbc.co.uk", 3)]);
      const pages = got.flatMap((g) => (g.status === "fulfilled" ? g.value : []));
      const failed = got.find((g) => g.status === "rejected");
      if (!pages.length && failed) throw failed.reason;
      const bits = await pickBits(pages, now, ask);
      if (bits.length < FEWEST) throw new Error(`Only ${bits.length} good lines`);
      await ctx.runMutation(internal.news.save, { day, lines: bits.map((b) => b.line), sources: bits.map((b) => b.source), at: now });
    } catch (error) {
      console.warn("No fresh small talk", error);
      const status = Number(/answered (\d{3})/.exec(String(error))?.[1]) || undefined;
      await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "news-failed", status });
    }
    return null;
  },
});

export const has = internalQuery({
  args: { day: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { day }) => (await ctx.db.query("news").withIndex("by_day", (q) => q.eq("day", day)).first()) !== null,
});

/** One lot a day, and the old ones go. `sources` matches `lines`, one for one. */
export const save = internalMutation({
  args: { day: v.string(), lines: v.array(v.string()), sources: v.array(v.string()), at: v.number() },
  returns: v.null(),
  handler: async (ctx, news) => {
    if (await ctx.db.query("news").withIndex("by_day", (q) => q.eq("day", news.day)).first()) return null;
    await ctx.db.insert("news", news);
    for (const old of await ctx.db.query("news").withIndex("by_day", (q) => q.lt("day", dayOf(news.at - 8 * DAY))).take(20)) await ctx.db.delete(old._id);
    return null;
  },
});

/** Today's small talk, or the last good day's within a week, or the spare lines. Never empty. */
export const today = internalQuery({
  args: {},
  returns: v.array(v.string()),
  handler: async (ctx) => {
    const now = Date.now();
    const news = await ctx.db.query("news").withIndex("by_day", (q) => q.gte("day", dayOf(now - 7 * DAY))).order("desc").first();
    // Yesterday's weather is no good to anybody.
    const lines = news?.lines.filter((_, i) => news.day === dayOf(now) || !isWeather(news.sources[i] ?? "")) ?? [];
    return lines.length ? lines : SPARE_BITS;
  },
});
