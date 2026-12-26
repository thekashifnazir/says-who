import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { noteOf } from "../shared/clues";
import { BLUNT, hasRoute } from "../shared/tricks";
import { ask, BEGIN, canTalk, cluesOf, examples, guessName, hears, LINES, lineOf, NAMES, PARTNER, press, PRESS, tipOf, type Lesson, type Step } from "../src/lesson";

const asking = press(press(BEGIN)), clue = ask(asking, "parcel"), said = (now: Lesson, ...words: string[]) => words.reduce(hears, now);
const WAY: Step[] = ["door", "coming", "ask", "more", "calm", "know", "guess", "right"];

it("gets there in eight presses, whichever you ask first", () => {
  for (const [a, b] of [["parcel", "coach"], ["coach", "parcel"]] as const) {
    const second = ask(ask(asking, a), b); expect(second).toMatchObject({ step: "calm", eyebrows: 1 }); expect(lineOf(second)).toBe(`${b}-why`);
    const calm = press(second); expect(calm).toMatchObject({ step: "know", eyebrows: 0 });
    expect(guessName(guessName(press(calm), "Kevin"), "Keith")).toMatchObject({ step: "right", tried: ["Kevin"] });
  }
});
it("says one thing at a time, in about ten words", () => {
  const all: Lesson[] = [BEGIN, press(BEGIN), asking, { ...asking, blunt: true }, clue, ask(asking, "coach"), { ...clue, blunt: true }, ask(clue, "coach"), press(ask(clue, "coach")), press(press(ask(clue, "coach"))), guessName(press(press(ask(clue, "coach"))), "Kevin"), said(asking, "Hm"), said(asking, "Hm", "Hm"), said(clue, "Hm")];
  for (const now of all) expect(tipOf(now).split(/\s+/).length, tipOf(now)).toBeLessThanOrEqual(13);
});
it("teaches the clues the real game would give, and he doesn't say his name first", () => {
  expect(cluesOf(ask(clue, "coach"))).toEqual([noteOf("letter", "Keith", "neighbour"), noteOf("rhyme", "Keith", "neighbour")]);
  for (const [id, { text }] of Object.entries(LINES)) expect(/keith/i.test(text), id).toBe(id === "keith");
  expect(NAMES.every((n) => n.startsWith("K"))).toBe(true);
});
it("everything he says has been recorded", () => { for (const id of Object.keys(LINES)) expect(existsSync(`public/learn/${id}.mp3`), id).toBe(true); });
it("your partner only comes one way", () => { const at = WAY.map((s) => PARTNER[s]); expect(at).toEqual([...at].sort((a, b) => a - b)); });
it("there's always something to press", () => { for (const step of WAY) if (step !== "right" && step !== "know") expect(canTalk(step) || step in PRESS, step).toBe(true); });
it("the examples would work in the real game", () => { for (const { say } of [...examples(asking), ...examples(clue)]) { const plain = say.replace(/’/g, "'"); expect(BLUNT.test(plain), say).toBe(false); expect(hasRoute(plain), say).toBe(true); } expect(examples(clue).map((e) => e.way)).toEqual(["coach"]); });

describe("in your own words", () => {
  it("counts anything near enough", () => {
    for (const w of ["What's on that parcel?", "um what does it say on the label", "Who's that box addressed to?", "What is written on your package?", "What's the name on your parcel?", "What does your mug say?", "whats it say on the parcel"]) expect(said(asking, w), w).toMatchObject({ step: "more", asked: ["parcel"], eyebrows: 0, missed: 0 });
    for (const w of ["What does your coach shout?", "What do they yell when you're offside?", "What does your mum call you?", "what did the bin men shout", "What do they shout at football?"]) { expect(said(clue, w), w).toMatchObject({ step: "calm" }); expect(said(asking, w), w).toMatchObject({ step: "more", asked: ["coach"] }); }
  });
  it("asking his name gets what it gets in the real game, and never rumbles you", () => {
    for (const w of ["What's your name?", "Who are you?", "I've forgotten your name"]) for (const from of [asking, clue]) { const now = said(from, w); expect(now, w).toMatchObject({ step: from.step, eyebrows: 1, blunt: true }); expect(lineOf(now)).toBe("blunt"); expect(tipOf(now)).toMatch(/^Too blunt/); }
    let worst = asking; for (let i = 0; i < 9; i++) { worst = said(worst, "What's your name?"); expect(worst.eyebrows).toBeLessThan(3); } expect(worst.step).toBe("calm");
  });
  it("nudges you once, then carries on whatever you say", () => {
    const once = said(asking, "Lovely weather tonight"); expect(once).toMatchObject({ step: "ask", missed: 1 }); expect(lineOf(once)).toBe("eh"); expect(tipOf(once)).toContain("parcel");
    expect(said(once, "What's on your parcel?")).toMatchObject({ step: "more", missed: 0 });
    const twice = said(once, "Banana"); expect(twice).toMatchObject({ step: "more", missed: 0 }); expect(tipOf(twice)).toContain("Let’s say"); expect(lineOf(twice)).toBe("parcel");
    expect(ask(twice, "coach").nudge).toBeUndefined(); expect(said(clue, "What's on the parcel?").missed).toBe(1); expect(said(clue, "Hm", "Hm").step).toBe("calm");
  });
  it("hears his name however it's said", () => {
    const here = press(press(ask(clue, "coach"))); expect(here.step).toBe("guess");
    for (const w of ["This is Keith", "keith!", "This is my neighbour, Keef"]) expect(said(here, w).step, w).toBe("right");
    expect(said(here, "It's Kevin").tried).toEqual(["Kevin"]); expect(said(here, "Kenneth?").tried).toEqual(["Kenneth"]);
    expect(said(here, "Dave")).toMatchObject({ step: "guess", tried: [] }); expect(tipOf(said(here, "Dave"))).toContain("Didn’t catch");
  });
});
