import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { plan } from "../convex/lib/speech";
import { ordinary } from "../convex/lib/street";
import { COMMON, library } from "../eval/lines";
import { FIXED, lovely } from "../shared/met";
import { ORDER, PEOPLE } from "../shared/people";

it("your partner's lines are recorded whole, with every name of ours and the commonest forty", () => {
  const all = library("partner"), has = (x: string) => all.find((p) => p.text === x);
  expect(new Set(COMMON).size).toBe(40);
  for (const text of [...FIXED.map((l) => l.text), ...[...COMMON, ...ORDER.flatMap((p) => PEOPLE[p].names)].map(lovely)]) expect(plan(text, has), text).toEqual([{ got: has(text) }]);
  for (const { tag } of all) { expect(tag).toMatch(/^[a-z ,]+$/); expect(tag).not.toMatch(/\bclear/); }
});
it("only records names your partner would really say", () => {
  for (const name of COMMON) expect(ordinary(name)).toBe(name);
});
it("the lesson has your partner's voice too", () => {
  for (const id of ["met", "lovely", "lovely-kevin", "lovely-kenneth", "not-kevin", "not-kenneth"]) expect(existsSync(`public/learn/${id}.mp3`), id).toBe(true);
});
