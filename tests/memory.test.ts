import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { spaceFor } from "../convex/memory";
import { answer } from "../shared/brain";
import { jo, sam, start } from "./helpers";

vi.mock("../shared/brain", async (real) => ({ ...(await real<typeof import("../shared/brain")>()), answer: vi.fn() }));
const brain = vi.mocked(answer);
const WEEK = 7 * 24 * 3600 * 1000;

/** A stand-in for Supermemory, from the shapes in their v5 docs. */
let calls: { path: string; method: string; body: Record<string, unknown> | null; auth: string }[], sentry: string[];
let profile: string[], fits: string[], broken: number, stuck: string[];
type T = ReturnType<typeof start>;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("SUPERMEMORY_API_KEY", "secret-key");
  vi.stubEnv("SENTRY_DSN", "https://abc@sentry.test/1");
  calls = []; sentry = []; profile = []; fits = []; broken = 0; stuck = [];
  brain.mockReset();
  brain.mockResolvedValue({ text: "Lovely.", mood: "chatty", suspicion: 0, slipped: false, trick: "" });
  vi.stubGlobal("fetch", async (url: string, init: { method: string; body?: string; headers: Record<string, string>; signal: AbortSignal }) => {
    if (url.includes("sentry.test")) { sentry.push(init.body!); return new Response(""); }
    const path = url.replace("https://api.supermemory.ai/ns/", ""), body = init.body ? (JSON.parse(init.body) as Record<string, unknown>) : null;
    calls.push({ path, method: init.method, body, auth: init.headers.Authorization! });
    if (broken === -1) return await new Promise((_, no) => init.signal.addEventListener("abort", () => no(init.signal.reason)));
    if (broken) return Response.json({ error: "no" }, { status: broken });
    if (init.method === "DELETE") return Response.json(body ? { count: 1, errors: stuck.map((id) => ({ id, error: "Busy" })) } : { status: "deleted" });
    if (path.endsWith("/profile")) return Response.json({ profile: { static: [], dynamic: profile.map((memory, i) => ({ id: `m${i}`, memory })), buckets: {} } });
    if (path.endsWith("/search")) return Response.json({ results: fits.map((memory, i) => ({ id: `s${i}`, memory, similarity: 0.8 })), total: fits.length });
    return Response.json({ id: "x", status: "queued" });
  });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.useRealTimers(); });

const soon = async (t: T) => { for (let i = 0; i < 3; i++) { await vi.advanceTimersByTimeAsync(1); await t.finishInProgressScheduledFunctions(); } };
const door = (t: T, code: string) => t.run(async (ctx) => (await ctx.db.query("doors").withIndex("by_code", (q) => q.eq("code", code)).unique())!);
const rename = async (t: T, code: string, name: string) => { const { _id } = await door(t, code); await t.run((ctx) => ctx.db.patch("doors", _id, { name })); };
const visits = (t: T) => t.run(async (ctx) => (await ctx.db.query("visits").collect()).length);
async function open(t: T, key = sam, person: "neighbour" | "boss" = "neighbour") {
  const { code } = await t.mutation(api.games.start, { key, person });
  await soon(t);
  return { code, say: (words: string) => t.action(api.games.say, { code, key, words }), called: async (name: string) => { await t.mutation(api.games.introduce, { code, key, words: `This is ${name}` }); await soon(t); } };
}
const visit = async (t: T, key = sam, name = "Barbara") => { const g = await open(t, key); await g.say("How's the shed, you absolute banana?"); await g.called(name); return g; };

it("keeps one short memory of a visit, in our words, somewhere that can't be traced back", async () => {
  const t = start(), g = await open(t), { _id } = await door(t, g.code);
  await t.run((ctx) => ctx.db.patch("doors", _id, { lines: [] })); // some first lines mention things of their own
  brain.mockResolvedValueOnce({ text: "It's on the parcel. The marrow's had it.", mood: "proud", suspicion: 0, slipped: true, trick: "label" });
  await g.say("I live at 12 Acacia Avenue. How's the shed?");
  const { name } = await door(t, g.code);
  await g.called("Barbara");
  expect(calls).toHaveLength(1);
  const [{ path, method, body, auth }] = calls as [typeof calls[0]];
  expect([method, path, auth]).toEqual(["POST", `${await spaceFor(sam, "neighbour")}/document`, "Bearer secret-key"]);
  expect(path).toMatch(/^[0-9a-f]{40}_neighbour\/document$/);
  expect(body).toMatchObject({ id: g.code, taskType: "memory", dreaming: "instant" });
  expect(body!.content).toBe("The visitor introduced the neighbour as Barbara. The visitor got somewhere by asking about a parcel label. The visitor asked about the neighbour's shed. The visitor heard about the neighbour's marrow.");
  expect(JSON.stringify(calls)).not.toMatch(new RegExp(`${sam}|acacia|${name}`, "i"));
});

it("never keeps a name that isn't an ordinary one, or a visit where nobody spoke", async () => {
  const t = start();
  await visit(t, sam, "Bumface");
  expect(calls[0]!.body!.content).toContain("got the name wrong");
  expect(JSON.stringify(calls)).not.toMatch(/bumface|banana/i);
  await (await open(t, jo)).called("Barbara");
  expect(await visits(t)).toBe(1);
});

