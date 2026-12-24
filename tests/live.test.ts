import rateLimiter from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import schema from "../convex/schema";

// The real path, with stand-ins for Firecrawl, AssemblyAI and the AI model.
const modules = import.meta.glob("../convex/**/*.ts");
const ownerKey = "a".repeat(32);
const line = "Strictly speaking, Big Ben is the name of the bell and not of the tower.";
let sent: { url: string; auth: string; body: Record<string, any> }[] = [];
let quote = line;

beforeEach(() => {
  vi.useFakeTimers();
  sent = [];
  quote = line;
  vi.stubEnv("FIRECRAWL_API_KEY", "fc-test");
  vi.stubEnv("ASSEMBLYAI_API_KEY", "aai-test");
  vi.stubEnv("AI_BASE_URL", "https://ai.test/v1/");
  vi.stubEnv("AI_API_KEY", "ai-test");
  vi.stubEnv("AI_MODEL", "some-model");
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    sent.push({ url, auth: new Headers(init.headers).get("authorization") ?? "", body });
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
  const t = convexTest(schema, modules);
  rateLimiter.register(t);
  const code = await t.mutation(api.rooms.create, { ownerKey, demo: false });
  const me = { code, ownerKey };
  expect(await t.action(api.voice.listenPass, me)).toBe("short-lived");
  expect(await t.action(api.voice.wrapUp, { ...me, transcript: "Speaker A: It's the bell. Speaker B: No, it's the tower." })).toBe(true);
  const heard = (await t.query(api.rooms.view, { code }))!;
  expect(heard).toMatchObject({ phase: "check", a: "The bell", b: "The tower" });
  await t.mutation(api.rooms.openVote, { ...me, question: heard.question, a: heard.a, b: heard.b, aName: "Jo", bName: "Sam" });
  // Small steps, so the 90-second safety timer comes after the search, as it would for real.
  await t.finishAllScheduledFunctions(() => vi.advanceTimersByTime(100));
  await t.mutation(api.rooms.showProof, me);
  return (await t.query(api.rooms.view, { code }))!;
}

it("goes from voices to a proven line", async () => {
  const room = await argue();
  expect(room.verdict).toMatchObject({ outcome: "a", proofs: [{ quote: line, url: "https://parliament.test/big-ben" }] });
  expect(sent.find((s) => s.url.includes("firecrawl"))).toMatchObject({ url: "https://api.firecrawl.dev/v2/search", auth: "Bearer fc-test" });
  expect(sent.find((s) => s.url.includes("assemblyai"))?.auth).toBe("aai-test");
  expect(sent.some((s) => s.url === "https://ai.test/v1/chat/completions")).toBe(true);
});

it("a made-up line never reaches the screen", async () => {
  quote = "Big Ben has always been the official name of the bell since 1859.";
  const room = await argue();
  expect(room.verdict).toMatchObject({ outcome: "cant_settle", proofs: [], thrownOut: 1 });
});
