import { cleanup, start, vResultValidator, vWorkflowId, WorkflowManager } from "@convex-dev/workflow";
import { v } from "convex/values";
import { checkLines, chooseLines, dayOf, fitStories, isWeather, SPARE_BITS, storiesIn, type Story } from "../shared/smalltalk.ts";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalAction, internalMutation, internalQuery, type MutationCtx, type QueryCtx } from "./_generated/server";
import { canReadNews, modelFromSettings, pictureOf, readPage, searchNews } from "./lib/outside.ts";

const DAY = 24 * 60 * 60 * 1000;
const FEWEST = 3; // fewer than this and yesterday's are better

/** The pages with the lightest news in Britain. */
const PAGES = [
  "https://www.bbc.co.uk/news/topics/cx2pk70323et", // Uplifting stories
  "https://www.bbc.co.uk/news/topics/clm1wxp533pt", // Animals
  "https://www.bbc.co.uk/newsround",
  "https://weather.metoffice.gov.uk/forecast/uk",
];

/**
 * The day's paper, about 17 Firecrawl credits. It's a workflow because it's a dozen slow
 * calls to other people: each one's answer is saved, so a hiccup repeats that call and not
 * the whole morning, and nothing's paid for twice.
 */
export const workflow = new WorkflowManager(components.workflow, {
  // Firecrawl's free plan opens two pages at a time.
  workpoolOptions: { maxParallelism: 2, retryActionsByDefault: true, defaultRetryBehavior: { maxAttempts: 2, initialBackoffMs: 2000, base: 2 } },
});

const vStory = v.object({ url: v.string(), title: v.string(), text: v.string(), age: v.number(), weather: v.boolean() });
const vChoice = v.object({ line: v.string(), story: vStory });
const vBit = v.object({ line: v.string(), source: v.string(), title: v.string() });
const vPictures = v.array(v.union(v.id("_storage"), v.null()));

export const edition = workflow.define({ args: { day: v.string(), at: v.number() }, returns: v.null() }).handler(async (step, { day, at }): Promise<null> => {
  // One page being down shouldn't lose the rest.
  const trouble: string[] = [];
  const read = await Promise.all([...PAGES, null].map((url) => step.runAction(internal.news.read, { url, at }).catch((e: unknown): Story[] => { trouble.push(String(e)); return []; })));
  const stories = fitStories(read.flat());
  if (!stories.length && trouble[0]) throw new Error(trouble[0]);
  const chosen = await step.runAction(internal.news.choose, { stories });
  const bits = await step.runAction(internal.news.check, { chosen });
  if (bits.length < FEWEST) throw new Error(`Only ${bits.length} good lines`);
  // A photo's a bonus, so one go each, and nobody minds if it doesn't come out.
  const pictures = await Promise.all(bits.map((b) => isWeather(b.source) ? null : step.runAction(internal.news.photograph, { url: b.source, title: b.title }, { retry: false }).catch(() => null)));
  await step.runMutation(internal.news.save, { day, lines: bits.map((b) => b.line), sources: bits.map((b) => b.source), pictures, at });
  return null;
});

/** Finds today's news. Run it again and it does nothing if today's is in. */
export const refresh = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    if (!canReadNews() || !modelFromSettings()) return null; // a practice copy, or no keys. The spare lines do fine
    const at = Date.now(), day = dayOf(at);
    if (!(await isIn(ctx, day))) await start(ctx, internal.news.edition, { day, at }, { onComplete: internal.news.finished, context: null });
    return null;
  },
});

const isIn = async (ctx: QueryCtx, day: string) => (await ctx.db.query("news").withIndex("by_day", (q) => q.eq("day", day)).first()) !== null;

/** Step 1, once for each page, and once with no page for a search. Only the stories come back: whole pages are too big to keep. */
export const read = internalAction({
  args: { url: v.union(v.string(), v.null()), at: v.number() },
  returns: v.array(vStory),
  handler: async (_ctx, { url, at }) => {
    const pages = url ? await readPage(url) : await searchNews("BBC stories to make you smile this week", "bbc.co.uk", 3);
    return pages.flatMap((p) => storiesIn(p, at)).slice(0, 40);
  },
});