it("remembers you next time: what fits what you said comes first", async () => {
  const t = start();
  await visit(t);
  profile = ["[2026-12-24] The visitor got somewhere by asking about a parcel label", "The visitor likes gnomes"];
  fits = ["The visitor asked about the neighbour's shed"];
  calls = [];
  const g = await open(t);
  expect(calls.map((c) => c.path.split("/")[1])).toEqual(["profile"]);
  await rename(t, g.code, "Derek");
  await g.say("How's the decking coming on?");
  expect(calls.at(-1)).toMatchObject({ method: "POST", path: `${await spaceFor(sam, "neighbour")}/search`, body: { query: "How's the decking coming on?", searchMode: "memories", limit: 3 } });
  expect(brain.mock.lastCall![0]).toMatchObject({ memories: ["They asked about your shed", "They introduced you as Barbara last time", "They got somewhere by asking about a parcel label"] });
  for (const key of [sam, jo]) expect(JSON.stringify(await t.query(api.games.view, { code: g.code, key }))).not.toMatch(/gnomes|parcel label/);
});

it("opens with an old grudge now and then, even with no key", async () => {
  vi.stubEnv("SUPERMEMORY_API_KEY", "");
  const t = start(), firsts: string[] = [];
  for (let i = 0; i < 40; i++) {
    await visit(t);
    const { code } = await open(t);
    firsts.push((await door(t, code)).lines[0]!.text);
  }
  const held = firsts.filter((f) => f.includes("Barbara")).length;
  expect(held).toBeGreaterThan(2);
  expect(held).toBeLessThan(30);
  expect(calls).toEqual([]);
});

it("leaves out a memory with today's name in it", async () => {
  const t = start();
  await visit(t, sam, "Bumface");
  profile = ["The visitor called the neighbour Keith", "The visitor asked about the shed"];
  const g = await open(t);
  await rename(t, g.code, "Keith");
  await g.say("Hello");
  expect(brain.mock.lastCall![0]).toMatchObject({ memories: ["They asked about the shed"] });
});

it("asks nothing about a stranger, and each person only knows their own visits", async () => {
  const t = start();
  await visit(t);
  calls = [];
  await (await open(t, jo)).say("Hello");
  await (await open(t, sam, "boss")).say("Hello");
  expect(calls).toEqual([]);
  expect(await spaceFor(sam, "boss")).not.toBe(await spaceFor(sam, "neighbour"));
  expect((await spaceFor(sam, "boss")).split("_")[0]).not.toBe((await spaceFor(jo, "boss")).split("_")[0]);
});

it("plays on with no key, a broken service or a slow one, and says so once a day", async () => {
  const t = start();
  await visit(t);
  for (const how of [500, -1]) {
    broken = how;
    const g = await open(t), began = performance.now();
    await g.say("Hello");
    expect(performance.now() - began).toBeLessThan(900);
    expect(brain.mock.lastCall![0]).toMatchObject({ memories: ["They introduced you as Barbara last time"] });
    await g.called("Barbara");
    expect((await t.query(api.games.view, { code: g.code, key: sam }))!.phase).toBe("over");
  }
  expect(sentry.filter((s) => s.includes("memory-failed"))).toHaveLength(1);
  expect(sentry.join()).not.toMatch(/secret-key|Hello/);
  vi.stubEnv("SUPERMEMORY_API_KEY", "");
  calls = [];
  await visit(t);
  expect(calls).toEqual([]);
}, 15_000);

it("deletes each visit after a week, then the whole space, and tries again if it couldn't", async () => {
  const t = start(), first = await visit(t);
  vi.setSystemTime(Date.now() + WEEK / 2);
  const second = await visit(t), space = await spaceFor(sam, "neighbour");
  calls = [];
  await t.action(internal.memory.forget, {});
  expect(calls).toEqual([]);
  vi.setSystemTime(Date.now() + WEEK / 2 + 1000);
  stuck = [first.code];
  await t.action(internal.memory.forget, {});
  expect(await visits(t)).toBe(2);
  stuck = []; calls = [];
  await t.mutation(internal.games.tidy, {}); // the hourly clean-up sets it going
  await soon(t);
  expect(calls).toMatchObject([{ method: "DELETE", path: `${space}/document`, body: { ids: [first.code] } }]);
  vi.setSystemTime(Date.now() + WEEK / 2);
  calls = [];
  await t.action(internal.memory.forget, {});
  expect(calls).toMatchObject([{ method: "DELETE", path: `${space}/document`, body: { ids: [second.code] } }, { method: "DELETE", path: space, body: null }]);
  expect(await visits(t)).toBe(0);
});

it("one player can't use up the day, and the day can't use up the month", async () => {
  const t = start();
  for (let i = 0; i < 12; i++) await visit(t);
  expect(await visits(t)).toBe(10);
  for (let n = 0; n < 7; n++) for (let i = 0; i < 9; i++) await visit(t, String(n).padStart(32, "p"));
  expect(await visits(t)).toBe(60);
});
