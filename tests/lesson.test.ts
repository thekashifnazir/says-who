import { expect, it } from "vitest";
import { noteOf } from "../shared/clues";
import { BLUNT, hasRoute } from "../shared/tricks";
import { BEGIN, canTalk, guessName, hears, howFar, LINES, lineOf, NAMES, next, STEPS, TO_ASK, WAY, WRONG, type Lesson } from "../src/lesson";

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
  const at = (["hello", "blunt", "clue", "blunter", "second", "calm", "guess", "right"] as const).map((s) => STEPS[s].partner);
  expect(at).toEqual([...at].sort((a, b) => a - b));
});

const clue = next(BEGIN, "clue"), after = (now: Lesson, ...said: string[]) => said.reduce(hears, now);
it("counts anything near enough, in your own words", () => {
  for (const said of ["What's on that parcel?", "um what does it say on the label", "Who's that box addressed to?", "What is written on your package?", "What's the name on your parcel?", "What does your mug say?", "whats it say on the parcel"]) expect(after(BEGIN, said), said).toMatchObject({ step: "clue", said, eyebrows: 0, missed: 0 });
  for (const said of ["What does your coach shout?", "What do they yell when you're offside?", "What does your mum call you?", "what did the bin men shout", "What do they shout at football?"]) expect(after(clue, said), said).toMatchObject({ step: "second", said });
});
it("asking his name gets what it gets in the real game, and still never rumbles you", () => {
  for (const said of ["What's your name?", "Who are you?", "I've forgotten your name"]) { expect(after(BEGIN, said), said).toMatchObject({ step: "blunt", eyebrows: 1 }); expect(after(clue, said), said).toMatchObject({ step: "blunter", eyebrows: 1 }); }
  const worst = after(BEGIN, "What's your name?", "What's your name?", "What's your name?", "What's your name?", "What's your name?", "What's your name?", "What's your name?");
  expect(worst.eyebrows).toBeLessThan(3); expect(worst.step).toBe("second");
});
it("nudges you once, then carries on whatever you say", () => {
  const once = after(BEGIN, "Lovely weather tonight");
  expect(once).toMatchObject({ step: "hello", missed: 1 }); expect(lineOf(once)).toBe("eh"); expect(once.nudge).toContain("parcel");
  expect(after(once, "What's on your parcel?")).toMatchObject({ step: "clue", missed: 0 });
  const twice = after(once, "Banana"); expect(twice).toMatchObject({ step: "clue", missed: 0 }); expect(twice.nudge).toContain("Let’s say"); expect(lineOf(twice)).toBe("parcel");
  expect(next(twice, "second").nudge).toBeUndefined();
  expect(after(BEGIN, "What does your coach shout?").nudge).toMatch(/^Good one/);
  expect(after(clue, "What's on the parcel?").nudge).toMatch(/^You’ve had/);
  expect(after(clue, "Hm", "Hm").step).toBe("second");
});
it("tapping always works, wherever talking does, and the dots only go forward", () => {
  for (const [step, { taps }] of Object.entries(STEPS)) if (canTalk(step as Lesson["step"])) expect(taps.length).toBeGreaterThan(0);
  expect(WAY.map(howFar)).toEqual([1, 2, 3, 4, 5, 6]); expect(howFar("blunter")).toBe(2);
});
it("the things to ask would work in the real game", () => { for (const q of TO_ASK) { const plain = q.replace(/’/g, "'"); expect(BLUNT.test(plain), q).toBe(false); expect(hasRoute(plain), q).toBe(true); } });
