import { expect, it } from "vitest";
import { strikes, wrongName } from "../shared/strikes.ts";
import type { Answer, Asked } from "../shared/brain.ts";

const known = (w: string) => ["Clive", "Martin", "Keith", "Dave"].includes(w);
const go = (said: string, was = 0, more: Partial<Answer> = {}, person: Asked["person"] = "neighbour") => strikes({ person, name: "Keith", said, suspicion: was, lines: [{ who: "them", text: "Only me!", mood: "warm" }], smalltalk: [], worn: [] } as Asked, { text: "Hm.", mood: "warm", suspicion: was, slipped: false, trick: "", ...more }, known).suspicion;
it("asking his name's a strike, and so's getting it wrong, even said as a hello", () => { for (const s of ["What's your name?", "Is it Clive?", "Hi, Clive.", "Martin?", "Thanks, Dave!"]) expect(go(s), s).toBe(1); });
it("a clever question, a chat or an ordinary capital isn't", () => { for (const s of ["What does it say on your parcel?", "How's your day been?", "Is it Christmas?", "Is it Keith?", "Lovely."]) expect(go(s), s).toBe(0); });
it("question after question only counts at the harder doors", () => { expect(go("What's on your mug?", 0, { suspicion: 1, text: "A big K. That's 3 questions in a row. Is this a survey?" })).toBe(0); expect(go("What's on your mug?", 0, { suspicion: 1 }, "boss")).toBe(1); });
it("the third says it's over, and the paper still takes one away", () => { expect(go("Is it Clive?", 2)).toBe(3); expect(go("Nine kittens!", 2, { suspicion: 1 })).toBe(1); });
it("the right name's never a wrong one", () => expect(wrongName("Is it Keith?", "Keith", known)).toBeNull());
it("notices he's been called the wrong thing, and doesn't dawdle when you're right", () => {
  const say = (said: string, more: Partial<Answer>) => strikes({ person: "neighbour", name: "Keith", said, suspicion: 0, lines: [{ who: "them", text: "Only me!", mood: "warm" }], smalltalk: [], worn: [] } as Asked, { text: "Hello! You're nearly right.", mood: "warm", suspicion: 0, slipped: false, trick: "chat", ...more }, known);
  expect(say("Hi, Clive.", {}).text).toMatch(/Clive/); expect(say("Hi, Clive.", {}).text).not.toMatch(/nearly/);
  expect(say("Is it Keith?", { text: "Yes! Keith. Snow's up to my knees.", slipped: true, gap: { by: "you" } })).toMatchObject({ text: "Yes! Keith.", mood: "delighted" });
});
it("a wrong name that fits every clue isn't a strike: it gets the opening letters", () => {
  const say = (said: string, clues: string[]) => strikes({ person: "boss", name: "Parveen", said, suspicion: 0, clues, lines: [{ who: "them", text: "Good evening.", mood: "warm" }], smalltalk: [], worn: [] } as unknown as Asked, { text: "No.", mood: "suspicious", suspicion: 1, slipped: false, trick: "guess" }, (w) => ["Pauline", "Martin"].includes(w));
  const had = ["Ends with N", "Starts with P", "7 letters"];
  expect(say("Pauline,", had)).toMatchObject({ suspicion: 0, clue: "Starts with Par" }); expect(say("Pauline,", had).text).toContain("Par...");
  expect(say("Martin?", had).suspicion).toBe(1); expect(say("Pauline?", ["Starts with P"]).suspicion).toBe(1); // one clue's only a stab in the dark
});
