import { expect, it } from "vitest";
import { deal } from "../src/speak";

it("never says the same thing twice running, goes through the lot before any comes round again, and sometimes says nothing", () => {
  for (const p of ["neighbour", "gym", "boss"] as const) {
    const all = Array.from({ length: 160 }, () => deal(p, false)), said = all.filter(Boolean);
    for (let i = 1; i < all.length; i++) if (all[i]) expect(all[i]).not.toBe(all[i - 1]);
    for (let i = 0; i < 160; i += 16) expect(new Set(all.slice(i, i + 16).filter(Boolean)).size).toBe(12);
    expect(said.length / all.length).toBeCloseTo(0.75, 1);
  }
});
