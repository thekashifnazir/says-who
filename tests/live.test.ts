import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { list } from "@convex-dev/workflow";
import { api, components, internal } from "../convex/_generated/api";
import { ownerKey, start } from "./helpers";

// The real path, with stand-ins for Firecrawl, AssemblyAI and the AI model.
const line = "Strictly speaking, Big Ben is the name of the bell and not of the tower.";
let sent: { url: string; auth: string; body: Record<string, any> }[] = [];
let quote = line;
const reports: { url: string; body: string }[] = [];
let onShow = true;
let wandered = false; // the page scrolled itself away again after the photo
let trouble = 0; // how many Firecrawl calls fail first

beforeEach(() => {
  vi.useFakeTimers();
  sent = [];
  quote = line;
  trouble = 0;
  onShow = true;
  reports.length = 0;
  vi.stubEnv("FIRECRAWL_API_KEY", "fc-test");
  vi.stubEnv("ASSEMBLYAI_API_KEY", "aai-test");
  vi.stubEnv("ANTHROPIC_API_KEY", "claude-test");
  vi.stubEnv("SENTRY_DSN", "https://pub@sentry.test/42");
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    if (url.startsWith("https://sentry.test")) { reports.push({ url, body: String(init.body) }); return new Response("{}"); }
    if (url === "https://shots.test/1.png") return new Response(new Uint8Array(20), { headers: { "content-type": "image/png" } });
    const body = JSON.parse(String(init.body ?? "{}"));
    sent.push({ url, auth: new Headers(init.headers).get("authorization") ?? "", body });
    if (url.includes("tavily") && noTavily) return new Response("", { status: 432 });
    if (url.includes("tavily")) return Response.json({ results: [
      { url: "https://parliament.test/big-ben", title: "Big Ben", raw_content: `# Big Ben\n\n${line}\n\n${"More about clocks and bells. ".repeat(8)}` },
      { url: "https://nothing.test/", raw_content: null },
    ] });
    if (url.includes("firecrawl") && trouble-- > 0) return new Response("busy", { status: 503 });
    if (url.endsWith("/scrape")) return Response.json({ data: { actions: { screenshots: ["https://shots.test/1.png"], javascriptReturns: [{ value: true }, { value: onShow }, { value: onShow && !wandered }] } } });
    if (url.includes("firecrawl")) return Response.json({ success: true, data: { web: [
      { url: "https://parliament.test/big-ben", title: "Big Ben", markdown: `# Big Ben\n\n${line}\n\n${"More about clocks and bells. ".repeat(8)}` },
      { url: "https://broken.test/" },
    ] } });
    if (url.includes("elevenlabs")) return Response.json({ token: "once" });
    if (url.includes("assemblyai") && noCredit) return new Response("", { status: 402 });
    if (url.includes("assemblyai")) return Response.json({ token: "short-lived" });
    const system: string = body.system;
    const reply = system.startsWith("You find") ? { checkable: true, finds: [{ source: 1, quote, supports: "a" }] }
      : system.startsWith("You are shown one quote") ? { proves: "second" }
      : { found: true, question: "Is Big Ben the bell or the tower?", a: "The bell", b: "The tower" };
    return Response.json({ stop_reason: "end_turn", content: [{ type: "thinking", thinking: "" }, { type: "text", text: "```json\n" + JSON.stringify(reply) + "\n```" }] });
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.useRealTimers(); });

let noCredit = false;
let noTavily = false;
it("hands the microphone to ElevenLabs when AssemblyAI is out of credit, or didn't work", async () => {
  vi.stubEnv("ELEVENLABS_API_KEY", "el-test");
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey, demo: false });
  const backup = { via: "elevenlabs", token: "once" };
  expect(await t.action(api.voice.listenPass, { code, ownerKey, backup: true })).toEqual(backup);
  expect(sent.some((s) => s.url.includes("assemblyai"))).toBe(false);
  noCredit = true;
  try { expect(await t.action(api.voice.listenPass, { code, ownerKey })).toEqual(backup); } finally { noCredit = false; }
  await t.finishAllScheduledFunctions(() => vi.advanceTimersByTime(100));
  expect(reports.map((r) => r.body).join()).toContain("mic-pass-failed");
});

