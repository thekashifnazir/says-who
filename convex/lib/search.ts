import { env } from "../_generated/server";
import type { Source } from "../../shared/settle.ts";
import { searchFor, searchPages, SKIP } from "./outside.ts";

export type Provider = "firecrawl" | "tavily";

/**
 * The backup search. The proof check only needs pages with their full text, so
 * anything that returns those can stand in. To add another, write a function
 * like this one and put it in SEARCHES.
 */
async function tavily(question: string, a: string, b: string): Promise<Source[]> {
  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.TAVILY_API_KEY}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(25_000),
    body: JSON.stringify({
      query: searchFor(question, a, b).slice(0, 400),
      search_depth: "basic", // one credit, whatever comes back
      max_results: 6,
      include_raw_content: "markdown",
      safe_search: true,
      exclude_domains: SKIP,
    }),
  });
  if (!response.ok) throw new Error(`Tavily answered ${response.status}`);
  const data = (await response.json()) as { results?: { url?: unknown; title?: unknown; raw_content?: unknown }[] };
  return (data.results ?? []).flatMap((r) =>
    typeof r.url === "string" && typeof r.raw_content === "string"
      ? [{ url: r.url, title: typeof r.title === "string" ? r.title : r.url, text: r.raw_content.slice(0, 200_000).toWellFormed() }]
      : []);
}

const SEARCHES: Record<Provider, { ready: () => boolean; run: typeof tavily }> = {
  firecrawl: { ready: () => Boolean(env.FIRECRAWL_API_KEY) && !env.SPARE_FIRECRAWL, run: searchPages },
  tavily: { ready: () => Boolean(env.TAVILY_API_KEY), run: tavily },
};
export const searchReady = (p: Provider) => SEARCHES[p].ready();

/** Tries the one we planned to use. If it's down or out of credit, tries the other. */
export async function findPages(first: Provider, question: string, a: string, b: string): Promise<{ pages: Source[]; used: Provider; trouble: string | null }> {
  const second: Provider = first === "firecrawl" ? "tavily" : "firecrawl";
  try {
    return { pages: await SEARCHES[first].run(question, a, b), used: first, trouble: null };
  } catch (e) {
    // Only ever fall forwards to the backup. Falling back to Firecrawl would spend credits we've already said are gone.
    if (first !== "firecrawl" || !searchReady(second)) throw e;
    return { pages: await SEARCHES[second].run(question, a, b), used: second, trouble: e instanceof Error ? e.message : "unknown" };
  }
}
