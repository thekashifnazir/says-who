import { expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { start } from "./helpers";

/** He starts thinking while you're still talking. None of it counts till you've really said it. */
const key = "11111111-1111-4111-8111-111111111111";
const open = async () => { vi.useFakeTimers({ shouldAdvanceTime: true }); const t = start(), { code } = await t.mutation(api.games.start, { key, person: "neighbour" }); return { t, code, view: async () => (await t.query(api.games.view, { code, key }))!, rows: () => t.run((ctx) => ctx.db.query("ahead").collect()) }; };
it("changes nothing you can see, and then it's the answer you get", async () => {
  const { t, code, view, rows } = await open(), before = await view();
  await t.action(api.games.think, { code, key, words: "what does it say on your parcel" });
  expect((await view()).lines).toEqual(before.lines); expect((await view()).suspicion).toBe(0);
  const [row] = await rows(), early = JSON.parse(row!.got!).said.text;
  await t.action(api.games.say, { code, key, words: "What does it say on your parcel?" });
  expect((await view()).lines.at(-1)!.text).toBe(early); expect((await view()).clues).toHaveLength(1);
});
it("isn't used if you said something else, and he only has three goes at it", async () => {
  const { t, code, view, rows } = await open();
  for (const words of ["what's your", "what's your name", "what's your name then", "what's your name", "what's your name then mate"]) await t.action(api.games.think, { code, key, words });
  expect(await rows()).toHaveLength(3); expect((await view()).suspicion).toBe(0);
  await t.action(api.games.say, { code, key, words: "What does it say on your mug?" });
  expect((await view()).suspicion).toBe(0); expect((await view()).clues).toHaveLength(1);
});
it("is only for whoever's round it is, and it's gone in a minute", async () => {
  const { t, code, rows } = await open();
  await t.action(api.games.think, { code, key: "22222222-2222-4222-8222-222222222222", words: "hello there" }).catch(() => {}); expect(await rows()).toHaveLength(0);
  await t.action(api.games.think, { code, key, words: "hello there" }); const [row] = await rows();
  await t.mutation(internal.games.forgetGuess, { id: row!._id }); expect(await rows()).toHaveLength(0);
});
