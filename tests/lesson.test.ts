import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { noteOf } from "../shared/clues";
import { BLUNT, hasRoute } from "../shared/tricks";
import { AIM, ask, BEGIN, canTalk, cluesOf, EXAMPLE, guessName, hears, LINES, lineOf, PARTNER, press, tipOf, WHY, type Lesson, type Step } from "../src/lesson";

const asking = press(BEGIN), clue = ask(asking, "parcel"), here = press(clue), said = (now: Lesson, ...words: string[]) => words.reduce(hears, now);

it("is one question, one clue and his name", () => {
  expect(asking.step).toBe("ask"); expect(clue).toMatchObject({ step: "clue", asked: "parcel" }); expect(here.step).toBe("guess");
  expect(guessName(here, "Keith").step).toBe("right"); expect(guessName(guessName(here, "Dave"), "Keith")).toMatchObject({ step: "right", tried: ["Dave"] });
});
it("starts with what you're after, then how to talk, and nothing's long", () => {
  expect(tipOf(BEGIN)).toBe(AIM); expect(AIM).toMatch(/^Find out your neighbour’s name, without asking/); expect(tipOf(asking)).toMatch(/^Hold the button and talk/); expect(tipOf(here)).toMatch(/^Hold the button and say his name/);
  for (const line of [AIM, WHY, ...[asking, said(asking, "What's your name?"), said(asking, "Hm"), said(asking, "Hm", "Hm"), clue, here, guessName(here, "Dave"), guessName(here, "Kevin"), said(here, "Steve"), guessName(here, "Keith")].map(tipOf)]) expect(line.split(/\s+/).length, line).toBeLessThanOrEqual(12);
});
it("teaches the clues the real game would give, and he doesn't say his name first", () => {
  expect(cluesOf(clue)[0]!.startsWith(noteOf("start", "Keith", "neighbour")!)).toBe(true); expect(cluesOf(ask(asking, "coach"))).toEqual([noteOf("rhyme", "Keith", "neighbour")]);
  for (const [id, { text }] of Object.entries(LINES)) expect(/keith/i.test(text), id).toBe(id === "keith");
});
it("everything they say has been recorded", () => { for (const id of [...Object.keys(LINES), "met", "lovely", "lovely-dave", "lovely-kevin", "lovely-kenneth"]) expect(existsSync(`public/learn/${id}.mp3`), id).toBe(true); });
it("your partner only comes one way", () => { const at = (["door", "ask", "clue", "guess", "right"] as Step[]).map((s) => PARTNER[s]); expect(at).toEqual([...at].sort((a, b) => a - b)); });
it("the example would work in the real game", () => { const plain = EXAMPLE.replace(/’/g, "'"); expect(BLUNT.test(plain)).toBe(false); expect(hasRoute(plain)).toBe(true); expect(said(asking, plain)).toEqual(clue); });

describe("in your own words", () => {
  it("counts anything near enough", () => {
    for (const w of ["What's on that parcel?", "um what does it say on the label", "Who's that box addressed to?", "What is written on your package?", "What's the name on your parcel?", "What does your mug say?", "whats it say on the parcel"]) expect(said(asking, w), w).toMatchObject({ step: "clue", asked: "parcel", eyebrows: 0 });
    for (const w of ["What does your coach shout?", "What do they yell when you're offside?", "What does your mum call you?", "what did the bin men shout", "What do they shout at football?"]) expect(said(asking, w), w).toMatchObject({ step: "clue", asked: "coach" });
  });
  it("asking his name outright gets one eyebrow, and what to do instead", () => {
    for (const w of ["What's your name?", "Who are you?", "I've forgotten your name"]) { const now = said(asking, w); expect(now, w).toMatchObject({ step: "ask", eyebrows: 1, blunt: true }); expect(lineOf(now)).toBe("blunt"); expect(tipOf(now)).toMatch(/^Too direct/); expect(said(now, "What's on your parcel?")).toMatchObject({ step: "clue", eyebrows: 0 }); }
    expect(said(asking, "What's your name?", "What's your name?").step).toBe("clue");
  });
  it("nudges you once, then carries on whatever you say", () => {
    const once = said(asking, "Lovely weather tonight"); expect(once.step).toBe("ask"); expect(lineOf(once)).toBe("eh"); expect(tipOf(once)).toContain("parcel"); expect(tipOf(said(once, "What's your name?"))).toMatch(/^Too direct/);
    const twice = said(once, "Banana"); expect(twice.step).toBe("clue"); expect(tipOf(twice)).toContain("The parcel says"); expect(lineOf(twice)).toBe("parcel"); expect(tipOf(press(twice))).toMatch(/^Hold the button/);
  });
  it("hears his name however it's said, and the good guesses that aren't", () => {
    for (const w of ["This is Keith", "keith!", "This is my neighbour, Keef"]) expect(said(here, w).step, w).toBe("right");
    for (const [w, n] of [["It's Kevin", "Kevin"], ["Kenneth?", "Kenneth"], ["This is Dave", "Dave"]] as const) expect(said(here, w).tried).toEqual([n]);
    expect(said(here, "Steve")).toMatchObject({ step: "guess", tried: [] }); expect(tipOf(said(here, "Steve"))).toContain("Didn’t catch");
    expect(canTalk("clue")).toBe(false);
  });
});
