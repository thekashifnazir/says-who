import { env } from "../_generated/server";
import type { AskModel, Source } from "../../shared/settle.ts";

/** Claude reads the pages and does the second look. Haiku unless AI_MODEL says otherwise. */
export function modelFromSettings(): AskModel | null {
  const key = env.ANTHROPIC_API_KEY;
  if (!key) return null;
  return async (system, user) => {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
      signal: AbortSignal.timeout(25_000),
      body: JSON.stringify({
        model: env.AI_MODEL ?? "claude-haiku-5-5",
        // Thinking spends from this budget too, so leave plenty of room.
        max_tokens: 8000,
        output_config: { effort: "medium" },
        system,
        messages: [{ role: "user", content: user }],
      }),
    });
    if (!response.ok) throw new Error(`Claude answered ${response.status}`);
    const data = (await response.json()) as { stop_reason?: string; content?: { type: string; text?: string }[] };
    // A thinking block can come first, so pick the answer out by type.
    const text = data.content?.filter((b) => b.type === "text").map((b) => b.text ?? "").join("");
    if (!text || data.stop_reason === "max_tokens") throw new Error(`Claude stopped early: ${data.stop_reason}`);
    return text;
  };
}

async function firecrawl(path: string, body: unknown, waitMs: number): Promise<unknown> {
  const apiKey = env.FIRECRAWL_API_KEY;
  if (!apiKey) throw new Error("No Firecrawl key");
  const response = await fetch(`https://api.firecrawl.dev/v2/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(waitMs),
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Firecrawl answered ${response.status}`);
  return ((await response.json()) as { data?: unknown }).data;
}

/** Left out of the search so they don't use up places. They're refused as proof anyway. */
export const SKIP = [
  "reddit.com", "quora.com", "facebook.com", "instagram.com", "tiktok.com", "x.com", "twitter.com",
  "youtube.com", "pinterest.com", "medium.com", "yahoo.com", "linkedin.com", "fandom.com",
];

/** The two answers help find pages about the actual argument, unless they're just yes and no or already in the question. */
export function searchFor(question: string, a: string, b: string): string {
  const extra = [a, b].filter((s) => s && !/^(yes|no)\b/i.test(s) && s.length <= 60 && !question.toLowerCase().includes(s.toLowerCase().replace(/^(the|an?) /, "")));
  return [question, ...extra].join(" ");
}

/** Firecrawl searches the web and hands back the full text of each page in one go. */
export async function searchPages(question: string, a = "", b = ""): Promise<Source[]> {
  const data = (await firecrawl("search", {
    query: searchFor(question, a, b),
    limit: 5,
    safe: true, // it's going on a big screen
    timeout: 25_000, // it gives up before we do, so we never pay for the same search twice
    excludeDomains: SKIP,
    scrapeOptions: {
      formats: ["markdown"],
      onlyMainContent: true,
      maxAge: 7 * 24 * 60 * 60 * 1000, // a week-old copy is fine for facts, and quicker
      parsers: [{ type: "pdf", maxPages: 1 }] // charged by the sheet,
    },
  }, 30_000)) as { web?: unknown } | undefined;
  return (Array.isArray(data?.web) ? data.web : []).flatMap((item) => {
    const r = item as { url?: unknown; title?: unknown; markdown?: unknown };
    if (typeof r.url !== "string" || typeof r.markdown !== "string") return [];
    return [{ url: r.url, title: typeof r.title === "string" ? r.title : r.url, text: r.markdown.slice(0, 200_000).toWellFormed() }];
  });
}

