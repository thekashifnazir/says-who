import { describe, expect, it } from "vitest";
import { about, findTruth, isQuoted, isSound } from "../shared/truth";
import { isInStory, namesSomebody, wrongWith, type Page } from "../shared/smalltalk";
import { FACTS, knownFact } from "../shared/facts";
import { READY_GUESTS } from "../shared/making";

const url = "https://en.wikipedia.org/wiki/Ferret";
const page: Page = { url, title: "Ferret", text: "# Ferret\n\nA group of ferrets is commonly known as a [business](https://x.test) of ferrets.[4]\n\nMany ferrets were killed in the war, which was very sad for everybody involved.\n\nNothing to do with anything, but long enough to be a paragraph." };
const quote = "A group of ferrets is commonly known as a business of ferrets.";
/** Claude finds these, and then says they're all good. */
const says = (...facts: object[]) => async (system: string) => (system.startsWith("You find") ? JSON.stringify({ facts }) : '{"good":[1,2,3]}');

describe("one true thing", () => {
  it("only reads the parts about it, and never the sad ones", () => {
    expect(about(page, "ferrets")).toBe(quote);
    expect(about(page, "opera")).toBe("");
  });
  it("comes back with where it's from", async () => {
    expect(await findTruth([page], "ferrets", says({ page: 1, quote, line: "A group of ferrets is known as a business." }))).toEqual({ text: "A group of ferrets is known as a business.", url, site: "en.wikipedia.org" });
  });
  it("is thrown out if the quote's not on the page, or the line says more than the quote", async () => {
    expect(isQuoted("A group of ferrets is called a parliament.", quote)).toBe(false);
    for (const f of [{ page: 1, quote: "Ferrets can all do backwards somersaults on request.", line: "Ferrets can all do backwards somersaults on request." }, { page: 1, quote, line: "A group of 40 ferrets is known as a business." }, { page: 2, quote, line: "A group of ferrets is known as a business." }])
      expect(await findTruth([page], "ferrets", says(f)), JSON.stringify(f)).toBeNull();
  });
  it("is thrown out if the second look doesn't like it", async () => {
    expect(await findTruth([page], "ferrets", async (s) => (s.startsWith("You find") ? JSON.stringify({ facts: [{ page: 1, quote, line: "A group of ferrets is known as a business." }] }) : '{"good":[]}'))).toBeNull();
  });
  it("only trusts the sites we chose", async () => {
    expect([url, "https://www.bbc.co.uk/x", "https://bbc.co.uk.evil.test/x", "http://www.bbc.co.uk/x", "nope"].map(isSound)).toEqual([true, true, false, false, false]);
    expect(await findTruth([{ ...page, url: "https://ferrets.test" }], "ferrets", says({ page: 1, quote, line: "A group of ferrets is known as a business." }))).toBeNull();
  });
});

describe("the ones we know already", () => {
  it.each(FACTS.map((f) => [f.text, f] as const))("%s", (text, f) => {
    expect(wrongWith(text)).toBeNull();
    expect(namesSomebody(text)).toBe(false);
    expect(isInStory(text, `${f.page.replaceAll("_", " ")} ${f.quote}`)).toBe(true);
  });
  it("cover the five who are always in", () => { for (const g of READY_GUESTS) expect(knownFact(g.look.love!), g.title).not.toBeNull(); });
  it("only match what they're really about", () => {
    expect(knownFact("Old trains")?.text).toContain("railway");
    expect(knownFact("racing pigeons")?.url).toBe("https://en.wikipedia.org/wiki/Homing_pigeon");
    for (const no of ["train robberies", "", "cat burglars", "taxidermy"]) expect(knownFact(no), no).toBeNull();
  });
});
