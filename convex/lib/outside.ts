import { env } from "../_generated/server";
import type { AskModel } from "../../shared/ai.ts";
import type { Page } from "../../shared/smalltalk.ts";

const HAIKU = "claude-haiku-5-5";

/**
 * Every AI call goes through here. Haiku unless AI_MODEL says otherwise.
 * `quick` is for talking on the doorstep: a short answer, hardly any thinking, and it gives up after 8 seconds.
 */
export function modelFromSettings({ quick = false }: { quick?: boolean } = {}): AskModel | null {
  const key = env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const model = env.AI_MODEL ?? HAIKU;
  // Haiku can answer with no thinking at all. The newer big models refuse that, so they get low effort and room to think.
  const noThinking = quick && model === HAIKU;
  return async (system, user) => {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
      signal: AbortSignal.timeout(quick ? 8_000 : 25_000),
      body: JSON.stringify({
        model,
        // Thinking spends from this budget too, so leave plenty of room when it's on.
        max_tokens: noThinking ? 500 : quick ? 2000 : 8000,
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

async function firecrawl(path: string, body: unknown): Promise<unknown> {
  const response = await fetch(`https://api.firecrawl.dev/v2/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.FIRECRAWL_API_KEY}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(30_000),
    // It gives up before we do, so we never pay for the same page twice.
    body: JSON.stringify({ ...(body as object), timeout: 25_000 }),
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
