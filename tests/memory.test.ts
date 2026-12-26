import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { spaceFor } from "../convex/memory";
import { says } from "../shared/brain";
import type { PersonId } from "../shared/game";
import { score } from "../eval/remember";
import remembered from "../eval/results/remember.json";
import { jo, sam, start } from "./helpers";

// Whole games with the real brain. There's no AI key, so it says its own lines.
const WEEK = 7 * 24 * 3600 * 1000;
type T = ReturnType<typeof start>;
type Doc = { id: string; content: string; metadata: { fact: string; from: string } };

/** A stand-in for Supermemory, from the shapes in their v5 docs. It knows a few words that mean much the same. */
const MEANS = [/parcel|label|locker|written|sticker/i, /barbara|wrong name|mistook|mixed up/i, /shed|decking|garden/i, /lovely|news|story/i];
let calls: { path: string; method: string; body: Record<string, unknown> | null; auth: string }[], docs: Map<string, Doc[]>, sentry: string[], broken: number, stuck: boolean, refuses: string;
const searches = () => calls.filter((c) => c.path.endsWith("/search"));
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("SUPERMEMORY_API_KEY", "secret-key");
  vi.stubEnv("SENTRY_DSN", "https://abc@sentry.test/1");
  vi.spyOn(Math, "random").mockImplementation(() => dice());
  calls = []; docs = new Map(); sentry = []; broken = 0; stuck = false; refuses = "";
  vi.stubGlobal("fetch", async (url: string, init: { method: string; body?: string; headers: Record<string, string>; signal: AbortSignal }) => {
    if (url.includes("sentry.test")) { sentry.push(init.body!); return new Response(""); }
    const path = url.replace("https://api.supermemory.ai/ns/", ""), space = path.split("/")[0]!, body = init.body ? JSON.parse(init.body) : null;
    calls.push({ path, method: init.method, body, auth: init.headers.Authorization! });
    if (broken === -1) return await new Promise((_, no) => init.signal.addEventListener("abort", () => no(init.signal.reason)));
    if (broken || space === refuses) return Response.json({ error: "no" }, { status: broken || 500 });
    const mine = docs.get(space) ?? [];
    if (path.endsWith("/batch")) { docs.set(space, [...mine, ...body.documents]); return Response.json({ results: [] }); }
    if (init.method === "DELETE") {
      docs.set(space, body && !stuck ? mine.filter((d) => !body.ids.includes(d.id)) : body ? mine : []);
      return Response.json(body ? { count: 1, errors: stuck ? [{ id: "x", error: "Busy" }] : [] } : { status: "deleted" });
    }
    const found = mine.filter((d) => d.metadata.from !== body.filter.value && MEANS.some((m) => m.test(d.content) && m.test(body.query)));
    return Response.json({ results: found.map((d) => ({ id: `chunk_${d.id}`, chunk: d.content, metadata: d.metadata, similarity: 0.8 })), total: found.length });
  });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

/** Seeded, so a game's the same each time. `first` decides whether gossip's the first thing they say. */
let first = false, seed = 1;
const dice = () => { seed = (seed * 48271) % 2147483647; const n = seed / 2147483647; return first ? n * 0.35 : 0.35 + n * 0.65; };

const soon = async (t: T) => { for (let i = 0; i < 3; i++) { await vi.advanceTimersByTimeAsync(1); await t.finishInProgressScheduledFunctions(); } };
const rows = (t: T) => t.run((ctx) => ctx.db.query("gossip").collect());
async function open(t: T, person: PersonId = "neighbour", key = sam) {
  const { code } = await t.mutation(api.games.start, { key, person });
  await soon(t);
  const door = () => t.run(async (ctx) => (await ctx.db.query("doors").withIndex("by_code", (q) => q.eq("code", code)).unique())!);
  const last = async () => (await door()).lines.at(-1)!.text;
  return {
    code, door, last,
    named: async (name: string) => { const { _id } = await door(); await t.run((ctx) => ctx.db.patch("doors", _id, { name })); },
    say: async (words: string) => { await t.action(api.games.say, { code, key, words }); return await last(); },
    called: async (name: string) => { await t.mutation(api.games.introduce, { code, key, words: `This is ${name}` }); await soon(t); },
  };
}
/** Round one: asks the neighbour about his parcel and his shed, then calls him Barbara. */
async function roundOne(t: T, name = "Barbara") {
  const g = await open(t);
  await g.say("I live at 12 Acacia Avenue. What does it say on your parcel?");
  await g.say("How's the shed, you absolute banana?");
  await g.called(name);
  return g;
}

