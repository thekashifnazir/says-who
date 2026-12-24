/** Plain-code checks on a quote. No AI in this file. */

const MIN_WORDS = 4;
const MAX_WORDS = 70;

/** Makes two copies of the same words compare equal, whatever the page's formatting. */
export function normalise(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\((?:[^()]|\([^)]*\))*\)/g, "$1")
    .replace(/\\?\[\\?\[?[\w\s]{1,14}\\?\]\\?\]?/g, " ")
    .replace(/<[^>]{1,200}>/g, " ")
    .replace(/[\u2018\u2019\u201B`]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/[*_#|\\]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,;:!?)])/g, "$1")
    .trim()
    .toLowerCase();
}

/** The same words without web formatting, for people to read. */
export function tidyQuote(quote: string): string {
  return quote
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\((?:[^()]|\([^)]*\))*\)/g, "$1")
    .replace(/\\?\[\\?\[?\d{1,3}\\?\]\\?\]?/g, "")
    .replace(/\\([[\]()*_.#-])/g, "$1")
    .replace(/\*\*|__|`/g, "")
    .replace(/(^|\W)[*_]([^*_]+)[*_](?=\W|$)/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

export type QuoteCheck = { ok: true } | { ok: false; reason: string };

/** Is this quote really on the page, word for word, and long enough to mean something? */
export function checkQuote(quote: string, page: string): QuoteCheck {
  const q = normalise(quote).replace(/^["']|["']$/g, "").trim();
  const words = q.split(" ").filter(Boolean).length;
  if (words < MIN_WORDS) return { ok: false, reason: "too short" };
  if (words > MAX_WORDS) return { ok: false, reason: "too long" };
  if (/\.\.\.|\u2026/.test(quote)) return { ok: false, reason: "has a gap in it" };
  if (q.endsWith("?")) return { ok: false, reason: "is a question" };
  const p = normalise(page);
  const at = p.indexOf(q);
  if (at < 0) return { ok: false, reason: "not on the page" };
  const before = p[at - 1] ?? " ";
  const after = p[at + q.length] ?? " ";
  if (/[a-z0-9]/.test(before) || (/[a-z0-9]$/.test(q) && /[a-z0-9]/.test(after))) {
    return { ok: false, reason: "cuts a word in half" };
  }
  return { ok: true };
}

/** Sites anyone can post to. Fun to read, not proof. */
const NOT_PROOF = [
  "reddit.com", "quora.com", "facebook.com", "instagram.com", "tiktok.com", "x.com",
  "twitter.com", "youtube.com", "pinterest.com", "threads.net", "threads.com", "answers.com",
  "yahoo.com", "medium.com", "stackexchange.com",
];

export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function canBeProof(url: string): boolean {
  const host = domainOf(url);
  return host !== "" && !NOT_PROOF.some((d) => host === d || host.endsWith("." + d));
}

/** The parts of a page most likely to matter, so the AI isn't sent a whole article. */
export function relevantParts(page: string, about: string, budget = 5000): string {
  const terms = new Set((about.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []).filter((t) => !STOP.has(t)));
  const parts = page.split(/\n+/).map((t) => t.trim()).filter((t) => t.length > 25);
  const scored = parts.map((text, i) => {
    const words = new Set(text.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []);
    let hits = 0;
    for (const t of terms) if (words.has(t)) hits++;
    return { i, text: text.slice(0, 1200), score: hits + (i < 6 ? 0.5 : 0) };
  });
  const chosen: typeof scored = [];
  let used = 0;
  for (const s of scored.sort((x, y) => y.score - x.score || x.i - y.i)) {
    if (used + s.text.length > budget) continue;
    chosen.push(s);
    used += s.text.length;
  }
  return chosen.sort((x, y) => x.i - y.i).map((s) => s.text).join("\n");
}

const STOP = new Set(
  "the and was were are has have had with that this from for you can does did which what who how many say really its not yes than into been".split(" "),
);