async function argue() {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey, demo: false });
  const me = { code, ownerKey };
  const view = async () => (await t.query(api.rooms.view, { code }))!;
  expect(await t.action(api.voice.listenPass, me)).toEqual({ via: "assemblyai", token: "short-lived" });
  expect(await t.action(api.voice.wrapUp, { ...me, transcript: "Speaker A: It's the bell. Speaker B: No, it's the tower." })).toBe(true);
  const heard = await view();
  expect(heard).toMatchObject({ phase: "check", a: "The bell", b: "The tower" });
  await t.mutation(api.argue.openVote, { ...me, question: heard.question, a: heard.a, b: heard.b, aName: "Jo", bName: "Sam" });
  await t.finishAllScheduledFunctions(() => vi.advanceTimersByTime(100), 3000);
  const search = (await view()).search;
  await t.mutation(api.votes.reveal, me);
  await t.finishAllScheduledFunctions(() => vi.advanceTimersByTime(500));
  const pagesLeft = (await t.run((ctx) => ctx.db.query("pages").collect())).length;
  const notesLeft = (await t.run((ctx) => list(ctx, components.workflow))).page.length;
  return { ...(await view()), search, pagesLeft, notesLeft };
}

it("goes from voices to a proven line, then deletes the pages", async () => {
  const room = await argue();
  expect(room.reveal?.verdict).toMatchObject({ outcome: "a", proofs: [{ quote: line, url: "https://parliament.test/big-ben" }] });
  expect(room.search).toEqual({ step: "done", sites: ["parliament.test"], lines: 1, thrownOut: 0 });
  expect(room).toMatchObject({ pagesLeft: 0, notesLeft: 0 });
  expect(sent.find((s) => s.url.includes("firecrawl"))).toMatchObject({ url: "https://api.firecrawl.dev/v2/search", auth: "Bearer fc-test" });
  const pass = sent.find((s) => s.url.includes("assemblyai"))!;
  expect(pass.auth).toBe("aai-test");
  expect(pass.body.access).toMatchObject({ llm_gateway: { enabled: false }, tts: { enabled: false } });
  const asked = sent.find((s) => s.url === "https://api.anthropic.com/v1/messages")!;
  expect(asked.body.model).toBe("claude-haiku-5-5");
  expect(asked.body).not.toHaveProperty("temperature"); // current Claude models refuse it
  expect(room.reveal?.picture).toBeTruthy();
});

it("a made-up line never reaches the screen", async () => {
  quote = "Big Ben has always been the official name of the bell since 1859.";
  const room = await argue();
  expect(room.reveal?.verdict).toMatchObject({ outcome: "cant_settle", proofs: [], thrownOut: 1 });
});

it("a site that never answers doesn't trap the room, and the search is stopped", async () => {
  const real = globalThis.fetch;
  vi.stubGlobal("fetch", (url: string, init: RequestInit) => (url.includes("firecrawl") ? new Promise(() => {}) : real(url, init)));
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey, demo: false });
  await t.mutation(api.argue.openVote, { code, ownerKey, question: "Bell or tower?", a: "Bell", b: "Tower", aName: "", bName: "" });
  vi.advanceTimersByTime(500);
  await vi.waitFor(async () => {
    vi.advanceTimersByTime(5000);
    expect((await t.query(api.rooms.view, { code }))?.search?.step).toBe("failed");
  }, { timeout: 4000, interval: 10 });
});

it("one hiccup repeats that step only", async () => {
  trouble = 1;
  const room = await argue();
  expect(room.reveal?.verdict?.outcome).toBe("a");
  expect(sent.filter((s) => s.url.endsWith("/search"))).toHaveLength(2);
  expect(sent.filter((s) => s.url.includes("anthropic"))).toHaveLength(5); // listen, pick one line, pick two, check
});

