import { env } from "../_generated/server";
import type { Source } from "../../shared/settle.ts";
import { KNOWN } from "../../shared/proof.ts";
import { searchFor, searchPages, SKIP } from "./outside.ts";

export type Provider = "firecrawl" | "tavily";

/**
 * The everyday search: one credit brings back ten pages with their full text,
 * which leaves Firecrawl's credits for photographing the page that wins. To add
 * another search, write a function like this one and put it in SEARCHES.
 */
async function tavily(question: string, a: string, b: string, only: string[] | null = null, extra = ""): Promise<Source[]> {
  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.TAVILY_API_KEY}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(25_000),
    body: JSON.stringify({
      query: `${extra}${searchFor(question, a, b)}`.slice(0, 400),
      search_depth: "basic", // one credit, whatever comes back
      max_results: 10,
      include_raw_content: "markdown",
      safe_search: true,
      ...(only ? { include_domains: only } : { exclude_domains: SKIP }),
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

/** For a second go: only encyclopaedias, museums, big newspapers and the like. */
export const askTrusted = (question: string, a: string, b: string) => tavily(question, a, b, KNOWN);

/** For a matter of taste: has anybody asked people? */
export const askPeople = (question: string, a: string, b: string, pollsters: boolean) => tavily(question, a, b, pollsters ? POLLSTERS : null, "poll survey what percentage of people: ");
const POLLSTERS = ["yougov.com", "yougov.co.uk", "today.yougov.com", "ipsos.com", "pewresearch.org", "gallup.com"];

/** Uses the search we planned to. If it's down or out of credit, uses the other, as long as that has some to spare. */
export async function findPages(first: Provider, spare: (p: Provider) => Promise<boolean>, question: string, a: string, b: string): Promise<{ pages: Source[]; trouble: string | null }> {
  const second: Provider = first === "firecrawl" ? "tavily" : "firecrawl";
  try {
    return { pages: await SEARCHES[first].run(question, a, b), trouble: null };
  } catch (e) {
    if (!searchReady(second) || !(await spare(second))) throw e;
    return { pages: await SEARCHES[second].run(question, a, b), trouble: e instanceof Error ? e.message : "unknown" };
  }
}
