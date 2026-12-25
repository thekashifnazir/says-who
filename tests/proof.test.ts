import { describe, expect, it } from "vitest";
import { canBeProof, findOnPage, hearsay, ownerOf, plainText, relevantParts, onlyARange } from "../shared/proof.ts";

const page = `# Sharks

Sharks have been around for **hundreds of millions** of years, [appearing](https://x.test/a_(b)) in the fossil record before trees even existed.[1] They are fish.

It isn\u2019t the \u201Coldest\u201D fish. Can lightning strike twice in one place?`;
const shown = (quote: string, on = page) => { const f = findOnPage(quote, on); return f.ok ? f.quote : `NO: ${f.reason}`; };

describe("findOnPage", () => {
  it("finds a line through links, bold, citations and curly quotes", () => {
    const line = "Sharks have been around for hundreds of millions of years, appearing in the fossil record before trees even existed.";
    expect(shown(line)).toBe(line);
    expect(shown(`It isn't the "oldest" fish.`)).toBe("It isn\u2019t the \u201Coldest\u201D fish.");
  });

  it("always shows the whole sentence, so a line can't lose its 'not'", () => {
    const myth = "It is a common myth that Big Ben is the name of the tower. The tower is the Elizabeth Tower.";
    expect(shown("Big Ben is the name of the tower.", myth)).toBe("It is a common myth that Big Ben is the name of the tower.");
    expect(shown("It was invented in 1823", "Dr. Smith denies it was invented in 1823, or at all. Next.")).toBe("Dr. Smith denies it was invented in 1823, or at all.");
    expect(shown("It is roughly 1 to", "It is roughly 1 to 2.5 million. Next one.")).toBe("It is roughly 1 to 2.5 million.");
    expect(shown("temperature is 5 degrees outside", "The temperature is 5 degrees outside. Nice.")).toBe("The temperature is 5 degrees outside.");
  });

  it("shows the page's words and never the AI's additions", () => {
    const plain = "Sharks are older than all trees.";
    expect(shown("Sharks are [not] older than all trees.", plain)).toBe("NO: not on the page");
    expect(shown("Sharks are <never at all> older than all trees.", plain)).toBe("NO: not on the page");
    expect(shown(plain, "Sharks are [not] older than all trees.")).toBe("NO: not on the page");
    expect(shown("There are 106 times more of them", "There are 10\u2076 times more of them.")).toBe("NO: not on the page");
  });

  it.each([
    ["Sharks have been around for thousands of millions of years", "not on the page"],
    ["Sharks have been around ... before trees even existed", "has a gap in it"],
    ["before trees", "too short"],
    ["Can lightning strike twice in one place?", "is a question"],
    ["harks have been around for hundreds of millions", "not on the page"],
    ["Sharks have been around for hundreds of mill", "not on the page"],
  ])("refuses %s", (quote, reason) => expect(shown(quote)).toBe(`NO: ${reason}`));

  it("hands over the text either side", () => {
    const f = findOnPage("Big Ben is the name of the tower.", "Things people get wrong\nBig Ben is the name of the tower.\nIn fact it's the bell.");
    expect(f).toMatchObject({ around: "Things people get wrong [THE LINE] In fact it's the bell." });
  });
});

it("plainText keeps every word and drops the web formatting", () => {
  expect(plainText("An [octopus](https://b.test/a_(b)) has **three [hearts](https://b.test)**.[2]")).toBe("An octopus has three hearts.");
  expect(plainText("more than 33,500 feet \\[10,210 meters\\].")).toBe("more than 33,500 feet [10,210 meters].");
  expect(plainText("a snake_case_name and _this_ stay, 2 * 3 * 4 too")).toBe("a snake_case_name and this stay, 2 * 3 * 4 too");
});

it("refuses sites anyone can post to, and lookalikes stay separate", () => {
  for (const bad of ["https://www.reddit.com/r/x", "https://old.reddit.com/r/x", "https://me.blogspot.com/a", "https://me.github.io/", "nonsense"]) expect(canBeProof(bad)).toBe(false);
  expect(canBeProof("https://www.netflix.com/")).toBe(true);
});

it("knows when two pages belong to the same owner", () => {
  expect(ownerOf("https://en.wikipedia.org/a")).toBe(ownerOf("https://simple.wikipedia.org/a"));
  expect(ownerOf("https://news.bbc.co.uk/a")).toBe("bbc.co.uk");
  expect(ownerOf("https://a.co.uk")).not.toBe(ownerOf("https://b.co.uk"));
});

it("relevantParts stays inside its budget and keeps the useful bit", () => {
  const long = Array.from({ length: 400 }, (_, i) => `Filler line number ${i} about nothing in particular.`).join("\n") + "\nVenus takes longer to spin once than to orbit the Sun.";
  const out = relevantParts(long, "Is a day on Venus longer than its orbit?", 1000);
  expect(out.length).toBeLessThan(1100);
  expect(out).toContain("Venus takes longer");
});

it("reads a bullet with the line that introduces it", () => {
  const law = "Using a phone is illegal.\n\nThe law still applies to you if you’re:\n\n- stopped at traffic lights\n- queuing in traffic\n\nOther things.\n- not part of it";
  const found = findOnPage("The law still applies to you if you're: queuing in traffic", law);
  expect(found).toMatchObject({ ok: true, quote: "The law still applies to you if you’re: queuing in traffic" });
  expect(findOnPage("The law still applies to you if you're: not part of it", law).ok).toBe(false);
});

it("drops bare web addresses from what people see", () => {
  expect(plainText("It was sent in 1992. https://example.test/a_b?c=1 Next.")).toBe("It was sent in 1992. Next.");
});

it("knows a range that allows an answer isn't proof of it", () => {
  expect(onlyARange("Adults have between 206 and 213 bones.", "212")).toBe(true);
  expect(onlyARange("It weighs 1,000 to 2,000 kg.", "1,500 kg")).toBe(true);
  for (const [quote, claim] of [["Adults have between 206 and 213 bones.", "206"], ["Adults have 212 bones.", "212"], ["It ran from 1939 to 1945.", "The bell"], ["Between 206 and 213 bones.", "300"]]) expect(onlyARange(quote, claim)).toBe(false);
});

it("doesn't take hearsay for proof, but keeps lines that put it right", () => {
  for (const q of ["Most accounts credit Glasgow, Scotland, in the early 1970s.", "Marco Polo is widely credited with bringing pasta to Italy.", "Legend has it the sandwich was invented at a card table."]) expect(hearsay(q), q).toBe(true);
  for (const q of ["Panama hats are often attributed to Panama, but they come from Ecuador.", "It's often said that bulls hate red. They don't.", "The M6 is the longest motorway in Britain.", "Contrary to popular belief, no one has said this quote in Casablanca."]) expect(hearsay(q), q).toBe(false);
});

it("a page that says it isn't sure can't prove anything", () => {
  expect(hearsay("But while the specific origin of the dish cannot be proved with certainty, it is widely considered to be Glasgow.")).toBe(true);
  expect(hearsay("The exact date remains disputed, but not the place.")).toBe(true);
  expect(hearsay("Surprisingly, from a botanical point of view, bananas are considered berries.")).toBe(false);
});

it("keeps a bold word apart from the one stuck to it, but leaves a fancy first letter alone", () => {
  expect(plainText("Bulls are **not**triggered by red.")).toBe("Bulls are not triggered by red.");
  expect(plainText("**S**harks are older.")).toBe("Sharks are older.");
});