it("says so when the search really is down", async () => {
  trouble = 99;
  const room = await argue();
  expect(room.search?.step).toBe("failed");
  expect(room.reveal?.verdict).toBeNull();
  // Sentry hears about it, with a fixed code and nothing anybody said.
  expect(reports).toHaveLength(1);
  expect(reports[0].url).toBe("https://sentry.test/api/42/envelope/?sentry_version=7&sentry_key=pub");
  expect(reports[0].body).toContain('"message":"search-failed"');
  expect(reports[0].body.toLowerCase()).not.toContain("big ben");
});

it("does without the picture if the line isn't on show", async () => {
  onShow = false;
  const room = await argue();
  expect(room.reveal?.verdict?.outcome).toBe("a");
  expect(room.reveal?.picture).toBeNull();
  expect(room.reveal?.live).toBe("hidden"); // and it says so
});

it("throws the photo away if the page had scrolled off by the time it was taken", async () => {
  wandered = true;
  try { expect((await argue()).reveal).toMatchObject({ picture: null, live: "hidden" }); } finally { wandered = false; }
});

it("puts the page in the picture first, and drops one that wouldn't match the line on screen", async () => {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey, demo: false });
  const { roundId } = (await t.query(api.rooms.view, { code }))!;
  const proof = (url: string) => ({ url, title: "T", quote: `Line from ${url}`, supports: "a" as const });
  const [one, two] = [proof("https://one.test/"), proof("https://two.test/")];
  const set = (phase: "vote" | "proof" | "will") => t.run((ctx) => ctx.db.patch("rounds", roundId, { phase, picture: undefined, verdict: { outcome: "a", reason: "", thrownOut: 0, proofs: [one, two] } }));
  const keep = async () => t.mutation(internal.progress.keepPicture, { roundId, url: two.url, picture: await t.run((ctx) => ctx.storage.store(new Blob(["x"]))) });
  const round = () => t.run((ctx) => ctx.db.get("rounds", roundId));
  await set("vote"); await keep();
  expect((await round())?.verdict?.proofs.map((p) => p.url)).toEqual([two.url, one.url]);
  expect((await round())?.picture).toBeDefined();
  await set("will"); await keep(); // the room is still being talked round
  expect((await round())?.picture).toBeDefined();
  await set("proof"); await keep(); // line one is already up
  expect((await round())?.picture).toBeUndefined();
});

it("searches with Tavily and keeps Firecrawl for the picture", async () => {
  vi.stubEnv("TAVILY_API_KEY", "tvly-test");
  const room = await argue();
  expect(room.reveal?.verdict).toMatchObject({ outcome: "a", proofs: [{ quote: line }] });
  expect(room.reveal?.picture).toBeTruthy();
  const asked = sent.find((s) => s.url.includes("tavily"))!;
  expect(asked.auth).toBe("Bearer tvly-test");
  expect(asked.body).toMatchObject({ search_depth: "basic", include_raw_content: "markdown" });
  expect(sent.filter((s) => s.url.includes("firecrawl")).map((s) => s.url)).toEqual(["https://api.firecrawl.dev/v2/scrape"]);
});

it("carries on with Firecrawl when Tavily is down, and tells us", async () => {
  vi.stubEnv("TAVILY_API_KEY", "tvly-test");
  noTavily = true;
  try { expect((await argue()).reveal?.verdict).toMatchObject({ outcome: "a" }); } finally { noTavily = false; }
  expect(sent.some((s) => s.url.endsWith("/v2/search") && s.url.includes("firecrawl"))).toBe(true);
  expect(reports.map((r) => r.body).join()).toContain("search-fell-back");
});

it("a practice copy spends nothing at Firecrawl", async () => {
  vi.stubEnv("TAVILY_API_KEY", "tvly-test");
  vi.stubEnv("SPARE_FIRECRAWL", "1");
  expect((await argue()).reveal?.verdict).toMatchObject({ outcome: "a" });
  expect(sent.some((s) => s.url.includes("firecrawl"))).toBe(false);
});
