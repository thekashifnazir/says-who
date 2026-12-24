import { env } from "../_generated/server";
import type { AskModel, Source } from "./settle.ts";

/**
 * Talks to any AI service that speaks the common "chat completions" format.
 * Which one is a setting, not code: AI_BASE_URL, AI_API_KEY and AI_MODEL.
 */
export function modelFromSettings(): AskModel | null {
  const { AI_BASE_URL: base, AI_API_KEY: key, AI_MODEL: model } = env;
  if (!base || !key || !model) return null;
  return async (system, user) => {
    const response = await fetch(`${base.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        model,
        temperature: 0,
        // Models that think first spend this budget on thinking too, so leave room.
        max_tokens: 4000,
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
      }),
    });
    if (!response.ok) throw new Error(`The AI service answered ${response.status}`);
    const data = (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
    const text = data.choices?.[0]?.message?.content;
    if (typeof text !== "string") throw new Error("The AI service sent an empty answer");
    return text;
  };
}
const URL_SEARCH = "https://api.firecrawl.dev/v2/search";

/** Left out of the search so they don't use up places. They're refused as proof anyway. */
const SKIP = [
  "reddit.com", "quora.com", "facebook.com", "instagram.com", "tiktok.com", "x.com",
  "youtube.com", "pinterest.com", "medium.com", "yahoo.com", "linkedin.com", "fandom.com",
];

/** Firecrawl searches the web and hands back the full text of each page in one go. */
export async function searchPages(question: string): Promise<Source[]> {
  const apiKey = env.FIRECRAWL_API_KEY;
  if (!apiKey) throw new Error("No Firecrawl key");
  const response = await fetch(URL_SEARCH, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(30_000),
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
    return [{ url: r.url, title: typeof r.title === "string" ? r.title : r.url, text: r.markdown.slice(0, 200_000).toWellFormed() }];
  });
}
