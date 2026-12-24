import { describe, expect, it } from "vitest";
import { canBeProof, checkQuote, relevantParts, tidyQuote } from "../convex/lib/proof.ts";

const page = `# Sharks\n\nSharks have been around for **hundreds of millions** of years, [appearing](https://x.test/a_(b)) in the fossil record before trees even existed.[1]\n\nIt isn\u2019t the \u201Coldest\u201D fish. Can lightning strike twice in one place?`;

describe("checkQuote", () => {
  it("finds a line through links, bold and curly quotes", () => {
    expect(checkQuote("Sharks have been around for hundreds of millions of years, appearing in the fossil record before trees even existed.", page).ok).toBe(true);
    expect(checkQuote(`It isn't the "oldest" fish.`, page).ok).toBe(true);
  });
  it.each([
    ["Sharks have been around for thousands of millions of years", "not on the page"],
    ["Sharks have been around ... before trees even existed", "has a gap in it"],
    ["before trees", "too short"],
    ["Can lightning strike twice in one place?", "is a question"],
    ["harks have been around for hundreds of millions", "cuts a word in half"],
    ["Sharks have been around for hundreds of mill", "cuts a word in half"],
  ])("refuses %s", (quote, reason) => {
    expect(checkQuote(quote, page)).toEqual({ ok: false, reason });
  });
});

describe("canBeProof", () => {
  it("refuses sites anyone can post to, and lookalikes stay separate", () => {
    expect(canBeProof("https://www.reddit.com/r/x")).toBe(false);
    expect(canBeProof("https://old.reddit.com/r/x")).toBe(false);
    expect(canBeProof("https://www.netflix.com/")).toBe(true);
    expect(canBeProof("nonsense")).toBe(false);
  });
});

it("relevantParts stays inside its budget and keeps the useful bit", () => {
  const long = Array.from({ length: 400 }, (_, i) => `Filler line number ${i} about nothing in particular.`).join("\n") + "\nVenus takes longer to spin once than to orbit the Sun.";
  const out = relevantParts(long, "Is a day on Venus longer than its orbit?", 1000);
  expect(out.length).toBeLessThan(1100);
  expect(out).toContain("Venus takes longer");
});

it("tidyQuote keeps the words and drops the web formatting", () => {
  expect(tidyQuote("An [octopus](https://b.test/a_(b)) has **three [hearts](https://b.test)**.[2]")).toBe("An octopus has three hearts.");
  expect(tidyQuote("more than 33,500 feet \\[10,210 meters\\].")).toBe("more than 33,500 feet [10,210 meters].");
  expect(tidyQuote("a snake_case_name stays")).toBe("a snake_case_name stays");
});