it("writes down two or three facts in our words, in a space that can't be traced back", async () => {
  const t = start(), g = await roundOne(t), { name } = await g.door();
  expect((await rows(t)).map((r) => [r.fact.kind, r.fact.what])).toEqual([["about", "shed"], ["trick", "label"], ["called", "Barbara"]]); // the best one's last, so it's told first
  expect(calls).toHaveLength(1);
  expect(calls[0]).toMatchObject({ method: "POST", path: `${await spaceFor(sam)}/document/batch`, auth: "Bearer secret-key", body: { taskType: "superrag" } });
  expect(calls[0]!.path).toMatch(/^player_[0-9a-f]{40}\//);
  expect([...docs.values()].flat().map((d) => d.content)).toEqual([
    "They asked the neighbour about the shed.", "They asked the neighbour what was written on a parcel label.", "They introduced the neighbour by the wrong name, Barbara.",
  ]);
  expect(JSON.stringify([calls, await rows(t)])).not.toMatch(new RegExp(`acacia|banana|\\b${name}\\b`, "i"));
  expect(JSON.stringify(calls)).not.toContain(sam);
  expect(await spaceFor(sam)).not.toBe(await spaceFor(jo));
});

it("two rounds: the gym regular's heard, and what he brings up is what fits, though no words match", async () => {
  const t = start();
  await roundOne(t);
  const g = await open(t, "gym"), opening = await g.last(), said = await g.say("What does the sticker on your locker say?");
  expect(opening).toMatch(/your neighbour says you introduced him as Barbara/i); // he was rung up about that. The rest is Supermemory's pick
  expect(searches()[0]!.body).toMatchObject({ query: "What does the sticker on your locker say?", searchMode: "chunks", filter: { field: "from", operator: "neq", value: "gym" } });
  expect(said).toMatch(/your neighbour says you're very interested in parcels/i);
  expect(await g.door()).toMatchObject({ suspicion: 0, heard: 1 });
  expect((await g.door()).clues).toHaveLength(1); // he's heard, and he answers all the same
  await g.say("Cold out, isn't it?");
  expect(await g.say("How's your garden?")).toMatch(/your neighbour says you asked after his shed/i);
  for (const words of ["Have you ever mixed up two people?", "Lovely day.", "Busy?"]) expect(await g.say(words)).not.toMatch(/your neighbour/i); // two's plenty
  expect((await rows(t)).filter((r) => r.told)).toHaveLength(3);
});

it("still gossips with Supermemory down, slow or not there, ten seconds later", async () => {
  for (const how of ["down", "slow", "no key"]) {
    const t = start();
    broken = how === "down" ? 500 : how === "slow" ? -1 : 0;
    if (how === "no key") vi.stubEnv("SUPERMEMORY_API_KEY", "");
    calls = []; sentry = [];
    await roundOne(t);
    await vi.advanceTimersByTimeAsync(10_000);
    const g = await open(t, "boss"), began = performance.now();
    const heard = [await g.say("Good evening."), await g.say("Lovely weather.")];
    expect(performance.now() - began, how).toBeLessThan(1500);
    expect(heard.join(" "), how).toMatch(/your neighbour says you/i);
    expect(await (await open(t, "gym")).say("What does it say on your parcel?"), how).toMatch(/parcels/); // plain code can manage that one
    if (how === "no key") expect(calls).toEqual([]);
    else { await soon(t); expect(sentry.filter((s) => s.includes("memory-failed")).length, how).toBe(1); }
    expect(sentry.join()).not.toMatch(/secret-key|weather/i);
  }
}, 20_000);

it("comes up in every second and third round, and never the same thing twice", async () => {
  const people: PersonId[] = ["neighbour", "gym", "boss"], chat = ["Hello, how are you?", "What does it say on your mug?", "Busy week?", "Did you go away?"];
  for (first of [false, true]) {
    for (let game = 0; game < 6; game++) {
      const t = start(), told: string[] = [];
      for (const [round, person] of people.entries()) {
        const g = await open(t, person);
        for (const words of chat) await g.say(words);
        const [opening, ...rest] = (await g.door()).lines.filter((l) => l.who === "them");
        if (round) expect(opening!.text).toMatch(/says you/); // they were rung up about it
        const lines = rest.flatMap((l) => /(?:neighbour|gym|boss) says (you[^.]*)/i.exec(l.text)?.[1] ?? []);
        expect(lines.length, JSON.stringify((await g.door()).lines)).toBe((await g.door()).heard ?? 0);
        if (!round) expect(lines).toEqual([]);
        expect(lines.length).toBeLessThanOrEqual(2);
        told.push(...lines.map((l) => `${person} ${l}`));
        await g.called(["Barbara", "Kevin", "Susan"][round]!);
      }
      expect(new Set(told.map((l) => l.replace(/^\w+ /, ""))).size).toBe(told.length);
    }
  }
  first = false;
});

it("never gives the name away", async () => {
  for (first of [false, true]) {
    const t = start(), one = await open(t);
    await one.named("Keith");
    await one.say("How's the shed?");
    await one.called("Danny"); // the wrong name here is the right one next door
    const g = await open(t, "gym");
    if (first) expect((await rows(t)).find((r) => r.fact.what === "Danny")!.told).toBe((await g.last()).includes("Danny"));
    await g.named("Danny");
    const from = (await g.door()).lines.length;
    for (const words of ["Do people get your name mixed up?", "Lovely evening.", "How are you?", "Been busy?"]) await g.say(words);
    const them = (await g.door()).lines.slice(from).filter((l) => l.who === "them");
    expect(them).toHaveLength(4);
    for (const l of them) expect(says("Danny", l.text), l.text).toBe(false);
    for (const key of [sam, jo, ""]) expect(JSON.stringify((await t.query(api.games.view, { code: g.code, key }))!.lines.slice(from))).not.toMatch(/danny|keith/i);
    expect(JSON.stringify([...docs.values()])).not.toMatch(/keith/i);
  }
  first = false;
});

it("a warning gets a remark, not a refusal, and a good word lets one eyebrow off", async () => {
  const t = start();
  const fact = (from: PersonId, kind: "trick" | "right", what: string) => t.run(async (ctx) => { await ctx.db.insert("gossip", { key: sam, fact: { from, kind, what }, sent: false, told: false }); });
  await fact("neighbour", "trick", "mug");
  const g = await open(t, "gym");
  await g.say("Hello there."); await g.say("Been far?"); // comes up in passing
  expect(await g.door()).toMatchObject({ wary: ["mug"], heard: 1 });
  expect(await g.say("What does it say on your mug?")).toMatch(/second/i);
  expect(await g.door()).toMatchObject({ wary: [], suspicion: 0 });
  expect((await g.door()).clues).toHaveLength(1);
  await fact("neighbour", "right", "");
  const b = await open(t, "boss");
  await b.say("Hello there.");
  expect(await b.say("Been far?")).toMatch(/you got his name right in the end/);
  expect(await b.door()).toMatchObject({ slack: true });
  await b.say("What's your name again?");
  expect(await b.door()).toMatchObject({ suspicion: 0, slack: false });
  const spared = async (key = sam) => (await t.query(api.games.view, { code: b.code, key }))!.spared; // the meter says so, once, on your phone only
  expect([await spared(), await spared(jo)]).toEqual([true, false]);
  await b.say("No, really, what's your name?");
  expect((await b.door()).suspicion).toBe(1);
  expect(await spared()).toBe(false);
});

it("never keeps a name that isn't an ordinary one, or anything about somebody who wandered off", async () => {
  const t = start();
  await roundOne(t, "Bumface");
  expect(JSON.stringify([calls, await rows(t)])).not.toMatch(/bumface/i);
  expect(await rows(t)).toHaveLength(2);
  await open(t, "boss", jo);
  await vi.advanceTimersByTimeAsync(90_000); await t.finishInProgressScheduledFunctions();
  await vi.advanceTimersByTimeAsync(16_000); await t.finishInProgressScheduledFunctions();
  expect(await rows(t)).toHaveLength(2);
});

it("remembers the wrong name itself, if it's the same person again", async () => {
  seed = 1;
  const t = start(), firsts: string[] = [];
  for (let i = 0; i < 90; i++) { const g = await open(t); firsts.push(await g.last()); await g.called("Barbara"); }
  expect(firsts.filter((f) => f.includes("introduced me as Barbara last time")).length).toBeGreaterThan(2);
});

const owed = (t: T) => t.run((ctx) => ctx.db.query("owed").collect());
it("deletes facts after a week, then the whole space, and tries again if it couldn't", async () => {
  const t = start(), space = await spaceFor(sam);
  await roundOne(t);
  vi.setSystemTime(Date.now() + WEEK / 2);
  await roundOne(t);
  calls = [];
  await t.action(internal.memory.forget, {});
  expect(calls).toEqual([]);
  vi.setSystemTime(Date.now() + WEEK / 2 + 1000);
  stuck = true;
  await t.action(internal.memory.forget, {});
  expect(await rows(t)).toHaveLength(3); // ours go on time all the same
  expect(await owed(t)).toHaveLength(3);
  expect(JSON.stringify(await owed(t))).not.toMatch(new RegExp(`${sam}|Barbara`));
  stuck = false; calls = [];
  await t.mutation(internal.games.tidy, {}); // the hourly clean-up sets it going
  await soon(t);
  expect(calls.map((c) => [c.method, c.path])).toEqual([["DELETE", `${space}/document`]]);
  expect(await owed(t)).toEqual([]);
  vi.setSystemTime(Date.now() + WEEK / 2);
  calls = [];
  await t.action(internal.memory.forget, {});
  expect(calls.map((c) => [c.method, c.path])).toEqual([["DELETE", `${space}/document`], ["DELETE", space]]);
  expect([await rows(t), await owed(t)]).toEqual([[], []]);
});

it("still clears ours if the key's gone, and one that won't go doesn't hold up the rest", async () => {
  const t = start();
  await roundOne(t);
  vi.stubEnv("SUPERMEMORY_API_KEY", "");
  await roundOne(t);
  vi.setSystemTime(Date.now() + WEEK + 1000);
  await t.action(internal.memory.forget, {});
  expect(await rows(t)).toEqual([]);
  expect(await owed(t)).toHaveLength(3); // only the ones Supermemory has
  vi.stubEnv("SUPERMEMORY_API_KEY", "secret-key");
  await t.run(async (ctx) => { for (let i = 0; i < 60; i++) await ctx.db.insert("owed", { space: `player_${i % 2 ? "bad" : `ok${i}`}`, note: `n${i}`, last: false }); });
  refuses = "player_bad";
  for (let i = 0; i < 4; i++) await t.action(internal.memory.forget, {});
  expect(new Set((await owed(t)).map((o) => o.space))).toEqual(new Set(["player_bad"]));
  refuses = "";
  await t.action(internal.memory.forget, {});
  expect(await owed(t)).toEqual([]);
});

it("one player can't use up the day, and the day can't use up the month", async () => {
  const t = start(), sent = async () => (await rows(t)).filter((r) => r.sent).length / 3;
  for (let i = 0; i < 12; i++) await roundOne(t);
  expect(await sent()).toBe(10);
  for (let n = 0; n < 7; n++) for (let i = 0; i < 9; i++) { const g = await open(t, "neighbour", String(n).padStart(32, "p")); await g.say("What does it say on your parcel?"); await g.say("How's the shed?"); await g.called("Barbara"); }
  expect(await sent()).toBe(60);
}, 20_000);

/* ---------- What you've let slip ---------- */

it("your excuses catch up with you, whoever you gave them to", async () => {
  const t = start(), a = await open(t);
  await a.say("What name shall I put? It's for a raffle."); await a.say("We're off to Leeds at the weekend."); await a.called("Barbara");
  const b = await open(t, "gym");
  await b.say("Hello, how are you?");
  expect(await b.say("What name shall I put on the quiz? It's for the quiz.")).toMatch(/A quiz\? You told your neighbour a raffle\./);
  await b.called("Kevin");
  expect((await rows(t)).filter((r) => r.fact.kind === "excuse").map((r) => [r.fact.from, r.fact.what, r.to?.person])).toEqual([["neighbour", "raffle", "gym"], ["gym", "quiz", undefined]]);
  expect(JSON.stringify([calls.filter((c) => c.path.endsWith("/batch")), await rows(t)])).not.toMatch(/what name shall|at the weekend/i); // our words, never yours
});

it("days later it's at another door, as somebody else's business, and somebody made up's in on it", async () => {
  const t = start(), a = await open(t);
  await a.say("We're off to Leeds at the weekend."); await a.called("Barbara");
  vi.setSystemTime(Date.now() + 3 * 24 * 3600 * 1000);
  const { code } = await t.mutation(api.games.start, { key: sam, person: "guest", guest: "1" });
  await soon(t);
  const door = () => t.run(async (ctx) => (await ctx.db.query("doors").withIndex("by_code", (q) => q.eq("code", code)).unique())!), title = (await door()).guest!.title;
  await t.action(api.games.say, { code, key: sam, words: "I've got a cat, you know." });
  await t.action(api.games.say, { code, key: sam, words: "Did you go up to Leeds?" });
  expect((await door()).lines.at(-1)!.text).toMatch(/How was Leeds\? /);
  await t.mutation(api.games.introduce, { code, key: sam, words: "This is Barbara" }); await soon(t);
  expect((await rows(t)).find((r) => r.fact.kind === "has")!.fact).toMatchObject({ from: "guest", what: "cat", guest: { title } });
  expect(JSON.stringify(calls)).not.toContain(title); // Supermemory isn't told who you made up
  expect((await door()).rang).toBeUndefined();
  const n = await open(t, "boss");
  await n.say("Good evening.");
  const heard = await n.say("Do you like my cat?");
  expect(heard).toMatch(/How's the cat\?/);
  const file = await t.query(api.memory.file, { key: sam });
  expect(file.notes.find((x) => x.says.includes("cat"))).toMatchObject({ from: "guest", title, to: { person: "boss" } });
});

it("make them forget: ours and Supermemory's go at once, and only yours", async () => {
  const t = start(), space = await spaceFor(sam);
  await roundOne(t); await roundOne(t);
  const other = await open(t, "neighbour", jo); await other.say("How's the shed?"); await other.called("Barbara");
  const before = await rows(t);
  calls = []; broken = 500;
  await t.mutation(api.memory.forgetMe, { key: sam });
  expect(await t.query(api.memory.file, { key: sam })).toMatchObject({ notes: [], going: true });
  expect((await rows(t)).every((r) => r.key === jo) && (await rows(t)).length > 0 && before.length > (await rows(t)).length).toBe(true);
  await soon(t);
  expect((await t.query(api.memory.file, { key: sam })).going).toBe(true); // it's down, and we say so
  broken = 0;
  await t.mutation(internal.games.tidy, {}); await soon(t);
  expect(calls.at(-1)).toMatchObject({ method: "DELETE", path: space });
  expect(await t.query(api.memory.file, { key: sam })).toEqual({ notes: [], going: false });
  expect(docs.get(space)).toEqual([]);
  expect(docs.get(await spaceFor(jo))!.length).toBeGreaterThan(0);
  for (let i = 0; i < 12; i++) { const g = await open(t); expect(await g.last()).not.toMatch(/Barbara|says you/); await t.mutation(api.games.leave, { code: g.code, key: sam, tell: false }).catch(() => null); }
});

it("forgetting while a note's on its way doesn't leave it behind", async () => {
  const t = start(), g = await open(t);
  await g.say("How's the shed?");
  await t.mutation(api.games.introduce, { code: g.code, key: sam, words: "This is Barbara" });
  await t.mutation(api.memory.forgetMe, { key: sam });
  await soon(t); await soon(t);
  expect([...docs.values()].flat()).toEqual([]);
});

it("everything's gone inside seven days, here and there", async () => {
  const t = start(), a = await open(t);
  await a.say("I've got a cat."); await a.called("Barbara");
  vi.setSystemTime(Date.now() + 6.1 * 24 * 3600 * 1000);
  await t.mutation(internal.games.tidy, {}); await soon(t);
  expect([await rows(t), await owed(t), [...docs.values()].flat()]).toEqual([[], [], []]);
});

it("a raffle here, a quiz there and a cake for the boss: she always notices, however you put it", async () => {
  for (const put of [(x: string) => `What name shall I put on the ${x}?`, (x: string) => `It's for the ${x}. What name shall I put?`, (x: string) => `How do you spell your name, for the ${x}?`]) for (let k = 0; k < 4; k++) {
    const t = start();
    for (const [person, x] of [["neighbour", "raffle"], ["gym", "quiz"], ["boss", "cake"]] as const) {
      const g = await open(t, person), said = `${await g.say(put(x))} ${await g.say("Cold out, isn't it?")}`;
      if (person === "gym") expect(said).toContain("A quiz? You told your neighbour a raffle.");
      if (person === "boss") expect(said).toContain("A cake? You told the gym a quiz.");
      for (const l of (await g.door()).lines.slice(1)) expect(l.text.split(" ").length, l.text).toBeLessThan(25);
      await g.called("Barbara");
    }
  }
}, 20_000);

it("when Supermemory's busy, nobody asks it again for a minute, and the word match does", async () => {
  const t = start();
  await roundOne(t);
  const g = await open(t, "gym");
  calls = []; broken = 429;
  await g.say("Cold out, isn't it?");
  expect(searches()).toHaveLength(1);
  broken = 0;
  expect(await g.say("What does it say on your parcel?")).toMatch(/parcels/);
  expect(searches()).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(61_000);
  const b = await open(t, "boss");
  await b.say("Cold out, isn't it?");
  expect(searches()).toHaveLength(2);
  expect(searches()[1]!.body).toMatchObject({ threshold: 0.6 });
});

it("the saved marks are the saved answers, marked again", () => {
  expect(remembered.marks).toEqual(score(remembered.answers as never));
  expect(remembered.marks["superrag at 0.6"]).toMatchObject({ right: 28, sameWord: 8, sameMeaning: 17, nothingFits: 3 });
});
