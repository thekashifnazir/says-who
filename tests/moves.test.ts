import { describe, expect, it } from "vitest";
import { partnerZ, pats, plan, strolled } from "../src/studio/layout";
import { Restless, shuffle } from "../src/studio/moves";

const ALL = ["peer", "knock", "wave", "shake", "pace", "letterbox", "wander", "stamp", "watch"] as const;
const quiet = { closed: false, mood: "warm", talking: false, listening: false, reading: false, ending: null, partner: 0.2, room: { left: 0.3, right: 0.1, up: 0.1, lean: 1, across: 2 } } as const;

describe("waiting outside", () => {
  it("never does things in the same order twice, or the same thing twice running", () => {
    let was = shuffle(ALL, [], true);
    for (let i = 0; i < 500; i++) {
      const next = shuffle(ALL, was, false);
      expect([...next].sort()).toEqual([...ALL].sort());
      expect(next).not.toEqual(was);
      expect(next[0]).not.toBe(was.at(-1));
      was = next;
    }
  });
  it("starts with something you can't miss, inside two seconds", () => {
    for (let i = 0; i < 100; i++) expect(["peer", "knock", "wave"]).toContain(shuffle(ALL, [], true)[0]);
    const r = new Restless("neighbour"); let far = 0;
    for (let i = 0; i < 60; i++) { const m = r.step(1 / 30, { ...quiet, closed: true }); far = Math.max(far, m.rk); }
    expect(far).toBeGreaterThan(0.9); // a hand's up
  });
});

it("stops dead for an ending", () => {
  const r = new Restless("gym");
  for (let i = 0; i < 90; i++) r.step(1 / 30, quiet);
  const { raps: _, rap: __, ...rest } = r.step(1 / 30, { ...quiet, ending: "wrong" });
  expect(Object.values(rest).every((n) => n === 0)).toBe(true);
});

it("your partner stops for the gnome and still arrives on time", () => {
  for (const p of [plan(390, 844), plan(1366, 768)]) {
    const [from, to] = pats(p);
    expect(strolled(p, 0)).toBe(0);
    expect(partnerZ(strolled(p, 1))).toBeCloseTo(partnerZ(1), 9);
    expect(strolled(p, from)).toBeCloseTo(strolled(p, to), 9);
    for (let a = 0; a < 1; a += 0.01) expect(strolled(p, a + 0.01)).toBeGreaterThanOrEqual(strolled(p, a));
  }
});
