import { env } from "../_generated/server";
import { readJson, type AskModel } from "../../shared/ai.ts";
import { grim, type Page } from "../../shared/smalltalk.ts";
import { STRIP, type Seen } from "../../shared/twos.ts";

const HAIKU = "claude-haiku-5-5";

/**
 * Every AI call goes through here. Haiku unless AI_MODEL says otherwise.
 * `quick` is for talking on the doorstep: a short answer, hardly any thinking, and it gives up after 8 seconds.
 */
export function modelFromSettings({ quick = false, room = 500, wait = 8_000 }: { quick?: boolean; /** For a longer answer, and longer to give it. Only when it's quick. */ room?: number; wait?: number } = {}): AskModel | null {
  const key = env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const model = env.AI_MODEL ?? HAIKU;
  // Haiku can answer with no thinking at all. The newer big models refuse that, so they get low effort and room to think.
  const noThinking = quick && model === HAIKU;
  return async (system, user) => {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
      signal: AbortSignal.timeout(quick ? wait : 25_000),
      body: JSON.stringify({
        model,
        // Thinking spends from this budget too, so leave plenty of room when it's on.
        max_tokens: noThinking ? room : quick ? room + 1500 : 8000,
        ...(noThinking ? { thinking: { type: "disabled" } } : {}),
        output_config: { effort: quick ? "low" : "medium" },
        system,
        messages: [{ role: "user", content: user }],
      }),
    });
    if (!response.ok) throw new Error(`Claude answered ${response.status}`);
    const data = (await response.json()) as { stop_reason?: string; content?: { type: string; text?: string }[] };
    // A thinking block can come first, so pick the answer out by type.
    const text = data.content?.filter((b) => b.type === "text").map((b) => b.text ?? "").join("");
    if (!text || data.stop_reason === "max_tokens" || data.stop_reason === "refusal") throw new Error(`Claude stopped early: ${data.stop_reason}`);
    return text;
  };
}

/** For replies on the doorstep, which have to feel instant. */
export const quickModel = () => modelFromSettings({ quick: true });

/** Practice copies leave Firecrawl's credits for the real thing. */
export const canReadNews = () => Boolean(env.FIRECRAWL_API_KEY) && !env.SPARE_FIRECRAWL;

