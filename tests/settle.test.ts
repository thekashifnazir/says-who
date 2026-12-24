import { describe, expect, it } from "vitest";
import { decide, settle, type Proof } from "../shared/settle.ts";

const arg = { question: "Which is older, sharks or trees?", a: "Sharks", b: "Trees" };
const line = "Sharks appeared in the fossil record long before the first trees.";
const src = [{ url: "https://museum.test/sharks", title: "Sharks", text: `${line} ${"More about sharks. ".repeat(10)}` }];
const model = (find: unknown, check: unknown) => async (system: string) =>
  JSON.stringify(system.startsWith("You find") ? find : check);
const find = (quote: string, supports = "a") => ({ checkable: true, finds: [{ source: 1, quote, supports }] });

describe("settle", () => {
  it("shows the second look the text around a line", async () => {
    let shown = "";
    const page = [{ ...src[0], text: `Ten myths about nature\n${line}\nNone of that is true. ${"Filler words here. ".repeat(10)}` }];
    await settle(arg, page, async (system, user) => {
      if (system.startsWith("You find")) return JSON.stringify(find(line));
      shown = user;
      return JSON.stringify({ proves: "unclear" });
    });
    expect(shown).toContain("Ten myths about nature [THE LINE] None of that is true.");
  });
  it("rules when the line is real and the second look agrees", async () => {
    // The second look gets the sides swapped, so side a is "second".
    const v = await settle(arg, src, model(find(line), { proves: "second" }));
    expect(v.outcome).toBe("a");
    expect(v.proofs[0].quote).toBe(line);
  });
  it("throws out a made-up line", async () => {
    const v = await settle(arg, src, model(find("Trees are definitely older than all sharks."), { proves: "second" }));
    expect(v.outcome).toBe("cant_settle");
    expect(v.rejected[0].why).toBe("not on the page");
  });
  it("won't rule when the second look disagrees", async () => {
    expect((await settle(arg, src, model(find(line), { proves: "first" }))).outcome).toBe("cant_settle");
    expect((await settle(arg, src, model(find(line), { proves: "unclear" }))).outcome).toBe("cant_settle");
  });
  describe("two lines from one page", () => {
    const page = [{ url: "https://space.test/moons", title: "Moons", text: `Saturn has 293 known moons.\nIt also has rings. ${"More about rings. ".repeat(10)}\nJupiter has 97 known moons.` }];
    const moons = { question: "Which has more known moons?", a: "Saturn", b: "Jupiter" };
    const run = (over: { one?: string; other?: string; single?: object; same?: boolean; compares?: boolean }) => settle(moons, page, async (system) => JSON.stringify(
      system.startsWith("You help settle") ? { compares: over.compares ?? true, finds: [{ source: 1, one: over.one ?? "Saturn has 293 known moons.", other: over.other ?? "Jupiter has 97 known moons.", supports: "a" }] }
      : system.startsWith("You are shown two") ? { same_measure: over.same ?? true, proves: "second" }
      : system.startsWith("You find") ? { checkable: true, finds: over.single ? [over.single] : [] } : { proves: "unclear" }));
    it("settles a comparison no single sentence makes", async () => {
      expect(await run({})).toMatchObject({ outcome: "a", proofs: [{ quote: "Saturn has 293 known moons.", also: "Jupiter has 97 known moons." }] });
    });
    it("needs both halves to be real, different, and have a number in", async () => {
      for (const other of ["Jupiter has 12 known moons in total.", "Saturn has 293 known moons.", "It also has rings."]) expect((await run({ other })).outcome).toBe("cant_settle");
    });
    it("needs the second look to say they measure the same thing", async () => {
      expect((await run({ same: false })).outcome).toBe("cant_settle");
      expect((await run({ compares: false })).outcome).toBe("cant_settle");
    });
  });
  it("leaves opinions alone", async () => {
    expect((await settle(arg, src, model({ checkable: false, finds: [] }, {}))).outcome).toBe("cant_settle");
  });
  it("survives rubbish from the model", async () => {
    expect((await settle(arg, src, async () => "sorry, no")).outcome).toBe("cant_settle");
    expect((await settle(arg, src, model({ checkable: true, finds: [{ source: 99, quote: 4 }, null] }, {}))).outcome).toBe("cant_settle");
  });
  it("won't use a site anyone can post to", async () => {
    expect((await settle(arg, [{ ...src[0], url: "https://reddit.com/r/a" }], model(find(line), { proves: "second" }))).outcome).toBe("cant_settle");
  });
});

it("nobody wins when sources disagree", () => {
  const p = (supports: Proof["supports"], url: string): Proof => ({ supports, url, title: "", quote: "" });
  expect(decide([p("neither", "https://en.wikipedia.org/a"), p("neither", "https://simple.wikipedia.org/a")]).outcome).toBe("cant_settle");
  expect(decide([p("a", "https://a.test"), p("b", "https://b.test")]).outcome).toBe("cant_settle");
  expect(decide([p("neither", "https://a.test")]).outcome).toBe("cant_settle");
  expect(decide([p("neither", "https://a.test"), p("neither", "https://b.test")]).outcome).toBe("both_wrong");
  expect(decide([p("neither", "https://en.wikipedia.org/a"), p("neither", "https://simple.wikipedia.org/a")]).outcome).toBe("cant_settle");
  expect(decide([p("a", "https://a.test"), p("a", "https://b.test")]).reason).toContain("2 separate sites");
});

it("lets three separate sites outvote one odd page, but nothing closer", () => {
  const p = (url: string, supports: Proof["supports"]): Proof => ({ url, title: "", quote: "x", supports });
  const three = [p("https://one.test/", "a"), p("https://two.test/", "a"), p("https://three.test/", "a")];
  expect(decide([...three, p("https://odd.test/", "b")])).toMatchObject({ outcome: "a", reason: "3 separate sites say so. One page disagreed." });
  expect(decide([...three.slice(1), p("https://odd.test/", "b")]).outcome).toBe("cant_settle");
  expect(decide([...three, p("https://odd.test/", "b"), p("https://odder.test/", "neither")]).outcome).toBe("cant_settle");
  expect(decide([...three.slice(0, 2), p("https://en.one.test/", "a"), p("https://odd.test/", "b")]).outcome).toBe("cant_settle"); // one.test twice
});

it("puts the best source first", () => {
  const p = (url: string): Proof => ({ url, title: "", quote: "x", supports: "a" });
  expect(decide([p("https://swords4sale.test/"), p("https://www.britannica.com/x"), p("https://www.gov.uk/x")]).proofs.map((x) => new URL(x.url).hostname)).toEqual(["www.gov.uk", "www.britannica.com", "swords4sale.test"]);
});
