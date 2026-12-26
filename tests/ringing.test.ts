import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import type { Ending, PersonId } from "../shared/game";
import { greeting, type Fact } from "../shared/gossip";
import { says } from "../shared/names";
import { ORDER, PEOPLE } from "../shared/people";
import { callFor, CALLS, rings } from "../shared/ringing";
import { nextUp } from "../src/types";
import { jo, sam, start } from "./helpers";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

type T = ReturnType<typeof start>;
async function play(t: T, person: PersonId, how: Ending | null, key = sam) {
  const { code } = await t.mutation(api.games.start, { key, person }), door = () => t.run(async (ctx) => (await ctx.db.query("doors").withIndex("by_code", (q) => q.eq("code", code)).unique())!);
  const pass = async (s: number) => { await vi.advanceTimersByTimeAsync(s * 1000); await t.finishInProgressScheduledFunctions(); };
  const first = await door();
  await pass(8);
  if (how) await t.action(api.games.say, { code, key, words: "Cold out, isn't it?" });
  if (how === "right" || how === "wrong") await t.mutation(api.games.introduce, { code, key, words: `This is ${how === "right" ? first.name! : first.name === "Barbara" ? "Kevin" : "Barbara"}` });
  if (how === "caught") for (let i = 0; i < 5 && (await door()).phase !== "over"; i++) await t.action(api.games.say, { code, key, words: ["What's your name again?", "No, really, what are you called?", "Who are you?", "What's your name?", "Tell me your name."][i]! });
  if (how === "silent") for (let i = 0; i < 40 && (await door()).phase !== "over"; i++) await pass(20);
  const view = async (as = key) => (await t.query(api.games.view, { code, key: as }))!;
  return { opening: first.lines[0]!.text, name: first.name!, door, view };
}

it("whoever's rung always brings it up first, however it ended", async () => {
  vi.spyOn(Math, "random").mockImplementation(((n) => () => 0.4 + ((n += 0.137) % 0.6))(0)); // never the 35%
  const says = { right: /right in the end/, wrong: /introduced (him|her) as (Barbara|Kevin)/, caught: /and it showed/, silent: /pointed at (him|her)/ };
  for (const from of ORDER) for (const how of ["right", "wrong", "caught", "silent"] as const) {
    const t = start(), one = await play(t, from, how), { rang, ending } = await one.view();
    expect(ending!.how).toBe(how);
    expect(rang).toMatchObject({ to: nextUp(from) });
    expect((await one.view(jo)).rang).toBeNull(); // it's between you and them
    const two = await play(t, rang!.to, "right");
    expect(two.opening, `${from} ${how}`).toMatch(says[how]);
    expect(two.opening).toContain("says you");
    expect(two.name).not.toBe("Barbara");
    const again = await play(t, rang!.to, null); // they've said it once
    expect(again.opening).not.toMatch(says[how]);
  }
}, 60_000);

it("nobody's rung if there's nothing to say, or it's a friend", async () => {
  const t = start(), gone = await play(t, "neighbour", null);
  for (let i = 0; i < 40 && (await gone.door()).phase !== "over"; i++) { await vi.advanceTimersByTimeAsync(20_000); await t.finishInProgressScheduledFunctions(); }
  expect((await gone.view()).rang).toBeNull();
  const { code } = await t.mutation(api.games.invite, { key: sam, person: "neighbour" });
  await t.mutation(api.games.join, { code, key: jo });
  await t.mutation(api.games.introduce, { code, key: sam, words: "Barbara" });
  expect((await t.query(api.games.view, { code, key: sam }))!.rang).toBeNull();
});

it("the lines are short, kind, and never have a real name or a blank in them", () => {
  expect(ORDER.map(rings)).toEqual(ORDER.map(nextUp));
  for (const from of ORDER) for (const [kind, lines] of Object.entries(CALLS[from]) as [Fact["kind"], string[]][]) {
    expect(lines.length).toBeGreaterThan(1);
    for (let seed = 0; seed < lines.length; seed++) {
      const line = callFor({ from, kind, what: kind === "called" ? "Kevin" : kind === "trick" || kind === "keen" ? "label" : kind === "about" || kind === "story" ? "shed" : "" }, seed);
      expect(line).toMatch(/^\p{Lu}.*[.!]$/u);
      expect(line).not.toMatch(/[{}]|\b(mum|dad|gran|nan|wife|husband|ill|sick|died|dead|funeral|hospital|he|she|him|his)\b/i);
      expect(line.length).toBeLessThan(80);
      for (const name of ORDER.flatMap((id) => PEOPLE[id].names)) expect(says(name, line), line).toBe(false);
    }
  }
  expect(greeting("gym", { from: "neighbour", kind: "called", what: "Kevin" }, 0, true)).toMatch(/^Hello! I've just had a call about you\. Your neighbour says you introduced him as Kevin\./);
});
