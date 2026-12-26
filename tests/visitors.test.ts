import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { PATIENCE } from "../convex/guests";
import { dayOf } from "../shared/smalltalk";
import { STEPS } from "../shared/guest";
import { knownQuiz } from "../shared/facts";
import * as making from "../shared/making";
import { themOf } from "../src/types";
import { rows } from "../src/rows";
import { jo, sam, start } from "./helpers";

vi.mock("../shared/making", async (real) => { const all = await real<typeof making>(); return { ...all, beginGuest: vi.fn(all.beginGuest), finishGuest: vi.fn(all.finishGuest) }; });
const make = vi.mocked(making.beginGuest), FERRETS = "My dentist. Really into ferrets.";
type T = ReturnType<typeof start>;
/** Slowly, or on a busy machine the thirty seconds are up before the real work is done. */
const later = (t: T) => t.finishAllScheduledFunctions(() => vi.advanceTimersByTime(20), 9000);
const forgot = async (t: T, words = FERRETS, key = sam) => { const got = await t.mutation(api.guests.forgot, { key, words }); if (!("code" in got) || !got.code) throw new Error(got.sorry?.say); return got.code; };
const see = (t: T, code: string, key = sam) => t.query(api.guests.coming, { code, key });
/** A good one, whatever the AI's up to. */
const good = () => ({ ...making.READY_GUESTS[0]!, title: "Your plumber", line: "Really into ferrets." });