function model() {
  const ask = modelFromSettings();
  if (!ask) throw new Error("No AI to ask");
  return ask;
}

/** Step 2: Claude chooses, and code throws out any line that isn't in its story. */
export const choose = internalAction({ args: { stories: v.array(vStory) }, returns: v.array(vChoice), handler: async (_ctx, { stories }) => await chooseLines(stories, model()) });

/** Step 3: a second look by a Claude that didn't choose them. */
export const check = internalAction({ args: { chosen: v.array(vChoice) }, returns: v.array(vBit), handler: async (_ctx, { chosen }) => await checkLines(chosen, model()) });

/** Step 4, once for each story: Firecrawl photographs the real page. */
export const photograph = internalAction({
  args: { url: v.string(), title: v.string() },
  returns: v.union(v.id("_storage"), v.null()),
  handler: async (ctx, { url, title }): Promise<Id<"_storage"> | null> => {
    const photo = await pictureOf(url, title);
    return photo ? await ctx.storage.store(photo) : null;
  },
});

/** Step 5. One lot a day. `sources` and `pictures` match `lines`, one for one. */
export const save = internalMutation({
  args: { day: v.string(), lines: v.array(v.string()), sources: v.array(v.string()), pictures: v.optional(vPictures), at: v.number() },
  returns: v.null(),
  handler: async (ctx, news) => {
    if (await isIn(ctx, news.day)) for (const id of news.pictures ?? []) { if (id) await ctx.storage.delete(id); }
    else await ctx.db.insert("news", news);
    return null;
  },
});

/** Tells us if it didn't work, and clears away the saved steps. */
export const finished = internalMutation({
  args: { workflowId: vWorkflowId, result: vResultValidator, context: v.null() },
  returns: v.null(),
  handler: async (ctx, { workflowId, result }) => {
    if (result.kind === "failed") {
      console.warn("No fresh news:", result.error.slice(0, 300));
      const status = Number(/answered (\d{3})/.exec(result.error)?.[1]) || undefined;
      await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "news-failed", status });
    }
    await ctx.scheduler.runAfter(1000, internal.news.sweep, { workflowId });
    return null;
  },
});

export const sweep = internalMutation({
  args: { workflowId: vWorkflowId },
  returns: v.null(),
  handler: async (ctx, { workflowId }) => { await cleanup(ctx, components.workflow, workflowId); return null; },
});

/** An old day goes, and its photos with it. */
export async function forget(ctx: MutationCtx, news: Doc<"news">) {
  for (const id of news.pictures ?? []) if (id) await ctx.storage.delete(id);
  await ctx.db.delete("news", news._id);
}

/** Today's, or the last good day's within a week. Yesterday's weather is no good to anybody. */
async function latest(ctx: QueryCtx) {
  const now = Date.now();
  const news = await ctx.db.query("news").withIndex("by_day", (q) => q.gte("day", dayOf(now - 7 * DAY))).order("desc").first();
  return (news?.lines ?? []).map((line, i) => ({ line, url: news!.sources[i] ?? "", picture: news!.pictures?.[i] ?? null })).filter(({ url }) => news!.day === dayOf(now) || !isWeather(url));
}

/** The story for one game's paper: a real one, not the weather, and not the one they had last time. Null if there isn't one. */
export async function storyFor(ctx: MutationCtx, last?: string) {
  const stories = (await latest(ctx)).filter(({ line, url }) => line !== last && URL.canParse(url) && !isWeather(url));
  const one = stories[Math.floor(Math.random() * stories.length)];
  return one ? { text: one.line, site: new URL(one.url).hostname.replace(/^www\./, ""), url: one.url, ...(one.picture ? { picture: one.picture } : {}) } : null;
}

/** The day's small talk, or the spare lines. Never empty. */
export const today = internalQuery({
  args: {},
  returns: v.array(v.string()),
  handler: async (ctx) => {
    const lines = (await latest(ctx)).map((n) => n.line);
    return lines.length ? lines : SPARE_BITS;
  },
});
