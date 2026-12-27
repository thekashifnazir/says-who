import { appendFileSync } from "node:fs";
import { expect, it } from "vitest";
import { FIRST_NAMES } from "../shared/smalltalk.ts";
import { answer, type Asked } from "../shared/brain.ts";
import { fitsClues } from "../shared/brain.ts";
import { ORDER, PEOPLE } from "../shared/people.ts";
import { strikes } from "../shared/strikes.ts";
import { ideas } from "../src/ideas.ts";
import type { Clue } from "../shared/ready.ts";

/** Whole rounds, start to finish, by four sorts of player. No AI: it's his ready-written lines, so it's the rules being tested. */
const all = [...new Set([...FIRST_NAMES].map((n) => n[0]!.toUpperCase() + n.slice(1)).concat(ORDER.flatMap((p) => PEOPLE[p].names)))];
const known = (w: string) => all.includes(w);
type Style = "taps hints" | "asks, then guesses" | "blurts it out" | "only chats";
async function round(person: (typeof ORDER)[number], name: string, opening: string, style: Style) {
  let lines: Asked["lines"] = [{ who: "them", text: opening, mood: "warm" }], suspicion = 0, clues: string[] = [], nothing = 0, top = 0;
  const paper = "Nine kittens found in a shed have all got new homes";
  for (let go = 1; go <= 14; go++) {
    const hint = ideas({ person, lines, suspicion, clues, paper: { text: paper } } as never).find((i) => i.ask)!.ask!.replace(/’/g, "'");
    const had = clues.flatMap((c): Clue[] => /^Starts with \w$/.test(c) ? ["letter"] : /^Starts/.test(c) ? ["start"] : /letters$/.test(c) ? ["count"] : /^Ends/.test(c) ? ["last"] : []);
    const fits = all.filter((n) => fitsClues(n, had, name) && !lines.some((l) => l.text.includes(n)));
    const said = style === "only chats" ? ["How's your day been?", "Lovely snow tonight.", "What's in the paper today?"][go % 3]!
      : style === "blurts it out" ? (go % 2 ? "What's your name?" : `Is it ${fits[(go * 7) % fits.length]}?`)
      : style === "asks, then guesses" && clues.length >= 3 && go % 2 === 0 ? `Is it ${fits[(go * 5) % fits.length]}?` : hint;
    const input = { person, name, said, suspicion, clues, lines, smalltalk: [], worn: [], paper } as unknown as Asked;
    const got = strikes(input, await answer(input, async () => null as never), known);
    if (got.clue && !clues.includes(got.clue)) clues = [...clues, got.clue]; else if (said === hint && !/paper|day/.test(said)) nothing++;
    lines = [...lines, { who: "you", text: said } as never, { who: "them", text: got.text, mood: got.mood } as never]; suspicion = got.suspicion; top = Math.max(top, suspicion);
    if (suspicion >= 3) return { end: "three strikes", go, clues: clues.length, nothing, top };
    if (got.slipped) return { end: "got it", go, clues: clues.length, nothing, top };
  }
  return { end: "ran out", go: 14, clues: clues.length, nothing, top };
}
it("somebody can win, somebody can lose, and which depends on how you play", async () => {
  const O = process.env.OUT; 
  for (const person of ORDER) for (const style of ["taps hints", "asks, then guesses", "blurts it out", "only chats"] as Style[]) {
    const rs: Awaited<ReturnType<typeof round>>[] = []; for (const name of PEOPLE[person].names) for (const o of PEOPLE[person].openers.slice(0, 4)) rs.push(await round(person, name, o, style));
    const share = (e: string) => Math.round(100 * rs.filter((r) => r.end === e).length / rs.length), mean = (f: (r: (typeof rs)[0]) => number) => (rs.reduce((n, r) => n + f(r), 0) / rs.length).toFixed(1);
    if (O) appendFileSync(O, `${person.padEnd(10)} ${style.padEnd(20)} n=${rs.length} got it ${share("got it")}%  strikes-out ${share("three strikes")}%  ran out ${share("ran out")}%  goes ${mean((r) => r.go)}  clues ${mean((r) => r.clues)}  empty hints ${mean((r) => r.nothing)}  worst strikes ${mean((r) => r.top)}\n`);
    if (style === "blurts it out") expect(share("three strikes"), person).toBe(100);
    if (style === "only chats") { expect(share("got it"), person).toBe(0); expect(share("three strikes"), person).toBe(0); }
    if (style === "asks, then guesses") expect(share("got it"), person).toBeGreaterThan(85);
  }
}, 60_000); // about 700 rounds, and some machines are slow