async function firecrawl(path: string, body: unknown, wait = 25_000): Promise<unknown> {
  const response = await fetch(`https://api.firecrawl.dev/v2/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.FIRECRAWL_API_KEY}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(wait + 5000),
    // It gives up before we do, so we never pay for the same page twice.
    body: JSON.stringify({ ...(body as object), timeout: wait }),
  });
  if (!response.ok) throw new Error(`Firecrawl answered ${response.status}`);
  return ((await response.json()) as { data?: unknown }).data;
}

const HOUR = 60 * 60 * 1000;

function asPage(item: unknown, url?: string): Page[] {
  const r = (item ?? {}) as { url?: unknown; title?: unknown; markdown?: unknown; metadata?: { title?: unknown; statusCode?: unknown } };
  const from = url ?? r.url, status = r.metadata?.statusCode, title = r.title ?? r.metadata?.title;
  if (typeof from !== "string" || typeof r.markdown !== "string" || (typeof status === "number" && status >= 400)) return [];
  return [{ url: from, title: typeof title === "string" ? title : "", text: r.markdown.slice(0, 60_000).toWellFormed() }];
}

/** Reads one page. One credit. */
export async function readPage(url: string): Promise<Page[]> {
  return asPage(await firecrawl("scrape", { url, formats: ["markdown"], onlyMainContent: true, maxAge: HOUR }), url);
}

/** This week's pages from one site, with their words. Two credits, and one more for each page. */
export async function searchNews(query: string, site: string, limit: number): Promise<Page[]> {
  const data = (await firecrawl("search", {
    query, limit, safe: true, tbs: "qdr:w", location: "United Kingdom", includeDomains: [site],
    scrapeOptions: { formats: ["markdown"], onlyMainContent: true, maxAge: HOUR },
  })) as { web?: unknown } | undefined;
  return (Array.isArray(data?.web) ? data.web : []).flatMap((item) => asPage(item));
}

/** The encyclopedia's page about something, if it has one by that name. It knows its plurals. One credit. */
export async function readAbout(topic: string): Promise<Page[]> {
  const url = `https://en.wikipedia.org/wiki/${encodeURIComponent((topic.charAt(0).toUpperCase() + topic.slice(1)).replace(/\s+/g, "_"))}`;
  const pages = asPage(await firecrawl("scrape", { url, formats: ["markdown"], onlyMainContent: true, maxAge: 30 * 24 * HOUR }), url);
  return pages.filter((p) => !/\bmay (?:also )?refer to\b/i.test(p.text.slice(0, 1500))); // a list of other pages isn't about anything
}

/** Pages about one thing, from sites we trust, with their words. Two credits, and one more for each page. Nobody waits for it, but it's no use once they've gone home. */
export async function searchAbout(query: string, sites: string[], limit: number): Promise<Page[]> {
  const data = (await firecrawl("search", {
    query, limit, safe: true, location: "United Kingdom", includeDomains: sites,
    scrapeOptions: { formats: ["markdown"], onlyMainContent: true, maxAge: 30 * 24 * HOUR },
  }, 25_000)) as { web?: unknown } | undefined;
  return (Array.isArray(data?.web) ? data.web : []).flatMap((item) => asPage(item));
}

export type Snaps = { /** For the paper: the headline, lit up. */ photo: Blob; /** All the words on the page. */ page: string; /** For the quiz: the words of the story, a screenful at a time, and where each sentence is. */ screens: Blob[]; sentences: Seen[] };
const SCREENS = 3;

/**
 * Opens a story's page, tidies it, lights up the headline and takes its picture. Then, while it's there, a few more of the
 * words underneath. One credit for the lot.
 * Null if the headline can't be seen, or there's anything on show we wouldn't let a neighbour say.
 */
export async function picturesOf(url: string, title: string): Promise<Snaps | null> {
  const run = (script: string) => ({ type: "executeJavascript", script });
  const data = (await firecrawl("scrape", {
    url,
    formats: ["markdown"],
    location: { country: "GB", languages: ["en-GB"] },
    viewport: { width: 680, height: 480 }, // too narrow for a column of other stories down the side
    actions: [
      run(showHeadline(title)),
      { type: "wait", milliseconds: 1500 },
      run(showHeadline(title)), // late pictures push it off the screen, so find it again just before the photo
      { type: "wait", milliseconds: 400 },
      { type: "screenshot" },
      run("(() => window.onShow?.() ?? '')()"), // and it has to be there still
      ...Array.from({ length: SCREENS }, () => [run(showWords()), { type: "wait", milliseconds: 300 }, { type: "screenshot" }, run("(() => window.onWords?.() ?? '')()")]).flat(),
    ],
  })) as { markdown?: string; actions?: { screenshots?: string[]; javascriptReturns?: { value?: unknown }[] } } | undefined;
  const { screenshots = [], javascriptReturns = [] } = data?.actions ?? {}, page = data?.markdown ?? "";
  const words = javascriptReturns[2]?.value;
  if (typeof words !== "string" || !words || grim(words)) return null;
  const photo = await photoAt(screenshots[0]);
  if (!photo) return null;
  // The others are a bonus. What's round each line has to be just as fit to be seen.
  const screens: Blob[] = [], sentences: Seen[] = [];
  for (let i = 0; i < SCREENS; i++) {
    const got = readJson(String(javascriptReturns[4 + i * 2]?.value ?? "")) as { sentences?: (Omit<Seen, "shot"> & { near: string })[] } | null;
    const fit = (got?.sentences ?? []).filter((x) => x.near && !grim(x.near)).slice(0, 10); // only the strip round the line is ever shown
    if (!fit.length) continue;
    const under = await photoAt(screenshots[1 + i]);
    if (under) sentences.push(...fit.map(({ text, boxes }) => ({ text, boxes, shot: screens.length }))) && screens.push(under);
  }
  return { photo, page, screens, sentences };
}

async function photoAt(shot: string | undefined): Promise<Blob | null> {
  if (!shot) return null;
  const image = await fetch(shot, { signal: AbortSignal.timeout(10_000) }).catch(() => null), blob = await image?.blob();
  return image?.ok && blob?.type.startsWith("image/") && blob.size < 3_000_000 ? blob : null;
}

/**
 * Runs inside the page, after showHeadline. Leaves out the pictures between the headline and the words, so both fit, and
 * gives back every sentence you can see all of, with where it is and all the words near it. Run it again and it does the next screenful.
 */
export function showWords(): string {
  return `(() => {
  const head = CSS.highlights.get("headline")?.values().next().value?.startContainer;
  const heading = window.theHeading ??= head && (head.nodeType === 1 ? head : head.parentElement);
  window.onWords = () => "";
  if (!heading) return "";
  const after = (el) => heading.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING;
  const next = [...document.querySelectorAll("h1,h2")].find((h) => after(h) && h.getClientRects().length && h.tagName === heading.tagName);
  const mine = (el) => after(el) && !heading.contains(el) && !(next && (next.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING));
  for (const el of document.querySelectorAll("figure,picture,img,video,iframe,svg,[data-component='image-block'],[data-component='video-block'],[data-component='byline-block'],[data-component='links-block']")) if (mine(el) && !el.querySelector("p")) el.style.setProperty("display", "none", "important");
  CSS.highlights.delete("headline");
  const paras = [...document.querySelectorAll("p")].filter((p) => mine(p) && p.getClientRects().length && !p.closest("nav,aside,footer,form,li a") && p.textContent.trim().split(/\\s+/).length > 5);
  // Carry on from the first one they couldn't see all of last time.
  const from = paras.find((p) => !window.lastSeen || (p !== window.lastSeen && window.lastSeen.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING));
  if (!from) return "";
  // The headline as well, if there's room for both. Otherwise only the words.
  const top = heading.getBoundingClientRect().top, start = from.getBoundingClientRect().top;
  window.scrollBy({ top: (!window.lastSeen && start - top < innerHeight * 0.55 ? top : start) - 24, behavior: "instant" });
  window.lastSeen = paras.filter((p) => { const r = p.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }).at(-1) ?? from;
  window.onWords = () => {
    const sentences = [];
    for (const p of paras) {
      const nodes = [], walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      let all = "";
      for (let n; (n = walk.nextNode()); ) { nodes.push({ n, from: all.length }); all += n.data; }
      const at = (i, end) => { const k = nodes.findLastIndex((x) => (end ? x.from < i : x.from <= i)); return [nodes[k].n, i - nodes[k].from]; };
      for (const m of all.matchAll(/[^\\s.!?](?:[^.!?]|[.!?](?!\\s|$))*[.!?](?=\\s|$)/g)) {
        const r = document.createRange();
        r.setStart(...at(m.index)); r.setEnd(...at(m.index + m[0].length, true));
        const boxes = [...r.getClientRects()].filter((b) => b.width > 2 && b.height > 2);
        if (!boxes.length || boxes.some((b) => b.top < 0 || b.bottom > innerHeight || b.left < 0 || b.right > innerWidth)) continue;
        // One box for each line, however many links and bold bits there are in it.
        const lines = [];
        for (const b of boxes) { const l = lines.find((x) => Math.abs(x.top - b.top) < b.height / 2); if (l) { l.left = Math.min(l.left, b.left); l.right = Math.max(l.right, b.right); l.top = Math.min(l.top, b.top); l.bottom = Math.max(l.bottom, b.bottom); } else lines.push({ left: b.left, right: b.right, top: b.top, bottom: b.bottom }); }
        const part = (n, of) => Math.round((n / of) * 10000) / 10000;
        sentences.push({ text: m[0].replace(/\\s+/g, " ").trim(), boxes: lines.map((l) => ({ x: part(l.left, innerWidth), y: part(l.top, innerHeight), w: part(l.right - l.left, innerWidth), h: part(l.bottom - l.top, innerHeight) })) });
      }
    }
    // Everything in the strip of the photo that'd be shown with each one.
    const seen = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), r = document.createRange();
    for (let n; (n = walk.nextNode()); ) {
      if (!n.data.trim() || n.parentElement.closest("script,style,noscript")) continue;
      r.selectNodeContents(n);
      const b = r.getBoundingClientRect();
      if (b.width > 1 && b.height > 1 && b.bottom > 0 && b.top < innerHeight) seen.push({ data: n.data, top: b.top / innerHeight, end: b.bottom / innerHeight });
    }
    for (const x of sentences) {
      const mid = (Math.min(...x.boxes.map((b) => b.y)) + Math.max(...x.boxes.map((b) => b.y + b.h))) / 2, top = Math.max(0, Math.min(1 - ${STRIP}, mid - ${STRIP} / 2));
      x.near = seen.filter((w) => w.end > top && w.top < top + ${STRIP}).map((w) => w.data).join(" ");
    }
    return JSON.stringify({ sentences });
  };
  return window.onWords();
})()`;
}

/**
 * Runs inside the page. Puts the headline at the top with a highlighter over it, and
 * gives back every word on show, or nothing if the headline's hidden behind something.
 */
export function showHeadline(title: string): string {
  return `(() => {
  const flat = (s) => s.toLowerCase().replace(/[^\\p{L}\\p{N}]/gu, "");
  const want = flat(${JSON.stringify(title)});
  const heads = [...document.querySelectorAll("h1,h2,h3")].filter((h) => flat(h.textContent) && h.getClientRects().length);
  const head = heads.find((h) => { const t = flat(h.textContent); return want && (t.includes(want) || (t.length > 15 && want.includes(t))); }) ?? heads.find((h) => h.tagName === "H1");
  if (!head) return "";
  // Cookie boxes and sticky menus only get in the way, and some lock the page till you've dealt with them.
  for (const el of document.querySelectorAll("body *")) {
    const p = getComputedStyle(el).position;
    if ((p === "fixed" || p === "sticky") && !el.contains(head)) el.style.setProperty("display", "none", "important");
  }
  for (const el of [document.documentElement, document.body]) for (const [k, v] of [["overflow", "visible"], ["position", "static"], ["height", "auto"], ["max-height", "none"]]) el.style.setProperty(k, v, "important");
  const range = document.createRange();
  range.selectNodeContents(head);
  CSS.highlights.set("headline", new Highlight(range));
  if (!document.getElementById("lit")) {
    const css = document.createElement("style");
    css.id = "lit";
    css.textContent = "::highlight(headline){background:#ffe04a;color:#14213d}";
    document.head.append(css);
  }
  window.scrollBy({ top: head.getBoundingClientRect().top - 28, behavior: "instant" });
  window.onShow = () => {
    const box = range.getClientRects()[0];
    if (!box || box.top < 0 || box.top > 120 || box.left < 0) return "";
    const top = document.elementFromPoint(box.left + Math.min(box.width / 2, 40), box.top + box.height / 2);
    if (!top || !(head.contains(top) || top.contains(head))) return "";
    let words = "";
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode()); ) {
      if (!n.data.trim() || n.parentElement.closest("script,style,noscript")) continue;
      const r = n.parentElement.getBoundingClientRect();
      if (r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth) words += n.data + " ";
    }
    return words;
  };
  return window.onShow();
})()`;
}
