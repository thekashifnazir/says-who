import { describe, expect, it } from "vitest";
import type { Line, PersonId } from "../shared/game";
import { guess } from "../shared/tricks";
import { ideas, subject } from "../src/ideas";

const you = (...said: string[]): Line[] => said.map((text) => ({ who: "you", text }));
const at = (o: Partial<Parameters<typeof ideas>[0]> = {}) => ideas({ person: "neighbour", lines: [], suspicion: 0, ...o });
const paper = { text: "A rescue cat with nine kittens has found homes just in time for Christmas.", site: "bbc.co.uk" };

describe("ideas", () => {
  it("go in order, and move on once one's been used", () => {
    expect(at().filter((i) => i.idea).map((i) => i.way)).toEqual(["written", "shouted", "reason"]);
    expect(at()[0]!.ask).toBe("What does it say on your parcel?"); // always the first thing anybody's told to try
    expect(at({ lines: you("What does it say on your parcel?") }).find((i) => i.idea)!.way).toBe("shouted");
    expect(at({ lines: you("What's on your mug?", "What did your coach shout?") }).find((i) => i.idea)!.way).toBe("reason");
  });
  it("only say to guess once there's something to go on", () => {
    expect(at().some((i) => i.way === "guess")).toBe(false);
    const all = at({ lines: you("What's on your mug?", "What did your coach shout?", "What shall I save your number under?"), clues: ["Starts with K", "5 letters"] });
    expect(all[1]).toMatchObject({ way: "guess", idea: "Got a letter? Have a guess." });
    expect(at({ clues: ["5 letters"] }).some((i) => i.way === "guess")).toBe(false); // one clue isn't enough to go on
    expect(at({ clues: ["5 letters", "Ends with H"] }).find((i) => i.way === "guess")!.idea).toBe("Got a clue? Have a guess.");
  });
  it("don't suggest something they've already asked about, while there's anything else", () => {
    expect(at({ lines: you("What does it say on your parcel?") }).find((i) => i.way === "written")!.such).not.toContain("parcel");
  });
  it("say to chat when there's trouble, and stop once they have", () => {
    expect(at({ suspicion: 1, paper })[0]).toMatchObject({ way: "calm", such: "It’s a rescue cat" });
    expect(at({ wondering: true, paper, person: "boss" })[0]!.idea).toBe("She’s wondering. Chat about the paper.");
    expect(at({ wondering: true, paper: null })[0]!.idea).toBe("He’s wondering. Chat about his day.");
    expect(at({ suspicion: 1, paper, lines: you("Did you see the kittens?") })[0]!.way).not.toBe("calm");
  });
  it("start sentences that count as clever once they're finished", () => {
    const ends = { written: "mug?", shouted: "you scored?", reason: "put?" } as const;
    for (const person of ["neighbour", "gym", "boss"] as PersonId[]) for (const i of at({ person }).filter((x) => x.start)) expect(guess((i.start + ends[i.way as "written"]).replace(/’/g, "'")).kind, i.start).toBe("trick");
  });
});
it("says what the story's about, or nothing", () => {
  expect(subject("The world's oldest tortoise has had a birthday.")).toBe("the world's oldest tortoise");
  expect(subject("Scientists have taught a crow to count.")).toBe("");
  expect(subject("A man who lives in a shed has won a prize.")).toBe("");
});
it("once he's let his name out, the first idea is to use it", () => {
  const first = ideas({ person: "boss", lines: [], suspicion: 1, heard: "Leila" })[0]!;
  expect(first).toMatchObject({ way: "got", idea: "You’ve got her name!", such: "Introduce her." });
});