beforeEach(() => { vi.useFakeTimers(); make.mockReset(); make.mockImplementation(async () => good()); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("making somebody", () => {
  it("goes from what you said to a knock, a step at a time", async () => {
    const t = start(), code = await forgot(t, "My dentist. Really into kettles.");
    expect(await see(t, code)).toMatchObject({ mine: true, state: "making", topic: "kettles", guest: null, steps: [{ step: "heard" }] });
    await later(t);
    const them = (await see(t, code))!;
    expect(them).toMatchObject({ state: "ready", standin: false, guest: { title: "Your plumber" } });
    expect(them.steps.map((s) => s.step)).toEqual(["heard", "written", "dressed", "voiced", "knocking"]); // nobody's looked up kettles, and there's no Firecrawl here, so it doesn't say so
    expect(STEPS).toEqual(expect.arrayContaining(them.steps.map((s) => s.step)));
    expect(await t.run(async (ctx) => (await ctx.db.query("guests").first())?.words ?? "")).toBe("");
  });

  it("has another go if the AI falls over once", async () => {
    make.mockImplementationOnce(async () => { throw new Error("Claude answered 529"); });
    const t = start(), code = await forgot(t);
    await later(t);
    expect(await see(t, code)).toMatchObject({ state: "ready", standin: false, guest: { title: "Your plumber" } });
  });

  it("sends the nearest of ours if it can't be done, and says so", async () => {
    make.mockImplementation(async () => { throw new Error("Claude answered 500"); });
    const t = start(), code = await forgot(t, "My bus driver. Loves kites.");
    await later(t);
    const them = (await see(t, code))!;
    expect(them).toMatchObject({ state: "ready", standin: true, guest: { title: "Your bus driver" } });
    expect(them.steps.map((s) => s.step)).toEqual(["heard", "knocking"]);
  });

  it("never keeps anybody waiting past the time, and whatever turns up after that's ignored", async () => {
    const t = start(), id = await t.run((ctx) => ctx.db.insert("guests", { code: "BCDFGHJK", key: sam, words: FERRETS, topic: "ferrets", state: "making", steps: [{ step: "heard", at: 0 }], began: 0, until: Date.now() + 1e9 }));
    await t.mutation(internal.guests.late, { id });
    expect(await see(t, "BCDFGHJK")).toMatchObject({ state: "ready", standin: true });
    await t.mutation(internal.guests.arrive, { id, guest: good(), whose: null });
    await t.mutation(internal.guests.looked, { id, fact: { text: "x", site: "x", url: "https://x.test" } });
    expect(await see(t, "BCDFGHJK")).toMatchObject({ standin: true, guest: { title: "Your dentist" } });
    expect(PATIENCE).toBe(30_000);
  });

  it("leaves them be if they were already here when the time's up", async () => {
    const t = start(), id = await t.run((ctx) => ctx.db.insert("guests", { code: "BCDFGHJK", key: sam, words: FERRETS, topic: "ferrets", state: "making", steps: [{ step: "heard", at: 0 }], began: 0, until: Date.now() + 1e9 }));
    await t.mutation(internal.guests.arrive, { id, guest: good(), whose: null });
    await t.mutation(internal.guests.late, { id });
    expect(await see(t, "BCDFGHJK")).toMatchObject({ state: "ready", standin: false, guest: { title: "Your plumber" } });
  });

  it("asks for somebody else, keeps the hobby, and it doesn't cost a go", async () => {
    const t = start(), said = await t.mutation(api.guests.forgot, { key: sam, words: "My uncle. Loves trains" });
    expect(said).toMatchObject({ sorry: { say: expect.stringContaining("trains"), instead: expect.stringContaining("trains") } });
    expect(await t.run((ctx) => ctx.db.query("guests").collect())).toEqual([]);
  });
  it("and so can the AI", async () => {
    make.mockImplementation(async () => { throw new making.NotThem({ say: "Not somebody famous.", instead: FERRETS }); });
    const t = start(), code = await forgot(t);
    await later(t);
    expect(await see(t, code)).toMatchObject({ state: "sorry", sorry: { say: "Not somebody famous.", instead: FERRETS }, guest: null });
    await expect(t.mutation(api.games.start, { key: sam, person: "guest", guest: code })).rejects.toThrow();
  });

  it("stops at five a day, but ours are always in", async () => {
    const t = start();
    for (let i = 0; i < 5; i++) await forgot(t);
    await expect(forgot(t)).rejects.toThrow(/five people/);
    await forgot(t, FERRETS, jo);
    for (const { code } of await t.query(api.guests.ready, {})) await t.mutation(api.games.start, { key: sam, person: "guest", guest: code });
  });
});

describe("at the door", () => {
  const made = async (t: T) => { const code = await forgot(t); await later(t); return code; };

  it("plays a whole round, and none of their secrets reach a phone", async () => {
    const t = start(), from = await made(t), { code } = await t.mutation(api.games.start, { key: sam, person: "guest", guest: from });
    const view = (await t.query(api.games.view, { code, key: sam }))!, door = (await t.run((ctx) => ctx.db.query("doors").first()))!, { guest } = door;
    expect(view).toMatchObject({ person: "guest", from, name: null, guest: { title: "Your plumber" } });
    for (const said of [JSON.stringify(view), JSON.stringify(await see(t, from))]) for (const secret of [door.name!, guest!.voice, guest!.manner, ...guest!.bits, ...guest!.places.map((p) => p.place), ...guest!.cards.right]) expect(said).not.toContain(secret);
    await t.action(api.games.say, { code, key: sam, words: "What does it say on your badge?" });
    expect((await t.query(api.games.view, { code, key: sam }))!.lines).toHaveLength(3);
    await t.mutation(api.games.introduce, { code, key: sam, words: door.name! });
    expect(await t.query(api.games.view, { code, key: sam })).toMatchObject({ phase: "over", name: door.name, ending: { how: "right" }, rang: null });
    const card = (await t.query(api.games.card, { code }))!;
    expect(card).toMatchObject({ person: "guest", guest: { title: "Your plumber" }, name: door.name });
    expect(card.message).toContain(door.name);
    expect(card.message).not.toMatch(/\{\w+\}/);
  });

  it("has the rest of them filled in while they're talking, and keeps everything else", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "x");
    const bits = ["I iron my towels"], cards = { right: ["Hooray. Love from {name}"], wrong: ["Oh. Love from {called}, apparently"], caught: ["Hm. Love from {name}"], silent: ["Well. Love from {name}"] };
    vi.mocked(making.finishGuest).mockImplementation(async (g) => ({ ...g, name: "Wrong", voice: "wrong", bits, cards }));
    const t = start(), from = await made(t), { code } = await t.mutation(api.games.start, { key: sam, person: "guest", guest: from });
    const id = (await t.run((ctx) => ctx.db.query("guests").first()))!._id, door = () => t.run(async (ctx) => (await ctx.db.query("doors").first())!), { name } = await door();
    expect((await door()).guest).toMatchObject({ bits, cards, name });
    await t.mutation(internal.guests.filled, { id, bits: ["I iron my socks"], cards }); // it came back once they were on the step
    expect((await door()).guest).toMatchObject({ bits: ["I iron my socks"], name });
    expect((await door()).guest!.voice).not.toBe("wrong");
    await t.mutation(api.games.introduce, { code, key: sam, words: name! });
    expect((await t.query(api.games.card, { code }))!.message).toBe(`Hooray. Love from ${name}`);
    vi.unstubAllEnvs();
  });

  it("brings their true thing as the paper", async () => {
    const t = start(), id = await t.run((ctx) => ctx.db.insert("guests", { code: "BCDFGHJK", key: sam, words: FERRETS, topic: "ferrets", state: "making", steps: [{ step: "heard", at: 0 }], began: 0, until: Date.now() + 1e9 }));
    const fact = { text: "A group of ferrets is known as a business.", site: "bbc.co.uk", url: "https://www.bbc.co.uk/x" };
    await t.mutation(internal.guests.looked, { id, fact }); await t.mutation(internal.guests.arrive, { id, guest: good(), whose: null }); await t.mutation(internal.guests.knock, { id });
    const { code } = await t.mutation(api.games.start, { key: sam, person: "guest", guest: "BCDFGHJK" });
    expect((await t.query(api.games.view, { code, key: sam }))!.paper).toEqual(fact);
  });

  it("knows the common ones without looking, and only ever looks once for the others", async () => {
    const t = start(), known = await forgot(t);
    await later(t);
    expect(await see(t, known)).toMatchObject({ fact: { text: "A group of ferrets is known as a business.", site: "en.wikipedia.org" } });
    const fact = { text: "There's a museum of kettles in the north.", site: "bbc.co.uk", url: "https://www.bbc.co.uk/x" };
    await t.mutation(internal.guests.remember, { topic: "kettles", fact });
    const next = await forgot(t, "My plumber. Really into kettles.", jo);
    await later(t);
    expect(await see(t, next, jo)).toMatchObject({ fact });
    // Looked, and there was nothing good, so it's not looked up again either.
    await t.mutation(internal.guests.remember, { topic: "Taxidermy!" });
    expect(await see(t, await forgot(t, "My plumber. Really into taxidermy.", jo), jo)).toMatchObject({ looking: false, fact: null });
    expect(await see(t, await forgot(t, "My plumber. Really into kites.", jo), jo)).toMatchObject({ looking: true });
    await later(t);
    vi.setSystemTime(Date.now() + 31 * 86_400_000); await t.mutation(internal.games.tidy, {});
    expect(await t.run((ctx) => ctx.db.query("facts").collect())).toEqual([]);
  });

  it("ends with something true about what they love, and something made up, and doesn't say which till you've tapped", async () => {
    const t = start(), from = await made(t), play = async () => {
      const { code } = await t.mutation(api.games.start, { key: sam, person: "guest", guest: from });
      expect(await t.query(api.twos.view, { code, key: sam })).toBeNull();
      await t.mutation(api.games.leave, { code, key: sam, tell: true });
      return code;
    }, code = await play(), quiz = knownQuiz("ferrets")!, two = (await t.query(api.twos.view, { code, key: sam }))!;
    expect(two).toMatchObject({ person: "guest", they: "she", told: null });
    expect([...two.lines].sort()).toEqual([quiz.fact, quiz.fib].sort());
    await t.mutation(api.twos.choose, { code, key: sam, pick: 0 });
    expect((await t.query(api.twos.view, { code, key: sam }))!.told).toMatchObject({ real: two.lines.indexOf(quiz.fact), url: quiz.url });
    expect((await t.query(api.twos.view, { code: await play(), key: sam }))!.lines).not.toContain(quiz.fact); // they've had that one
    expect(JSON.stringify(await see(t, from))).not.toContain(quiz.fib);
  });

  it("remembers what guests have said to you lately, whoever they were", async () => {
    const t = start(), rounds = () => t.run((ctx) => ctx.db.query("doors").collect());
    for (const guest of ["1", "2"]) await t.mutation(api.games.start, { key: sam, person: "guest", guest });
    const [first, second] = await rounds();
    expect(first!.past).toEqual([]);
    expect(second!.past).toEqual([first!.lines[0]!.text]);
  });

  describe("when the look-up's slower than they are", () => {
    const fact = { text: "There's a museum of kettles in the north.", site: "bbc.co.uk", url: "https://www.bbc.co.uk/x" }, quiz = { fact: "Kettles used to whistle in tune.", fib: "Kettles are shy.", url: fact.url };
    /** At the door, with Firecrawl still out looking. */
    const early = async (t: T) => {
      const id = await t.run((ctx) => ctx.db.insert("guests", { code: "BCDFGHJK", key: sam, words: "x", topic: "kettles", looking: true, state: "making", steps: [{ step: "heard", at: 0 }], began: 0, until: Date.now() + 1e9 }));
      await t.mutation(internal.guests.arrive, { id, guest: good(), whose: null });
      expect(await see(t, "BCDFGHJK")).toMatchObject({ state: "ready", fact: null });
      const { code } = await t.mutation(api.games.start, { key: sam, person: "guest", guest: "BCDFGHJK" });
      return { id, code, view: async () => (await t.query(api.games.view, { code, key: sam }))! };
    };
    it("they knock without it, and it turns up in the paper while they talk", async () => {
      const t = start(), { id, code, view } = await early(t);
      expect((await view()).paper).toBeNull();
      await t.mutation(internal.guests.looked, { id, fact, quiz });
      expect((await view()).paper).toEqual(fact);
      expect(await t.run(async (ctx) => (await ctx.db.query("doors").first())!.guest!.fact)).toEqual(fact); // and that's what they'll talk about
      await t.mutation(api.games.leave, { code, key: sam, tell: true });
      expect([...(await t.query(api.twos.view, { code, key: sam }))!.lines].sort()).toEqual([quiz.fact, quiz.fib].sort());
    });
    it("they get today's paper if there's nothing to find", async () => {
      const t = start(), { id, view } = await early(t);
      await t.mutation(internal.news.save, { day: dayOf(Date.now()), lines: ["They've found a goose in the car park at Tesco."], sources: ["https://www.bbc.co.uk/news/goose"], at: Date.now() });
      await t.mutation(internal.guests.stopLooking, { id });
      expect((await view()).paper).toMatchObject({ url: "https://www.bbc.co.uk/news/goose" });
      await t.mutation(internal.guests.looked, { id, fact }); // too late. They've been reading the other one
      expect((await view()).paper).toMatchObject({ url: "https://www.bbc.co.uk/news/goose" });
    });
  });

  it("reads the encyclopedia first, searches only if that's no good, and doesn't give up on a hobby because Firecrawl was down", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "x"); vi.stubEnv("FIRECRAWL_API_KEY", "x");
    const quote = "The harmonica is also known as a French harp or a mouth organ in some places.", line = "The harmonica is also known as a French harp or mouth organ.", asked: string[] = [];
    let page: { status: number; text: string } = { status: 200, text: quote }, down = false;
    vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
      if (url.includes("firecrawl")) {
        asked.push(url.split("/").at(-1)!);
        if (down) return new Response("", { status: 500 });
        return Response.json({ data: url.endsWith("scrape") ? { markdown: page.text, metadata: { title: "Harmonica", statusCode: page.status } } : { web: [{ url: "https://www.bbc.co.uk/x", title: "Harmonicas", markdown: quote }] } });
      }
      const find = init.body.includes("You find one true");
      return Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: find ? JSON.stringify({ facts: [{ page: 1, quote, line, fib: "" }] }) : '{"good":[1]}' }] });
    });
    const t = start(), go = async (topic: string) => {
      asked.length = 0;
      const id = await t.run((ctx) => ctx.db.insert("guests", { code: "BCDFGHJK", key: sam, words: "x", topic, looking: true, state: "making", steps: [], began: 0, until: Date.now() + 1e9 }));
      await t.action(internal.guests.look, { id });
      const fact = await t.run(async (ctx) => { const g = (await ctx.db.get("guests", id))!; await ctx.db.delete("guests", id); return g.fact; });
      return [asked.join(" "), fact?.site, (await t.run((ctx) => ctx.db.query("facts").collect())).length];
    };
    down = true; expect(await go("harmonicas")).toEqual(["scrape search", undefined, 0]);
    down = false; expect(await go("harmonicas")).toEqual(["scrape", "en.wikipedia.org", 1]);
    page = { status: 404, text: "Nothing here" }; expect(await go("harmonica playing")).toEqual(["scrape search", "bbc.co.uk", 2]);
    page = { status: 200, text: `Harmonica may refer to:\n\n${quote}` }; expect(await go("mouth harmonicas")).toEqual(["scrape search", "bbc.co.uk", 3]);
    vi.unstubAllEnvs();
  });

  it("goes round to a friend once it's been sent, with a different name each time", async () => {
    const t = start(), from = await made(t);
    expect(await see(t, from, jo)).toBeNull();
    await expect(t.mutation(api.games.start, { key: jo, person: "guest", guest: from })).rejects.toThrow(/gone/);
    await expect(t.mutation(api.guests.share, { code: from, key: jo })).rejects.toThrow(/gone/);
    await t.mutation(api.guests.share, { code: from, key: sam });
    expect(await see(t, from, jo)).toMatchObject({ mine: false, state: "ready", steps: [], topic: "", guest: { title: "Your plumber" } });
    const names = new Set<string>();
    for (let i = 0; i < 4; i++) { await t.mutation(api.games.start, { key: jo, person: "guest", guest: from }); }
    for (const d of await t.run((ctx) => ctx.db.query("doors").collect())) names.add(d.name!);
    expect(names.size).toBe(4);
    expect(await (await t.fetch(`/who/${from}`)).text()).toContain("Your plumber’s at your door");
  });

  it("dares a friend with the maker's quickest right answer, and nothing else about them", async () => {
    const t = start(), from = await made(t);
    const play = async (key: string, seconds: number, right = true) => {
      const { code } = await t.mutation(api.games.start, { key, person: "guest", guest: from }), door = () => t.run(async (ctx) => (await ctx.db.query("doors").withIndex("by_code", (q) => q.eq("code", code)).unique())!), { name, resumes } = await door();
      vi.setSystemTime(Math.max(resumes ?? 0, Date.now()) + seconds * 1000);
      await t.mutation(api.games.introduce, { code, key, words: right ? name! : "Zebedee" });
    };
    await play(sam, 20, false);
    await t.mutation(api.guests.share, { code: from, key: sam });
    expect((await see(t, from, jo))!.beat).toBeNull(); // they never got it
    await play(sam, 60);
    await t.mutation(api.guests.share, { code: from, key: sam });
    expect((await see(t, from, jo))!.beat).toBeGreaterThanOrEqual(60); expect((await see(t, from, jo))!.beat).toBeLessThanOrEqual(61);
    await play(sam, 90); await play(jo, 5); // a slower one, and the friend's, change nothing
    await t.mutation(api.guests.share, { code: from, key: jo });
    await t.mutation(api.guests.share, { code: from, key: sam });
    expect((await see(t, from, jo))!.beat).toBeLessThanOrEqual(61); expect((await see(t, from, jo))!.beat).toBeGreaterThanOrEqual(60);
    await play(sam, 30);
    await t.mutation(api.guests.share, { code: from, key: sam });
    expect((await see(t, from, sam))!.beat).toBeLessThanOrEqual(31);
    expect(JSON.stringify(await see(t, from, jo))).not.toMatch(/Zebedee|goes|lines/);
    expect(await see(t, "1", jo)).toMatchObject({ beat: null });
  });

  it("is hidden at once when it's reported", async () => {
    const t = start(), from = await made(t);
    await t.mutation(api.guests.report, { code: from, key: jo }); // it hasn't been sent, so there's nothing to hide
    await t.mutation(api.guests.share, { code: from, key: sam });
    await t.mutation(api.guests.report, { code: from, key: jo });
    expect(await see(t, from, jo)).toBeNull();
    expect(await (await t.fetch(`/who/${from}`)).text()).not.toContain("plumber");
    await expect(t.mutation(api.games.start, { key: jo, person: "guest", guest: from })).rejects.toThrow(/gone/);
    await expect(t.mutation(api.guests.share, { code: from, key: sam })).rejects.toThrow(/reported/);
  });

  it("is thrown away after a week, or a month if it's been sent", async () => {
    const t = start(), from = await made(t), sent = await made(t), day = 86_400_000, left = async () => (await t.run((ctx) => ctx.db.query("guests").collect())).map((g) => g.code);
    await t.mutation(api.guests.share, { code: sent, key: sam });
    vi.setSystemTime(Date.now() + 8 * day); await t.mutation(internal.games.tidy, {});
    expect(await left()).toEqual([sent]);
    expect(from).not.toBe(sent);
    vi.setSystemTime(Date.now() + 23 * day); await t.mutation(internal.games.tidy, {});
    expect(await left()).toEqual([]);
  });
});

describe("what the screen says", () => {
  it("has words for anybody, even with hardly anything to go on", () => {
    expect(themOf({ person: "guest", guest: { title: "Your postie", line: "", they: "they" } })).toMatchObject({ the: "your postie", he: "they", hes: "they’re" });
    for (const guest of [null, undefined, { title: "", line: "", they: "she" as const }]) expect(themOf({ person: "guest", guest }).the).toBe("somebody");
  });
  const at = (looking: boolean, ...steps: (typeof STEPS)[number][]) => rows({ topic: "ferrets", steps: steps.map((step) => ({ step })), guest: null, fact: null, looking });
  it("only ticks what's happened", () => {
    expect(at(true, "heard").map((r) => [r.step, r.done])).toEqual([["heard", true], ["looked", false], ["written", false], ["dressed", false]]);
    expect(at(true, "heard", "dressed").filter((r) => r.done).map((r) => r.step)).toEqual(["heard", "dressed"]);
  });
  it("doesn't pretend it found something out", () => {
    expect(at(false, "heard", "written", "dressed").some((r) => r.step === "looked")).toBe(false);
  });
});
