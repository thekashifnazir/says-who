/** Plain-code checks on a quote. No AI in this file. */

const MIN_WORDS = 4;
const MAX_WORDS = 80;

/**
 * A page as a person would read it: links, bold and citation marks gone, every
 * word kept. What we search is exactly what we show.
 */
export function plainText(markdown: string): string {
  return markdown
    .replace(/!\[[^\]]*\]\((?:[^()]|\([^)]*\))*\)/g, " ")
    .replace(/\[([^\][]*)\]\((?:[^()]|\([^)]*\))*\)/g, "$1")
    .replace(/<?\bhttps?:\/\/[^\s<>)]+>?/g, " ")
    .replace(/<\/?(?:a|b|i|em|strong|sup|sub|span|br|p|div|img|u|code|small|mark|t[drh]|table|tbody|thead|li|ul|ol|h[1-6])(?:\s[^<>]*)?\/?>/gi, " ")
    .replace(/\\?\[\\?\[?\d{1,3}\\?\]\\?\]?/g, "")
    .replace(/\\([[\]()*_.#+!|-])/g, "$1")
    .replace(/(\*\*|__)([^*_\n]{3,}?)\1(?=[\p{L}\p{N}])/gu, "$2 ") // "**not**triggered" is two words
    .replace(/\*\*|__|`/g, "")
    .replace(/(^|[^\w*])[*_](?=\S)([^*_\n]*[^*_\s])[*_](?=[^\w*]|$)/gm, "$1$2")
    .replace(/^[ \t]*(?:#{1,6}|[-*+>]|\d{1,3}\.)[ \t]+/gm, "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ +([.,;:!?)])/g, "$1")
    .trim();
}

/** Letter for letter, so a position in one is the same position in the other. */
function fold(text: string): string {
  return Array.from({ length: text.length }, (_, i) => {
    const c = text[i];
    if (/[\u2018\u2019\u201B]/.test(c)) return "'";
    if (/[\u201C\u201D]/.test(c)) return '"';
    if (/[\u2010-\u2015\u2212]/.test(c)) return "-";
    const low = c.toLowerCase();
    return low.length === 1 ? low : c;
  }).join("");
}

const SHORT = /(?:\b(?:Dr|Mr|Mrs|Ms|St|Prof|No|vs|c|ca|approx|etc|e\.g|i\.e|Inc|Ltd|Jr|Sr|Mt|Fig|Vol|pp?)|\b[A-Z](?:\.[A-Z])*)\.$/;

/** Where each sentence starts in a line. When unsure it doesn't split, so we show more, not less. */
function sentenceStarts(line: string): number[] {
  const starts = [0];
  for (const m of line.matchAll(/[.!?]["'\u201D\u2019)\]]*\s+(?=["'\u201C\u2018(]?[A-Z0-9])/g)) {
    if (m[0][0] === "." && SHORT.test(line.slice(0, m.index + 1))) continue;
    starts.push(m.index + m[0].length);
  }
  return starts;
}

export type Found =
  | { ok: true; quote: string; around: string }
  | { ok: false; reason: string };

/**
 * "It's against the law if you're:" means nothing without its bullet, and the
 * bullet means nothing without it. So each bullet is also read with its opening line.
 */
function ledLists(page: string): string[] {
  const out: string[] = [];
  let lead = "";
  for (const raw of page.split("\n")) {
    const line = plainText(raw);
    if (!line) continue;
    if (/^\s*(?:[-*+]|\d{1,3}\.)\s+/.test(raw)) { if (lead) out.push(`${lead} ${line}`); }
    else lead = line.endsWith(":") && line.split(" ").length <= 40 ? line : "";
  }
  return out;
}

const numbers = (text: string) => (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => Number(n.replaceAll(",", "")));

/** "Between 206 and 213 bones" allows 212, but it doesn't prove it. */
export function onlyARange(quote: string, claim: string): boolean {
  const [n, ...more] = numbers(claim);
  if (n === undefined || more.length > 0 || numbers(quote).includes(n)) return false;
  for (const m of quote.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(?:and|to|or|-|\u2013|\u2014)\s*(\d[\d,]*(?:\.\d+)?)/gi)) {
    const [low, high] = [numbers(m[1])[0], numbers(m[2])[0]];
    if (low < n && n < high) return true;
  }
  return false;
}

/** Anybody at the place can have one of these. */
const PERSONAL = /^(sites|people|blogs?|personal|students?|home|users?|web|medium|wordpress)\.[^/]+\.(edu|ac\.uk)|^[^/]+\.(edu|ac\.uk)\/(~|people\/|users?\/|blogs?\/|students?\/|personal\/)/;

/** Who to put first when several sites agree. 1 is a site we don't know, 2 is a big name, 3 is a museum, university or government. */
export function standing(url: string): number {
  const host = domainOf(url);
  if (PERSONAL.test(`${host}${/^https?:\/\/[^/]+(\/[^?#]*)?/.exec(url)?.[1] ?? ""}`)) return 1; // a student's blog isn't the university
  if (/(^|\.)(gov|edu|mil|int)$|(^|\.)(gov|ac|nhs|edu)\.[a-z]{2}$|(^|\.)(nasa|nhm|bl|parliament|royal)\./.test(host)) return 3;
  return KNOWN.some((d) => host === d || host.endsWith("." + d)) ? 2 : 1;
}
export const KNOWN = [
  "britannica.com", "wikipedia.org", "bbc.co.uk", "bbc.com", "nationalgeographic.com", "nationalgeographic.co.uk", "smithsonianmag.com",
  "history.com", "historyextra.com", "scientificamerican.com", "newscientist.com", "nature.com", "science.org", "sciencealert.com", "livescience.com",
  "theguardian.com", "reuters.com", "apnews.com", "nytimes.com", "time.com", "merriam-webster.com", "oed.com", "dictionary.cambridge.org",
  "guinnessworldrecords.com", "nationaltrust.org.uk", "english-heritage.org.uk", "rac.co.uk", "theaa.com", "usga.org", "randa.org", "fifa.com", "olympics.com", "snopes.com", "fullfact.org",
  "nsidc.org", "worldwildlife.org", "wwf.org.uk", "rspb.org.uk", "audubon.org", "amnh.org", "kew.org", "rhs.org.uk", "mayoclinic.org", "clevelandclinic.org", "who.int", "britishmuseum.org",
  "sciencemuseum.org.uk", "rsc.org", "acs.org", "space.com", "skyatnightmagazine.com", "sciencefocus.com", "discovermagazine.com", "popsci.com", "theconversation.com", "npr.org", "independent.co.uk",
  "yougov.com", "yougov.co.uk", "ipsos.com", "pewresearch.org", "gallup.com", "collinsdictionary.com", "howstuffworks.com", "worldatlas.com",
];

/**
 * Finds the AI's line on the page, then widens it to the whole sentence. The AI
 * can't cut off "it's a myth that...", because we show the page's words, not its.
 */
export function findOnPage(offered: string, page: string): Found {
  if (/\.\.\.|\u2026/.test(offered)) return { ok: false, reason: "has a gap in it" };
  const q = fold(plainText(offered).replace(/\s+/g, " ")).replace(/^["']+|["']+$/g, "").trim();
  if (q.split(" ").filter(Boolean).length < MIN_WORDS) return { ok: false, reason: "too short" };
  const lines = [...plainText(page).split("\n").map((l) => l.trim()).filter(Boolean), ...ledLists(page)];
  for (const [n, line] of lines.entries()) {
    const text = fold(line);
    const at = text.indexOf(q);
    if (at < 0) continue;
    const end = at + q.length;
    if (/[\p{L}\p{N}]/u.test(text[at - 1] ?? " ") || (/[\p{L}\p{N}]$/u.test(q) && /[\p{L}\p{N}]/u.test(text[end] ?? " "))) continue;
    const starts = sentenceStarts(line);
    const from = starts.filter((s) => s <= at).at(-1) ?? 0;
    const to = starts.find((s) => s >= end) ?? line.length;
    const quote = line.slice(from, to).trim();
    if (quote.endsWith("?")) return { ok: false, reason: "is a question" };
    if (quote.split(" ").length > MAX_WORDS) return { ok: false, reason: "too long" };
    const before = [lines[n - 2], lines[n - 1], line.slice(0, from)].filter(Boolean).join(" ").slice(-300);
    const after = [line.slice(to), lines[n + 1]].filter(Boolean).join(" ").slice(0, 200);
    return { ok: true, quote, around: `${before} [THE LINE] ${after}`.trim() };
  }
  return { ok: false, reason: "not on the page" };
}

const TOLD = new RegExp([
  "\\b(most|many|some|several) (accounts|people|sources|historians|experts|stories|reports)\\b[^.]{0,25}\\b(credit|say|believe|claim|think|agree|point|trace)",
  "\\b(often|widely|commonly|popularly|generally|usually|traditionally|frequently) (said|believed|credited|thought|considered|claimed|attributed|regarded|accepted)\\b",
  "\\b(is|are|was|were) (said|believed|credited|thought|rumou?red|reputed|claimed|alleged|considered) (to|with|as)\\b",
  "\\b(legend|folklore|rumou?r) (has it|says)|\\b(allegedly|reportedly|supposedly|some say|it['’]s said)\\b",
].join("|"), "i");
const PUT_RIGHT = /\b(myth|not|never|no|false|wrong|but|contrary|actually|however|misconception|debunked)\b|n['’]t\b/i;
/** The page itself says it isn't sure. No "but" gets round that. */
const UNSURE = /\b(cannot|can(no|['’])t|could(n['’]t| not)|never) be (proved|proven|verified|confirmed|settled)\b|\b(is|are|remains?) (disputed|uncertain|unclear|unproven|contested)\b/i;
/** "Most accounts credit Glasgow" tells you what people say, not what's so. Lines that go on to put it right are fine. */
export const hearsay = (quote: string) => UNSURE.test(quote) || (TOLD.test(quote) && !PUT_RIGHT.test(quote));

/** Sites where anybody can post anything. Fun to read, not proof. */
const NOT_PROOF = [
  "reddit.com", "quora.com", "facebook.com", "instagram.com", "tiktok.com", "x.com", "twitter.com",
  "youtube.com", "youtu.be", "pinterest.com", "threads.net", "threads.com", "linkedin.com", "answers.com",
  "yahoo.com", "medium.com", "stackexchange.com", "substack.com", "tumblr.com", "fandom.com",
  "blogspot.com", "wordpress.com", "wixsite.com", "weebly.com", "sites.google.com", "docs.google.com",
  "github.io", "gitlab.io", "pages.dev", "workers.dev", "netlify.app", "vercel.app", "notion.site",
  "convex.site", "chatgpt.site", "web.app", "herokuapp.com", "neocities.org", "archive.org", "scribd.com",
  "play.howstuffworks.com", // quizzes
  "resetera.com", "neogaf.com", "mumsnet.com",
];
const FORUM = /(^|\.)(forums?|boards?|community)\./;

export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** en.wikipedia.org and simple.wikipedia.org are one site, and so are two bbc.co.uk pages. */
export function ownerOf(url: string): string {
  const parts = domainOf(url).split(".");
  const two = /^(?:co|ac|gov|org|com|net|edu|nhs|sch)$/.test(parts.at(-2) ?? "") && (parts.at(-1) ?? "").length === 2;
  return parts.slice(two ? -3 : -2).join(".");
}

export function canBeProof(url: string): boolean {
  const host = domainOf(url);
  return host.includes(".") && !FORUM.test(host) && !NOT_PROOF.some((d) => host === d || host.endsWith("." + d));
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
