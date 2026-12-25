import { expect, it } from "vitest";
import { findClues } from "../shared/clues";

const arg = { question: "Which is further north, Glasgow or Copenhagen?", a: "Glasgow", b: "Copenhagen" };
const lines = ["Glasgow sits at a latitude of 55.86 degrees and gets plenty of rain.", "Copenhagen sits at a latitude of 55.68 degrees beside the sea.", "Copenhagen has colder winters than Glasgow, with regular snow on the ground.", "It’s actually a myth that Glasgow is further south than people think it is."];
const page = { url: "https://www.britannica.com/place/x", title: "x", text: lines.join("\n\n") + "\n\n" + "More about cities and the sea. ".repeat(6) };
const ask = (first: (line: string) => number, proves = "unclear") => async (system: string, user: string) =>
  system.includes("betting on who's right") ? JSON.stringify({ for_first: [{ source: 1, quote: lines[0] }, { source: 1, quote: lines[3] }, { source: 1, quote: "Made up by the AI, and not on any page at all." }], for_second: [{ source: 1, quote: lines[1] }, { source: 1, quote: lines[2] }] })
    : system.startsWith("You are shown one quote") ? JSON.stringify({ proves })
    : JSON.stringify({ about_it: true, first: first(user) });
const lean = (u: string) => (u.includes("Line: Glasgow") ? 70 : 35);

it("never gives two numbers to compare, anything made up, or anything that says it's a myth", async () => {
  for (const coin of [0.1, 0.9]) {
    const clues = (await findClues(arg, [page], ask(lean), coin)).map((c) => c.text);
    expect(clues).toContain(lines[2]);
    expect(clues.filter((c) => /\d/.test(c)).length).toBeLessThanOrEqual(1);
    expect(clues.join()).not.toMatch(/myth|Made up/);
  }
});

it("drops a clue that gives the game away, and one that says nothing", async () => {
  expect(await findClues(arg, [page], ask(() => 85, "first"))).toEqual([]);
  expect(await findClues(arg, [page], ask(() => 50))).toEqual([]);
});
