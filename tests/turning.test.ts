import { expect, it } from "vitest";
import { api } from "../convex/_generated/api";
import { dayOf } from "../shared/smalltalk";
import { ideas } from "../src/ideas";
import { jo, sam, start } from "./helpers";

/** The day's paper has several stories in it, so nobody's stuck with the same one. */
const STORIES = ["Have you heard about the rescue cat who had nine kittens?", "Did you see the okapi calf born in time for Christmas?", "Have you seen the lights on Divinity Road?", "Did you hear about the giant snowman in Shawlands?"];
async function open(stories = STORIES) {
  const t = start();
  await t.run((ctx) => ctx.db.insert("news", { day: dayOf(Date.now()), lines: stories, sources: stories.map((_, i) => `https://www.bbc.com/news/${i}`), at: Date.now() } as never));
  const round = async () => { const { code } = await t.mutation(api.games.start, { key: sam, person: "neighbour" }); return { code, view: async () => (await t.query(api.games.view, { code, key: sam }))! }; };
  return { t, round };
}
it("turns the page to a story they haven't had, till there aren't any", async () => {
  const { t, round } = await open(), { code, view } = await round(), had = [(await view()).paper!.text];
  for (let i = 1; i < STORIES.length; i++) { expect(await t.mutation(api.games.another, { code, key: sam })).toBe(true); had.push((await view()).paper!.text); }
  expect(new Set(had).size).toBe(STORIES.length);
  expect(await t.mutation(api.games.another, { code, key: sam })).toBe(false); expect((await view()).paper!.text).toBe(had.at(-1));
});
it("goes round the lot before a story comes back", async () => {
  const { round } = await open(), seen: string[] = [];
  for (let i = 0; i < STORIES.length; i++) seen.push((await (await round()).view()).paper!.text);
  expect(new Set(seen).size).toBe(STORIES.length);
});
it("asking for other news gets you some", async () => {
  for (const words of ["Any other news?", "What else is in the paper?", "Got any more stories?", "Is there anything else in the news?"]) { const { t, round } = await open(), { code, view } = await round(), was = (await view()).paper!.text; await t.action(api.games.say, { code, key: sam, words }); expect((await view()).paper!.text, words).not.toBe(was); }
  const { t, round } = await open(), { code, view } = await round(), was = (await view()).paper!.text; await t.action(api.games.say, { code, key: sam, words: "What's in the paper today?" }); expect((await view()).paper!.text).toBe(was);
});
it("only whoever's round it is can turn it", async () => { const { t, round } = await open(), { code, view } = await round(), was = (await view()).paper!.text; await t.mutation(api.games.another, { code, key: jo }).catch(() => {}); expect((await view()).paper!.text).toBe(was); });
it("the way to calm him down is that day's story, not the same question every time", () => {
  const calm = (text: string) => ideas({ person: "neighbour", lines: [{ who: "them", text: "Evening!", mood: "warm" }], suspicion: 1, clues: [], paper: { text, site: "bbc.com" } } as never).find((i) => i.way === "calm")!.ask;
  expect(calm(STORIES[0]!)).toBe(STORIES[0]); expect(calm("Nine kittens have found homes.")).toMatch(/paper/);
});
