import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { list } from "@convex-dev/workflow";
import { api, components } from "../convex/_generated/api";
import { ownerKey, start } from "./helpers";

// The real path, with stand-ins for Firecrawl, AssemblyAI and the AI model.
const line = "Strictly speaking, Big Ben is the name of the bell and not of the tower.";
let sent: { url: string; auth: string; body: Record<string, any> }[] = [];
let quote = line;
let trouble = 0; // how many Firecrawl calls fail first

beforeEach(() => {
  vi.useFakeTimers();
  sent = [];
  quote = line;
  trouble = 0;
  vi.stubEnv("FIRECRAWL_API_KEY", "fc-test");
  vi.stubEnv("ASSEMBLYAI_API_KEY", "aai-test");
  vi.stubEnv("AI_BASE_URL", "https://ai.test/v1/");
  vi.stubEnv("AI_API_KEY", "ai-test");
  vi.stubEnv("AI_MODEL", "some-model");
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    sent.push({ url, auth: new Headers(init.headers).get("authorization") ?? "", body });
    if (url.includes("firecrawl") && trouble-- > 0) return new Response("busy", { status: 503 });
    if (url.includes("firecrawl")) return Response.json({ success: true, data: { web: [
      { url: "https://parliament.test/big-ben", title: "Big Ben", markdown: `# Big Ben\n\n${line}\n\n${"More about clocks and bells. ".repeat(8)}` },
      { url: "https://broken.test/" },
    ] } });
    if (url.includes("assemblyai")) return Response.json({ token: "short-lived" });
    const system: string = body.messages[0].content;
    const reply = system.startsWith("You find") ? { checkable: true, finds: [{ source: 1, quote, supports: "a" }] }
      : system.startsWith("You are shown one quote") ? { proves: "second" }
      : { found: true, question: "Is Big Ben the bell or the tower?", a: "The bell", b: "The tower" };
    return Response.json({ choices: [{ message: { content: "```json\n" + JSON.stringify(reply) + "\n```" } }] });
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.useRealTimers(); });

async function argue() {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey, demo: false });
  const me = { code, ownerKey };
  const view = async () => (await t.query(api.rooms.view, { code }))!;
  expect(await t.action(api.voice.listenPass, me)).toBe("short-lived");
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
  expect(sent.some((s) => s.url === "https://ai.test/v1/chat/completions")).toBe(true);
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
  expect(sent.filter((s) => s.url.includes("firecrawl"))).toHaveLength(2);
  expect(sent.filter((s) => s.url.includes("ai.test"))).toHaveLength(3); // listen, pick, check
});

it("says so when the search really is down", async () => {
  trouble = 99;
  const room = await argue();
  expect(room.search?.step).toBe("failed");
  expect(room.reveal?.verdict).toBeNull();
});
