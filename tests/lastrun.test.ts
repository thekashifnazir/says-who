import { expect, it } from "vitest";
import { answer, type Asked } from "../shared/brain.ts";
import { REAL } from "../shared/real.ts";
import { ideas } from "../src/ideas.ts";

/** A real player's round with the boss, 26 December: these four questions got them nothing new. */
const had = ["Ends with N", "Starts with P", "7 letters", "Sounds a bit like machine"];
const ask = (said: string, clues: string[]) => answer({ person: "boss", name: "Parveen", said, suspicion: 0, clues, lines: [{ who: "them", text: "Good evening.", mood: "warm" }], smalltalk: [], worn: [], paper: null } as unknown as Asked, async () => null as never);
it("how many vowels gets the vowels", async () => expect(await ask("How many vowels does your name have in it?", had.slice(0, 2))).toMatchObject({ clue: "Three vowels", suspicion: 0 }));
it("a question whose clue they've had gets another one", async () => {
  for (const q of ["Is your name short for anything?", "What do people get your name wrong as?", "What's your Wi-Fi called?"]) expect((await ask(q, had)).clue, q).toBe("Three vowels");
  expect((await ask("Are there any other consonants?", had)).clue).toBe("Starts with Par");
});
it("the answer's about what you asked, then the clue", async () => {
  for (const r of REAL) { const a = await ask(r.ask, had); expect(a.text, r.ask).toContain(r.lead.replace(/\.$/, "")); expect(a.text, r.ask).toContain("three vowels"); }
});
it("hints don't send you after something you've had", () => {
  const all = ideas({ person: "boss", lines: [{ who: "them", text: "Good evening.", mood: "warm" }, { who: "you", text: "What does your badge say?" }], suspicion: 0, clues: ["Ends with N", "Starts with P"], paper: null } as never).map((i) => i.ask);
  expect(all.indexOf("What's your wifi called?")).toBeGreaterThan(all.indexOf("What do people get your name wrong as?"));
});
it("the first clue's never only how long it is", async () => {
  for (const [person, name] of [["boss", "Siobhan"], ["boss", "Parveen"], ["neighbour", "James"], ["neighbour", "Colin"], ["gym", "Marcus"]] as const) for (const q of ["What does it say on your parcel?", "What does your badge say?", "What does it say on your mug?", "What shall I save your number under?"]) for (const first of ["Good evening.", "Only me!", "Hello, you!"]) {
    const a = await answer({ person, name, said: q, suspicion: 0, clues: [], lines: [{ who: "them", text: first, mood: "warm" }], smalltalk: [], worn: [], paper: null } as unknown as Asked, async () => null as never);
    if (a.clue) expect(a.clue, `${name}: ${q} ${a.text}`).not.toMatch(/letters|vowels|syllable/);
  }
});
it("telling him something's only chat, even if the AI thinks it's a trick", async () => {
  const tricked = async () => JSON.stringify({ kind: "trick", trick: "other", quality: 3, form: "read", mine: "yes", whose: "his", where: "my name is painted on the gutter, {name}", text: "Ooh, gutters. Mine's been dripping since October.", plain: "Ooh, gutters. I know that feeling." });
  for (const said of ["I've been trying to fix my gutter all week.", "I burnt the sprouts again.", "It's lovely out tonight."]) { const a = await answer({ person: "neighbour", name: "Vikram", said, suspicion: 0, clues: ["Ends with M"], lines: [{ who: "them", text: "Evening!", mood: "warm" }], smalltalk: [], worn: [], paper: null } as unknown as Asked, tricked as never); expect(a.clue, `${said} ${a.text}`).toBeUndefined(); expect(a.text).toMatch(/gutter/i); }
});
