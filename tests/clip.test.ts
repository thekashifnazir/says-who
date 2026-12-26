import { readFileSync } from "node:fs";
import { beforeEach, expect, it, vi } from "vitest";
import { hookFor, TIPS } from "../shared/remember";
import { ORDER, PEOPLE } from "../shared/people";
import { says } from "../shared/names";
import { crop, format, H, quickEnough, W, wrap } from "../src/clip";
import { tipFor } from "../src/Remember";

it("films in what an iPhone and WhatsApp can play, and a phone that can't has no button", () => {
  expect(format(() => true, true)).toMatch(/^video\/mp4;codecs="avc1/);
  expect(format((t) => t.includes("webm"), true)).toBeNull();
  expect(format((t) => t.includes("webm"), false)).toMatch(/^video\/webm/);
  expect(format(() => false, false)).toBeNull();
});
it("doesn't try on a slow phone, or before we know it's a quick one", () => {
  expect(quickEnough(60)).toBe(true);
  for (const [fps, cores, memory] of [[0, 8, 8], [30, 8, 8], [60, 2, 8], [60, 8, 2]] as const) expect(quickEnough(fps, cores, memory)).toBe(false);
});
it("takes the middle of any screen, without stretching it", () => {
  for (const [w, h] of [[360, 740], [844, 390], [1366, 768], [720, 1280]] as const) {
    const [x, y, cw, ch] = crop(w, h);
    expect(cw / ch).toBeCloseTo(W / H, 5);
    expect([x >= 0, y >= 0, x + cw <= w + 0.01, y + ch <= h + 0.01]).toEqual([true, true, true, true]);
  }
  const lines = wrap("Lovely to meet you, Bartholomew!", 12, (t) => t.length);
  expect(lines.join(" ")).toBe("Lovely to meet you, Bartholomew!");
  expect(lines.every((l) => l.length <= 12)).toBe(true);
});
it("never has the microphone in it, or goes anywhere by itself", () => {
  const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
  expect(read("clip.ts")).not.toMatch(/getUserMedia|fetch\(|useMutation|useAction|from "\.\/(listen|ears)"/);
  for (const f of ["listen.ts", "ears.ts"]) expect(read(f)).not.toMatch(/\bhub\b/);
});

const kept = new Map<string, string>();
beforeEach(() => { kept.clear(); vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } }); });
it("has something for every name, short, clean and in plain words", () => {
  for (const id of ORDER) for (const name of PEOPLE[id].names) {
    const hook = hookFor(name)!;
    expect(hook, name).toMatch(/^(Think of|Say) .+\.$|^Think of .+\?$/);
    expect(hook.length, hook).toBeLessThan(75);
    if (PEOPLE[id].sounds[name]) expect(hook).toContain(PEOPLE[id].sounds[name]);
    expect(says(name, hook) && name !== "Clive", hook).toBe(false); // it should send you to the name, not say it
  }
  expect(hookFor("Barbara")).toBeNull();
  for (const tip of TIPS) { expect(tip.length).toBeLessThan(150); expect(tip).not.toMatch(/—|'/); }
});
it("a new tip each game, and the same one if you come back", () => {
  const first = tipFor("AAAA");
  expect(tipFor("AAAA")).toBe(first);
  const all = [first, ...TIPS.slice(1).map((_, i) => tipFor(`GAME${i}`))];
  expect(new Set(all).size).toBe(TIPS.length);
  expect(tipFor("LAST")).toBe(first);
  kept.set([...kept.keys()][0]!, "{oops");
  expect(TIPS).toContain(tipFor("NEXT"));
});
