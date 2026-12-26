import { expect, it } from "vitest";
import { noteOf } from "../shared/clues";
import { BEGIN, guessName, LINES, NAMES, next, STEPS, WRONG, type Lesson } from "../src/lesson";

const walk = (...steps: (keyof typeof STEPS)[]) => steps.reduce<Lesson>((now, to) => { expect(STEPS[now.step].taps.map((t) => t.to)).toContain(to); return next(now, to); }, BEGIN);

it("gets there by tapping, whichever way you go, and never rumbles you", () => {
  const quick = walk("clue", "second", "calm", "guess"), blunt = walk("blunt", "clue", "second");
  expect(walk("clue", "second").eyebrows).toBe(1);
  expect(quick.eyebrows).toBe(0);
  expect(blunt.eyebrows).toBe(2);
  expect(next(blunt, "calm").eyebrows).toBe(1);
  expect(guessName(guessName(guessName(quick, "Kevin"), "Kenneth"), "Keith")).toMatchObject({ step: "right", tried: ["Kevin", "Kenneth"] });
});
it("teaches the clues the real game would give, and he doesn't say his name first", () => {
  expect(STEPS.guess.clues).toEqual([noteOf("letter", "Keith", "neighbour"), noteOf("rhyme", "Keith", "neighbour")]);
  for (const [id, { text }] of Object.entries(LINES)) expect(/keith/i.test(text), id).toBe(id === "keith");
  expect(NAMES.every((n) => n.startsWith("K"))).toBe(true);
  expect(Object.keys(WRONG)).toEqual(["Kevin", "Kenneth"]);
});
it("the partner only comes one way", () => {
  const at = (["hello", "blunt", "clue", "second", "calm", "guess", "right"] as const).map((s) => STEPS[s].partner);
  expect(at).toEqual([...at].sort((a, b) => a - b));
});
