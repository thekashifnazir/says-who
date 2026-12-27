import { cleanup, start, vResultValidator, vWorkflowId, WorkflowManager } from "@convex-dev/workflow";
import { v, type Infer } from "convex/values";
import { checkLines, chooseLines, dayOf, fitStories, isWeather, SPARE_BITS, storiesIn, type Story } from "../shared/smalltalk.ts";
import { makeTwos } from "../shared/twos.ts";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalAction, internalMutation, internalQuery, type MutationCtx, type QueryCtx } from "./_generated/server";
import { canReadNews, modelFromSettings, picturesOf, readPage, searchNews } from "./lib/outside.ts";
import { box, two } from "./schema";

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
const vSeen = v.object({ text: v.string(), shot: v.number(), boxes: v.array(box) });
/** What came back from photographing a page: the paper's picture, and for the quiz, a picture of the words and where each sentence is. */
const vSnaps = v.object({ picture: v.id("_storage"), page: v.string(), shots: v.array(v.id("_storage")), sentences: v.array(vSeen) });
type Snapped = Infer<typeof vSnaps>;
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
  const snaps = await Promise.all(bits.map((b): Promise<Snapped | null> | null => isWeather(b.source) ? null : step.runAction(internal.news.photograph, { url: b.source, title: b.title }, { retry: false }).catch(() => null)));
  // And so is the quiz. If it can't be made, there's just no quiz today.
  const matters = bits.flatMap((b, i) => { const s = snaps[i]; return s?.sentences.length ? [{ line: b.line, url: b.source, title: b.title, page: s.page, sentences: s.sentences }] : []; });
  const made = matters.length ? await step.runAction(internal.news.quiz, { matters }).catch(() => []) : [];
  const twos = made.map(({ shot, ...t }) => ({ ...t, shot: snaps.find((s) => s?.sentences.some((x) => x.text === t.fact && x.shot === shot))!.shots[shot]! }));
  const spare = snaps.flatMap((s) => s?.shots ?? []).filter((id) => !twos.some((t) => t.shot === id));
  await step.runMutation(internal.news.save, { day, lines: bits.map((b) => b.line), sources: bits.map((b) => b.source), pictures: snaps.map((s) => s?.picture ?? null), twos, spare, at });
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
  returns: v.union(vSnaps, v.null()),
  handler: async (ctx, { url, title }): Promise<Snapped | null> => {
    const snaps = await picturesOf(url, title);
    if (!snaps) return null;
    const { photo, page, screens, sentences } = snaps;
    return { picture: await ctx.storage.store(photo), page: page.slice(0, 12_000), shots: await Promise.all(screens.map((x) => ctx.storage.store(x))), sentences };
  },
});

const vMatter = v.object({ line: v.string(), url: v.string(), title: v.string(), page: v.string(), sentences: v.array(vSeen) });
/** Step 5: a true sentence off each page and a daft one to go with it, for the end of a round. Two questions to Claude, once a day. */
export const quiz = internalAction({
  args: { matters: v.array(vMatter) },
  returns: v.array(v.object({ fact: v.string(), fib: v.string(), url: v.string(), boxes: v.array(box), shot: v.number() })),
  handler: async (_ctx, { matters }) => await makeTwos(matters, model()),
});

/** Step 6. One lot a day. `sources` and `pictures` match `lines`, one for one. */
export const save = internalMutation({
  args: { day: v.string(), lines: v.array(v.string()), sources: v.array(v.string()), pictures: v.optional(vPictures), twos: v.optional(v.array(v.object(two))), /** Photos nobody wanted in the end. */ spare: v.optional(v.array(v.id("_storage"))), at: v.number() },
  returns: v.null(),
  handler: async (ctx, { spare = [], ...news }) => {
    for (const id of spare) await ctx.storage.delete(id);
    if (await isIn(ctx, news.day)) for (const id of photosOf(news)) await ctx.storage.delete(id);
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

/** Every photo a day has. Two stories can come off one page, but each has its own. */
const photosOf = ({ pictures = [], twos = [] }: Pick<Doc<"news">, "pictures" | "twos">): Id<"_storage">[] => [...new Set([...pictures, ...twos.map((t) => t.shot)].filter((id) => id != null))];

/** An old day goes, and its photos with it. */
export async function forget(ctx: MutationCtx, news: Doc<"news">) {
  for (const id of photosOf(news)) await ctx.storage.delete(id);
  await ctx.db.delete("news", news._id);
}

/** Today's, or the last good day's within a week. Yesterday's weather is no good to anybody. */
const paperNow = (ctx: QueryCtx) => ctx.db.query("news").withIndex("by_day", (q) => q.gte("day", dayOf(Date.now() - 7 * DAY))).order("desc").first();
async function latest(ctx: QueryCtx) {
  const now = Date.now(), news = await paperNow(ctx);
  return (news?.lines ?? []).map((line, i) => ({ line, url: news!.sources[i] ?? "", picture: news!.pictures?.[i] ?? null })).filter(({ url }) => news!.day === dayOf(now) || !isWeather(url));
}

/** The pairs that came with the same paper. */
export const twosToday = async (ctx: QueryCtx) => (await paperNow(ctx))?.twos ?? [];

/** The story for one game's paper: a real one, not the weather, and not one they've had lately, unless there's nothing else. Null if there isn't one. */
export async function storyFor(ctx: MutationCtx, /** Newest first. */ had: string[] = []) {
  const real = (await latest(ctx)).filter(({ line, url }) => URL.canParse(url) && !isWeather(url)), fresh = real.filter(({ line }) => !had.includes(line)), stories = fresh.length ? fresh : real.filter(({ line }) => line !== had[0]);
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
