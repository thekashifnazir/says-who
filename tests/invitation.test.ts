import { existsSync, readFileSync, statSync } from "node:fs";
import { expect, it } from "vitest";
import { PEOPLE } from "../shared/people";
import { cardUrl, invitation } from "../src/invitation";

const HOWS = ["right", "wrong", "caught", "silent"] as const, WHO = ["neighbour", "gym", "boss"] as const;
it("has a line for every ending and everybody, and none of them gives a name away", () => {
  for (const mine of [true, false]) for (const person of WHO) for (const how of HOWS) {
    const said = invitation({ person, how }, mine);
    expect(said).not.toMatch(/[{}]/); expect(said.length).toBeLessThan(140);
    for (const name of PEOPLE[person].names) expect(said).not.toMatch(new RegExp(`\\b${name}\\b`, "i"));
    expect(/\bhe\b|\bhis\b|\bhim\b/.test(said) && person === "boss").toBe(false);
  }
  expect(new Set(HOWS.map((how) => invitation({ person: "gym", how }))).size).toBe(4);
});
it("sends people to the card's own page on the live site", () => {
  expect(cardUrl("ABCDEFGH", { origin: "https://x.convex.site", hostname: "x.convex.site" } as Location)).toBe("https://x.convex.site/open/door/ABCDEFGH?card");
  expect(cardUrl("ABCDEFGH", { origin: "http://localhost:5173", hostname: "localhost" } as Location)).toBe("http://localhost:5173/");
});
it("has a picture for every ending, the right size, and small enough for a chat app", () => {
  for (const how of HOWS) {
    const file = `public/share/${how}.jpg`; expect(existsSync(file)).toBe(true); expect(statSync(file).size).toBeLessThan(200_000);
    const b = readFileSync(file); let i = 2; while (!(b[i] === 0xff && b[i + 1]! >= 0xc0 && b[i + 1]! <= 0xc3)) i += 2 + b.readUInt16BE(i + 2);
    expect([b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]).toEqual([1200, 630]);
  }
});
