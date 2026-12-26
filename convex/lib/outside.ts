import { env } from "../_generated/server";
import type { AskModel } from "../../shared/ai.ts";
import { grim, type Page } from "../../shared/smalltalk.ts";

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

/** Pages about one thing, from sites we trust, with their words. Two credits, and one more for each page. Somebody's waiting, so it gives up early. */
export async function searchAbout(query: string, sites: string[], limit: number): Promise<Page[]> {
  const data = (await firecrawl("search", {
    query, limit, safe: true, location: "United Kingdom", includeDomains: sites,
    scrapeOptions: { formats: ["markdown"], onlyMainContent: true, maxAge: 30 * 24 * HOUR },
  }, 12_000)) as { web?: unknown } | undefined;
  return (Array.isArray(data?.web) ? data.web : []).flatMap((item) => asPage(item));
}

/**
 * Opens a story's page, tidies it, lights up the headline and takes its picture. One credit.
 * Null if the headline can't be seen, or there's anything on show we wouldn't let a neighbour say.
 */
export async function pictureOf(url: string, title: string): Promise<Blob | null> {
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
    ],
  })) as { actions?: { screenshots?: string[]; javascriptReturns?: { value?: unknown }[] } } | undefined;
  const shot = data?.actions?.screenshots?.[0], words = data?.actions?.javascriptReturns?.at(-1)?.value;
  if (!shot || typeof words !== "string" || !words || grim(words)) return null;
  const image = await fetch(shot, { signal: AbortSignal.timeout(10_000) });
  const blob = await image.blob();
  return image.ok && blob.type.startsWith("image/") && blob.size < 3_000_000 ? blob : null;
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
