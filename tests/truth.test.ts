import { describe, expect, it } from "vitest";
import { about, findTruth, isQuoted, isSound } from "../shared/truth";
import { isInStory, namesSomebody, wrongWith, type Page } from "../shared/smalltalk";
import { pairUp, saysMore, wrongFact, wrongFib } from "../shared/twos";
import { FACTS, knownFact, knownQuiz } from "../shared/facts";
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
  it("can say who \"they\" are, from the rest of the paragraph", async () => {
    const both = { ...page, title: "Otter", text: "Sea otters live along the coast and float on their backs. They use stones to break open shellfish on their bellies." };
    expect(await findTruth([both], "otters", says({ page: 1, quote: "They use stones to break open shellfish on their bellies.", line: "Sea otters use stones to break open shellfish on their bellies." }))).toMatchObject({ text: "Sea otters use stones to break open shellfish on their bellies." });
  });
  it("keeps a second one back for the quiz, next to something that isn't true", async () => {
    const more = "Excited ferrets hop sideways and bump into nearby objects quite happily.", both = { ...page, text: `${page.text}\n\n${more}` }, fib = "Ferrets always queue for dinner in order of how tidy they are.";
    const facts = [{ page: 1, quote, line: "A group of ferrets is known as a business.", fib }, { page: 1, quote: more, line: "Excited ferrets hop sideways and bump into nearby objects.", fib }];
    expect(await findTruth([both], "ferrets", says(...facts))).toMatchObject({ text: "A group of ferrets is known as a business.", quiz: { fact: "Excited ferrets hop sideways and bump into nearby objects.", fib, url } });
    const picky = async (s: string) => (s.startsWith("You check a tiny quiz") ? '{"good":[]}' : await says(...facts)(s));
    expect(await findTruth([both], "ferrets", picky)).not.toHaveProperty("quiz");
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
  it.each(FACTS.filter((f) => f.quiz).map((f) => [f.quiz!.fact, f] as const))("quiz: %s", (fact, f) => {
    const { quote, fib } = f.quiz!, page = `${f.quote} ${quote} ${fact}`;
    expect(isInStory(fact, `${f.page.replaceAll("_", " ")} ${quote}`)).toBe(true);
    expect([wrongFact(fact), wrongFib(fib, page), saysMore(fact, f.text)]).toEqual([null, null, true]);
    expect(pairUp(fact, { url: knownFact(f.is.split(/[?|(]/)[0]!)?.url ?? "https://en.wikipedia.org", page }, fib)).not.toBeNull();
  });
  it("cover the five who are always in", () => { for (const g of READY_GUESTS) expect(knownFact(g.look.love!), g.title).not.toBeNull(); for (const g of READY_GUESTS) expect(knownQuiz(g.look.love!), g.title).not.toBeNull(); });
  it("only match what they're really about", () => {
    expect(knownFact("Old trains")?.text).toContain("railway");
    expect(knownFact("racing pigeons")?.url).toBe("https://en.wikipedia.org/wiki/Homing_pigeon");
    for (const no of ["train robberies", "", "cat burglars", "taxidermy"]) expect(knownFact(no), no).toBeNull();
  });
});
