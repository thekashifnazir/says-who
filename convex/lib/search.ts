import type { Source } from "./settle.ts";

const URL_SEARCH = "https://api.firecrawl.dev/v2/search";

/** Left out of the search so they don't use up places. They're refused as proof anyway. */
const SKIP = [
  "reddit.com", "quora.com", "facebook.com", "instagram.com", "tiktok.com",
  "x.com", "youtube.com", "pinterest.com", "medium.com", "yahoo.com",
];

/** Firecrawl searches the web and hands back the full text of each page in one go. */
export async function searchPages(question: string, apiKey: string): Promise<Source[]> {
  const response = await fetch(URL_SEARCH, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(45_000),
    body: JSON.stringify({
      query: question,
      limit: 5,
      excludeDomains: SKIP,
      scrapeOptions: { formats: ["markdown"], onlyMainContent: true },
    }),
  });
  if (!response.ok) throw new Error(`Firecrawl answered ${response.status}`);
  const body = (await response.json()) as { data?: { web?: unknown } };
  const results = Array.isArray(body.data?.web) ? body.data.web : [];
  return results.flatMap((item) => {
    const r = item as { url?: unknown; title?: unknown; markdown?: unknown };
    if (typeof r.url !== "string" || typeof r.markdown !== "string") return [];
    return [{ url: r.url, title: typeof r.title === "string" ? r.title : r.url, text: r.markdown.slice(0, 400_000) }];
  });
}
