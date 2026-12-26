import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QUIZZES } from "../shared/facts";
import { api, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { showWords } from "../convex/lib/outside";
import { isOnPage, makeTwos, offers, pairUp, saysMore, siteOf, STRIP, stripAt, wrongFact, wrongFib, type Matter } from "../shared/twos";
import { fibber, soFar, tally } from "../src/True";
import { jo, sam, start } from "./helpers";

vi.mock("../shared/arrival", async (real) => ({ ...(await real<typeof import("../shared/arrival")>()), draw: () => null }));

const URL1 = "https://www.bbc.co.uk/newsround/articles/okapi";
const PAGE = "# Cute okapi calf born\n\nA rare okapi calf has been born at the [conservation zoo](https://x.test) for the first time in six years.\n\nAn okapi’s tongue is so long that they can lick their own ears with it!\n\nThe keeper, Bob Smith, said he was thrilled.";
const FACT = "An okapi’s tongue is so long that they can lick their own ears with it!", FIB = "The okapi calf shares its opinions about the weather with the giraffes.";

describe("one true and one made up", () => {
  it("takes a fact, a source and a fib, for the paper or for somebody's guest", () => {
    expect(pairUp(FACT, { url: URL1, page: PAGE }, FIB)).toEqual({ fact: FACT, fib: FIB, url: URL1 });
    const guest = { text: "Ferrets do a happy little dance called a war-free wobble.".replace("war-free ", ""), site: "ferrets.test", url: "https://ferrets.test/dance" };
    expect(pairUp(guest.text, { url: guest.url, page: guest.text }, "Most ferrets keep a very small diary about their socks.")).toBeTruthy();
  });
  it("only trusts a sentence that's on the page, word for word", () => {
    expect(isOnPage(FACT, PAGE) && isOnPage("A rare okapi calf has been born at the conservation zoo for the first time in six years.", PAGE)).toBe(true); // links and curly quotes don't matter
    expect(pairUp("An okapi's tongue is so long that they can lick their own knees with it!", { url: URL1, page: PAGE }, FIB)).toBeNull();
    expect(pairUp(FACT, { url: "javascript:alert(1)", page: PAGE }, FIB)).toBeNull();
  });
  it.each([
    ["They can lick their own ears with it, too.", "doesn't stand by itself"], ["The oldest okapi at the zoo died in the spring.", "grim"], ["The keeper, Bob Smith, said the calf was thrilled.", "about somebody"],
    ["The calf took its first few steps on Tuesday.", "says when"], ["\"It's a lovely calf,\" said the zoo.", "not a whole sentence"], ["Okapis are lovely.", "wrong length"],
  ])("leaves out %s", (fact, why) => expect(wrongFact(fact)).toBe(why));
  it.each([
    ["The okapi has moved into Buckingham Palace for the winter.", "grim"], ["The okapi has opened a small shop in Leeds.", "names something"], ["The okapi has learnt all 12 days of Christmas.", "has a number"],
    ["An okapi calf has been born at the zoo.", "might be true"], ["The okapi calf told Kevin that it was tired.", "names somebody"], ["The calf's mum has knitted it a hat.", "grim"],
  ])("won't make up %s", (fib, why) => expect(wrongFib(fib, PAGE)).toBe(why));
  it("says something the paper didn't, and isn't given away by its length", () => {
    expect(saysMore("A rescue cat who gave birth to nine kittens has found a new home just in time for Christmas.", "A rescue cat with nine kittens has found homes just in time for Christmas.")).toBe(false);
    expect(saysMore(FACT, "Have you heard about the cute okapi calf born just in time for Christmas?")).toBe(true);
    expect(pairUp("Okapis are native to one part of the world, and are close to giraffes, which you can tell from their necks and tongues.", { url: URL1, page: "Okapis are native to one part of the world, and are close to giraffes, which you can tell from their necks and tongues." }, "Some okapis hum when nobody's listening.")).toBeNull();
  });
  it("Claude offers, code checks, and another Claude has the last word", async () => {
    const box = { x: 0, y: 0.5, w: 1, h: 0.05 }, m: Matter = { line: "They've got a new okapi calf.", url: URL1, title: "Cute okapi calf born", page: PAGE, sentences: [{ text: "The keeper, Bob Smith, said he was thrilled.", shot: 0, boxes: [box] }, { text: FACT, shot: 1, boxes: [box] }, { text: "Not on the page at all, this one.", shot: 1, boxes: [box] }] };
    expect(offers(m).map((s) => s.text)).toEqual([FACT]);
    const says: string[] = [], ask = (...answers: string[]) => async (_: string, user: string) => { says.push(user); return answers.shift()!; };
    expect(await makeTwos([m], ask(JSON.stringify({ pairs: [{ story: 1, real: "A", fibs: ["The okapi has opened a small shop in Leeds.", FIB] }] }), '{"good":[1]}'))).toEqual([{ fact: FACT, fib: FIB, url: URL1, shot: 1, boxes: [box] }]);
    expect(says[1]).not.toContain("Leeds");
    expect(await makeTwos([m], ask(JSON.stringify({ pairs: [{ story: 1, real: "A", fibs: [FIB] }] }), '{"good":[]}'))).toEqual([]);
    expect(await makeTwos([m], ask("no idea"))).toEqual([]);
    expect(await makeTwos([m], ask(JSON.stringify({ pairs: [{ story: 9, real: "Q", fibs: null }, null] })))).toEqual([]);
  });
  it("shows the strip of the photo with the line in it, and never past the edge", () => {
    for (const y of [0, 0.02, 0.5, 0.93]) { const boxes = [{ x: 0, y, w: 1, h: 0.03 }, { x: 0, y: y + 0.035, w: 0.4, h: 0.03 }], top = stripAt(boxes); expect(top >= 0 && top + STRIP <= 1.0001 && top <= y && y + 0.065 <= top + STRIP + 0.0001, String(y)).toBe(true); }
  });
  it("knows whose page it is", () => expect([URL1, "https://www.bbc.com/news/articles/x", "https://www.example.org/a"].map(siteOf)).toEqual(["BBC Newsround", "BBC News", "example.org"]));
  it("the script for the page is one that a browser can read", () => expect(() => new Function(`return ${showWords()}`)).not.toThrow());
});

describe("at the end of a round", () => {
  beforeEach(() => vi.useFakeTimers({ now: Date.UTC(2026, 11, 26, 9) }));
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
  type T = ReturnType<typeof start>;
  const store = (t: T) => t.run((ctx) => ctx.storage.store(new Blob(["photo"], { type: "image/png" })));
  const LINE = "They've got a new okapi calf.", BOX = [{ x: 0.1, y: 0.2, w: 0.5, h: 0.05 }];
  async function paper(t: T, n = 2) {
    const shots: Id<"_storage">[] = [];
    for (let i = 0; i < n; i++) shots.push(await store(t));
    await t.mutation(internal.news.save, { day: "2026-12-26", lines: [LINE], sources: [URL1], pictures: [await store(t)], twos: shots.map((shot, i) => ({ fact: `Fact number ${i}.`, fib: `Fib number ${i}.`, url: i ? "https://www.bbc.com/news/articles/x" : URL1, boxes: BOX, shot })), at: Date.now() });
  }
  const files = (t: T) => t.run(async (ctx) => (await ctx.db.system.query("_storage").collect()).length);
  async function round(t: T, key = sam) {
    const { code } = await t.mutation(api.games.start, { key, person: "boss" });
    const see = (who = key) => t.query(api.twos.view, { code, key: who });
    expect(await see()).toBeNull(); // not till it's over
    await t.mutation(api.games.ready, { code, key });
    await t.mutation(api.games.introduce, { code, key, words: "This is Barnaby" });
    return { code, see, choose: (pick: 0 | 1, who = key) => t.mutation(api.twos.choose, { code, key: who, pick }) };
  }

  it("shows two lines, and doesn't say which is which till they've tapped", async () => {
    const t = start();
    await paper(t, 1);
    const g = await round(t), before = (await g.see())!;
    expect(before).toMatchObject({ person: "boss", told: null });
    expect([...before.lines].sort()).toEqual(["Fact number 0.", "Fib number 0."]);
    expect(JSON.stringify(before)).not.toMatch(/bbc|http|first|real/);
    expect(JSON.stringify(await t.query(api.games.view, { code: g.code, key: sam }))).not.toContain("Fib number");
    await g.choose(1);
    const real = before.lines.indexOf("Fact number 0.");
    expect(await g.see()).toMatchObject({ lines: before.lines, told: { picked: 1, real, site: "BBC Newsround", url: URL1, boxes: BOX, picture: expect.stringContaining("http") } });
    await g.choose(0); // no second go
    expect((await g.see())!.told!.picked).toBe(1);
  });
  it("is nobody else's to see or to tap", async () => {
    const t = start();
    await paper(t);
    const g = await round(t);
    expect(await g.see(jo)).toBeNull();
    await g.choose(0, jo);
    expect((await g.see())!.told).toBeNull();
  });
  it("starts with the story they were chatting about, never repeats one, and then it's one of ours till they've had the lot", async () => {
    const t = start(), seen: string[] = [];
    await paper(t, 3);
    for (let i = 0; i < 3; i++) seen.push((await (await round(t)).see())!.lines.find((l) => l.startsWith("Fact"))!);
    expect(seen[0]).toBe("Fact number 0.");
    expect(new Set(seen).size).toBe(3);
    const ours = new Set<string>();
    for (const _ of QUIZZES) ours.add((await (await round(t)).see())!.lines.find((l) => QUIZZES.some((q) => q.fact === l))!);
    expect(ours.size).toBe(QUIZZES.length);
    expect(await (await round(t)).see()).toBeNull();
    expect((await (await round(t, jo)).see())).toBeTruthy(); // somebody else hasn't had any
  });
  it("puts the true one first about half the time", async () => {
    const t = start();
    await paper(t, 1);
    let first = 0;
    for (let i = 0; i < 30; i++) if ((await (await round(t, String(i).padStart(32, "p"))).see())!.lines[0]!.startsWith("Fact")) first++;
    expect(first).toBeGreaterThan(4);
    expect(first).toBeLessThan(26);
  });
  it("there's one of ours on a day without any", async () => {
    const t = start();
    await t.mutation(internal.news.save, { day: "2026-12-26", lines: [LINE], sources: [URL1], at: Date.now() });
    const { lines, told } = (await (await round(t)).see())!;
    expect(told).toBeNull();
    expect(QUIZZES.some((q) => lines.includes(q.fact) && lines.includes(q.fib))).toBe(true);
  });
  it("its photos go when the paper does, and ones nobody wanted go straight away", async () => {
    const t = start(), unwanted = await store(t);
    await paper(t, 2);
    expect(await files(t)).toBe(4);
    await t.mutation(internal.news.save, { day: "2026-12-26", lines: ["x"], sources: [URL1], spare: [unwanted], at: Date.now() });
    expect(await files(t)).toBe(3);
    vi.setSystemTime(Date.now() + 8 * 86_400_000);
    await t.mutation(internal.games.tidy, {});
    expect(await files(t)).toBe(0);
  });
});

describe("the score on their own device", () => {
  it("counts each round once", () => {
    let s = tally({ right: 0, of: 0 }, "A", true);
    s = tally(s, "A", true); s = tally(s, "B", false); s = tally(s, "C", true);
    expect(s).toEqual({ right: 2, of: 3, last: "C" });
  });
  it("says so plainly", () => {
    expect([[3, 5], [2, 2], [1, 1], [0, 1], [1, 4]].map(([right, of]) => soFar({ right: right!, of: of! }))).toEqual(["You’ve caught them out 3 times out of 5.", "You’ve caught them out every time, and that’s 2.", "That’s one you’ve caught.", "They’ve fooled you once so far.", "You’ve caught them out once out of 4."]);
  });
});

it("says he, she or they for whoever made it up", () => {
  expect((["neighbour", "gym", "boss"] as const).map((person) => fibber({ person }))).toEqual(["He", "He", "She"]);
  expect((["he", "she", "they"] as const).map((they) => fibber({ person: "guest", they }))).toEqual(["He", "She", "They"]);
  expect(fibber({ person: "guest" })).toBe("They");
});
