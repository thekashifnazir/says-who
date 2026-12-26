import { expect, it } from "vitest";
import { api } from "../convex/_generated/api";
import { ALL_FRONTS, FRONTS, nextFront } from "../shared/fronts";
import type { PersonId } from "../shared/game";
import { DRAW } from "../src/cardmore";
import { sam, start } from "./helpers";

const PEOPLE = ["neighbour", "gym", "boss"] as const;

it("has a picture for every card, however it ends", () => {
  expect(ALL_FRONTS).toBe(15);
  for (const person of PEOPLE) {
    expect(DRAW[person]).toHaveLength(FRONTS[person].length);
    expect(new Set(FRONTS[person].map((f) => f.title)).size).toBe(FRONTS[person].length);
  }
  // A pretend canvas that only listens. Every number it's given has to be one.
  for (const person of PEOPLE) for (const draw of DRAW[person]) for (const how of ["right", "wrong", "caught", "silent"] as const) {
    let strokes = 0;
    const c = new Proxy({}, { get: () => (...args: unknown[]) => { strokes++; for (const a of args) if (typeof a === "number") expect(Number.isFinite(a)).toBe(true); }, set: () => true });
    draw(c as CanvasRenderingContext2D, how);
    expect(strokes).toBeGreaterThan(100);
  }
});

it("starts with the best, gets through the lot, and never sends the same one twice running", () => {
  for (const person of PEOPLE) for (const luck of [0, 0.3, 0.6, 0.999]) {
    const had: number[] = [];
    for (let i = 0; i < 20; i++) had.unshift(nextFront(person, had, () => luck));
    expect(had.at(-1)).toBe(0);
    expect(new Set(had.slice(-5)).size).toBe(5);
    had.slice(1).forEach((f, i) => expect(f).not.toBe(had[i]));
  }
});

it("keeps the picture with the card, and shows one of each on the shelf", async () => {
  const t = start(), seen: number[] = [];
  const round = async (person: PersonId) => {
    const { code } = await t.mutation(api.games.start, { key: sam, person });
    await t.run(async (ctx) => { const door = (await ctx.db.query("doors").withIndex("by_code", (q) => q.eq("code", code)).unique())!; await ctx.db.patch("doors", door._id, { phase: "door", endsAt: Date.now() + 60_000 }); });
    await t.mutation(api.games.leave, { code, key: sam, tell: true });
    return (await t.query(api.games.card, { code }))!.front ?? 0;
  };
  for (let i = 0; i < 7; i++) seen.push(await round("neighbour"));
  expect(new Set(seen.slice(0, 5)).size).toBe(5);
  seen.slice(1).forEach((f, i) => expect(f).not.toBe(seen[i]));
  expect(await round("gym")).toBe(0); // everybody starts with their best
  const shelf = await t.query(api.games.cards, { key: sam });
  expect(shelf).toHaveLength(6);
  expect([shelf[0]!.person, shelf[1]!.front ?? 0]).toEqual(["gym", seen.at(-1)]); // newest first
});