/** Opens the real page, lights up the line and takes its picture. Null if the line can't be found on show. */
export async function pictureOf(url: string, quote: string): Promise<Blob | null> {
  if (/\.pdf($|[?#])/i.test(url)) return null; // no page to photograph, and it's charged by the sheet
  const data = (await firecrawl("scrape", {
    url,
    formats: ["markdown"],
    timeout: 25_000,
    location: { country: "GB", languages: ["en-GB"] },
    viewport: { width: 1000, height: 560 },
    actions: [
      { type: "executeJavascript", script: lightUp(quote) },
      { type: "wait", milliseconds: 700 },
      // Late pictures push the line off the screen, so find it again just before the photo.
      { type: "executeJavascript", script: lightUp(quote) },
      { type: "wait", milliseconds: 400 },
      { type: "screenshot" },
      // Some pages scroll themselves back or fade the text out again. If it's gone by now, the photo's no good.
      { type: "executeJavascript", script: "(() => window.proofShows?.() === true)()" },
    ],
  }, 30_000)) as { actions?: { screenshots?: string[]; javascriptReturns?: { value?: unknown }[] } } | undefined;
  const shot = data?.actions?.screenshots?.[0];
  const saw = data?.actions?.javascriptReturns?.slice(-2) ?? [];
  if (saw.length < 2 || saw.some((r) => r.value !== true) || !shot) return null;
  const image = await fetch(shot, { signal: AbortSignal.timeout(10_000) });
  const blob = await image.blob();
  return image.ok && blob.type.startsWith("image/") && blob.size < 3_000_000 ? blob : null;
}

/** Runs inside the page. Matches letters and numbers only, so citation marks and fancy quotes don't matter. */
export function lightUp(quote: string): string {
  return `(() => {
  const want = ${JSON.stringify(quote)}.toLowerCase().replace(/[^\\p{L}\\p{N}]/gu, "");
  document.documentElement.style.zoom = "1.7";
  for (const block of [...document.querySelectorAll("p,li,td,blockquote,dd,figcaption,h1,h2,h3,div"), document.body]) {
    if (block.tagName === "DIV" && block.querySelector("p,li,div")) continue;
    for (const skip of ["sup,script,style", "script,style"]) { // [1] marks go first, but 100\u00b0 might need its raised bit
    const at = []; let text = "";
    const walk = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode()); ) {
      if (n.parentElement.closest(skip)) continue;
      for (let i = 0; i < n.data.length; i++) {
        const c = n.data[i].toLowerCase();
        if (/[\\p{L}\\p{N}]/u.test(c)) { text += c; for (const _ of c) at.push([n, i]); }
      }
    }
    const from = text.indexOf(want);
    if (from < 0 || !block.getClientRects().length) continue;
    const range = document.createRange();
    range.setStart(...at[from]);
    const [last, i] = at[from + want.length - 1];
    range.setEnd(last, i + 1);
    CSS.highlights.set("proof", new Highlight(range));
    const css = document.createElement("style");
    css.textContent = "::highlight(proof){background:#ffe37a;color:#16231d}";
    css.textContent += "*{pointer-events:auto!important}"; // so nothing can hide in front of the line
    css.textContent += "[data-holds-proof]::before,[data-holds-proof]::after{display:none!important}"; // some pages dim themselves this way
    for (let el = last.parentElement; el; el = el.parentElement) el.setAttribute("data-holds-proof", "");
    document.head.append(css);
    // Cookie boxes and sticky menus only get in the way.
    for (const el of document.querySelectorAll("body *")) {
      const p = getComputedStyle(el).position;
      if ((p === "fixed" || p === "sticky") && !el.contains(last)) el.style.setProperty("display", "none", "important");
    }
    // Some pages lock scrolling until you deal with the cookie box.
    for (const el of [document.documentElement, document.body]) for (const [k, v] of [["overflow", "visible"], ["position", "static"], ["height", "auto"], ["max-height", "none"]]) el.style.setProperty(k, v, "important");
    // As big as it can be with the whole line in the picture.
    let box;
    for (const zoom of ["1.7", "1.4", "1.2", "1"]) {
      document.documentElement.style.zoom = zoom;
      box = range.getBoundingClientRect();
      if (box.left >= 0 && box.right <= window.innerWidth) break;
    }
    window.scrollBy({ top: box.top - Math.max(60, (window.innerHeight - box.height) / 2), left: box.right > window.innerWidth ? box.left - 40 : 0, behavior: "instant" });
    // Only say yes if the line really can be seen: on the screen, with nothing on top of it.
    const look = () => {
      const now = range.getClientRects()[0];
      if (!now || now.top < 0 || now.bottom > window.innerHeight || now.left < 0 || now.left + 40 > window.innerWidth) return null;
      return document.elementFromPoint(now.left + Math.min(now.width / 2, 40), now.top + now.height / 2);
    };
    const ours = (el) => !!el && (range.intersectsNode(el) || last.parentElement.contains(el));
    let seen = look();
    // A box drawn in a layer of its own can still be in front. Take those away one at a time.
    for (let n = 0; n < 8 && seen && !ours(seen); n++) {
      let top = seen;
      while (top.parentElement && !top.parentElement.contains(last)) top = top.parentElement;
      top.style.setProperty("display", "none", "important");
      seen = look();
    }
    window.proofShows = () => {
      for (let el = last.parentElement; el; el = el.parentElement) if (+getComputedStyle(el).opacity < 0.5) return false;
      return ours(look());
    };
    return window.proofShows();
    }
  }
  return false;
})()`;
}
