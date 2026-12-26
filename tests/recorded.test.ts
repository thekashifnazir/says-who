import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { plan } from "../convex/lib/speech";
import { ordinary } from "../convex/lib/street";
import { COMMON, library, READY_VOICES } from "../eval/lines";
import type { CastId } from "../shared/cast";
import { FIXED, lovely } from "../shared/met";
import { ORDER, PEOPLE } from "../shared/people";
import { READY_GUESTS } from "../shared/readyguests";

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
it("the five who are always ready can say hello without anything being made", () => {
  expect(new Set(READY_VOICES).size).toBe(READY_GUESTS.length);
  for (const g of READY_GUESTS) { const all = library(g.voice as CastId), has = (x: string) => all.find((p) => p.text === x); for (const l of [...g.openers, ...g.hellos]) expect(plan(l, has).every((p) => "got" in p), l).toBe(true); }
});

it("the little noises they make while they think are all there", () => { for (const p of ["neighbour", "gym", "boss"]) for (const n of [...Array(12).keys(), "long0", "long1", "long2"]) expect(existsSync(`public/ums/${p}-${n}.mp3`), `${p} ${n}`).toBe(true); });
