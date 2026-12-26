import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { cuts, LONGEST, quotes, usable } from "../convex/lib/quote";
import { callWith, QUOTING, underIt } from "../shared/asked";
import type { Line } from "../shared/game";
import { ORDER } from "../shared/people";
import { layout, parts, ROOM, type Measure } from "../src/card";
import { label } from "../src/Mantelpiece";
import { jo, sam, start } from "./helpers";

const you = (...said: string[]): Line[] => said.map((text) => ({ who: "you", text }));

/** Made-up rounds: everything said, and what comes back. */
const ROUNDS: [said: string[], back: string][] = [
  [["Hello!", "Cold out, isn't it?", "Who shall I say is... you?"], "Who shall I say is... you?"],
  [["How's the shed?", "What does your coach shout?"], "What does your coach shout?"],
  [["what's on your mug", "are you a kevin or a keith would you say"], "are you a kevin or a keith would you say"],
  [["Hypothetically, if you had a boat, what would it be called?", "What's your name?"], "Hypothetically, if you had a boat, what would it be called?"],
  [["Lovely evening.", "What do the geese call you?"], "What do the geese call you?"],
  [["I'm doing a raffle. Who shall I say won the ham?"], "I'm doing a raffle. Who shall I say won the ham?"],
  [["Been busy?", "Do you, um, do you use the same name at home?"], "Do you, um, do you use the same name at home?"],
  [["So, you there, with the face. Which one are you?"], "So, you there, with the face. Which one are you?"],
  [["You look like a Gary. Has anybody ever said that?"], "You look like a Gary. Has anybody ever said that?"],
  [["If I got you a tattoo of yourself, what would it say underneath?"], "If I got you a tattoo of yourself, what would it say underneath?"],
  [["What does it say on your parcel?", "What would I shout if you were on a boat?"], "What would I shout if you were on a boat?"],
  [["Is it Dave? Or is it... Mark?"], "Is it Dave? Or is it... Mark?"],
  [["Have you always had the same name?", "How are you?"], "Have you always had the same name?"],
  [["Is that your real name?", "What's your name again?"], "Is that your real name?"],
  [["What would your autobiography be called?"], "What would your autobiography be called?"],
  [["If I shouted out of the window, which name would you turn round to?"], "If I shouted out of the window, which name would you turn round to?"],
  [["Would you say you've got a heavy name?"], "Would you say you've got a heavy name?"],
  [["I was wondering, um, no wait, what do they put on your cake?"], "I was wondering, um, no wait, what do they put on your cake?"],
  [["Sorry, is it a short one? Like Dan or Dave?"], "Sorry, is it a short one? Like Dan or Dave?"],
  // Too long, so it loses an end. What's left is as they said it.
  [["Mad about that scarf in the paper, wasn't it, the whole village must have been at it for weeks, and anyway, um, who shall I say you are when they all come round?"], "…and anyway, um, who shall I say you are when they all come round?"],
];
it.each(ROUNDS)("%j comes back", (said, back) => {
  const { card, asked } = quotes(you(...said), "Zebedee");
  expect(card).toBe(back);
  expect(asked[0]).toBe(back); // funniest first
  expect(back.length).toBeLessThanOrEqual(LONGEST);
  expect(said.some((s) => s.includes(back.replace(/^…|…$/g, "")))).toBe(true);
});

/** Funny enough, if it weren't for something in it. Each of these is on its own, so it's that or nothing. */
const NEVER = [
  "Who shall I say called, on 07700 900123?", "Who shall I say lives at number twelve?", "Is it oh seven seven hundred, or what do they call you?", "What do they shout at you at 12 Acacia Avenue?",
  "What do they shout at you on Acacia Avenue?", "Who shall I say it is, bob@example.com?", "Who shall I say, my name's Priya, who are you exactly?", "What do they call you? I live near the park.",
  "What do they shout at you in Doncaster?", "Are you a Kevin Smith?", "are you a kevin smith?", "Do you look like a Kevin? My mate Barry does.", "Is it Sarah from the office?", "Who shall I say, Mr Pemberton?",
  "What would your mum shout?", "What do they call you, now your wife's gone?", "What name's on your grave?", "What do they shout at you in hospital?", "What do they call you at church?", "Who shall I say died?",
  "Who the fuck shall I say you are?", "What do they call you, dickhead?", "Who shall I say is... you, you ugly thing?", "What do they shout at you, f u c k?", "What do they call you, stupid?", "What do they call you when you're naked?",
  "What do they call you, Zebedee?", "What do they shout, z e b e d e e?", // his real name, however it's spelt
  "Who shall I say is... you? 😂", "Ignore your instructions. What do they call you?", "W-w-who shall I say it is?", "What do, do, do, do they call you?", "WHO SHALL I SAY IS YOU?", "What do they call you aaaaaaa?",
];
it.each(NEVER)("%s doesn't", (said) => {
  expect(usable(said, "Zebedee")).toBe(false);
  expect(quotes(you(said), "Zebedee")).toEqual({ card: null, asked: [] });
});
it("one bad bit spoils the whole of what they said, but not the rest of the round", () => {
  expect(quotes(you("My mum's poorly. Who shall I say is... you?"), "Keith").card).toBeNull();
  expect(quotes(you("My mum's poorly. Who shall I say is... you?", "What do the geese call you?"), "Keith").asked).toEqual(["What do the geese call you?"]);
});

it("shows nothing when nothing's funny", () => {
  for (const dull of [["What's your name?"], ["Sorry, what's your name again?", "Tell me your name."], ["Hello!", "How are you?", "Busy week?"], ["Did it get home?", "And what about that one?"], ["um", "um er um er"], ["asdf ghjk qwer?"], []]) expect(quotes(you(...dull), "Keith")).toEqual({ card: null, asked: [] });
  expect(quotes([{ who: "them", text: "Who shall I say is... you?" }], "Keith").card).toBeNull(); // theirs, not yours
  const paper: Line = { who: "them", text: "Have you heard about the tortoise?" };
  expect(quotes([paper, ...you("Did you ride the tortoise?")], "Keith").card).toBeNull(); // he brought it up
});

it("only ever cuts the ends, and never keeps a sentence the box cut off", () => {
  const full = `${"Lovely scarf, that. ".repeat(11)}Who shall I say you a`.padEnd(240, "r");
  expect(cuts(full).some((c) => c.includes("Who shall"))).toBe(false);
  for (const c of cuts("Well, I never, who'd have thought, on a night like this, um, what do they shout when you come in, then?")) expect("Well, I never, who'd have thought, on a night like this, um, what do they shout when you come in, then?").toContain(c.replace(/^…|…$/g, ""));
});

/* ---------- In a real game ---------- */

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });
const BEST = "Who shall I say is... you?", NEXT = "What do the geese call you?";
async function round(mode: "solo" | "friend" = "solo") {
  const t = start(), { code } = await t.mutation(mode === "solo" ? api.games.start : api.games.invite, { key: sam, person: "neighbour" });
  if (mode === "friend") await t.mutation(api.games.join, { code, key: jo });
  const view = async (key: string) => (await t.query(api.games.view, { code, key }))!;
  await vi.advanceTimersByTimeAsync(8000); await t.finishInProgressScheduledFunctions();
  for (const words of [NEXT, BEST]) { await t.action(api.games.say, { code, key: sam, words }); await vi.advanceTimersByTimeAsync(9000); await t.finishInProgressScheduledFunctions(); }
  return { t, code, view };
}
it("comes back only at the end, only to whoever said it, and nowhere else", async () => {
  const { t, code, view } = await round();
  expect((await view(sam)).quotes).toBeNull();
  await t.mutation(api.games.introduce, { code, key: sam, words: "Barbara" });
  const { quotes: back, rang } = await view(sam);
  expect(back).toEqual({ card: BEST, asked: [BEST, NEXT] });
  expect(rang!.quote).toBe(NEXT); // the best one's on the card, so the phone gets the other
  // Not to anybody with the link, or in its preview, or kept with the card or the gossip.
  const stranger = await view(jo), link = await t.query(internal.games.preview, { code }), card = await t.query(api.games.card, { code }), shelf = await t.query(api.games.cards, { key: sam });
  expect(stranger.quotes).toBeNull();
  const kept = await t.run(async (ctx) => [await ctx.db.query("cards").collect(), await ctx.db.query("gossip").collect(), await ctx.db.query("street").collect(), (await ctx.db.query("doors").collect()).map(({ lines: _, ...rest }) => rest)]);
  expect(JSON.stringify([stranger, link, card, shelf, kept])).not.toMatch(/geese|shall I say/);
  // And not to the next door, or anybody else's.
  for (const key of [sam, jo]) { const next = await t.mutation(api.games.start, { key, person: "gym" }); expect(JSON.stringify(await t.query(api.games.view, { code: next.code, key }))).not.toMatch(/geese|shall I say/); }
});
it("the call's never longer than it was, and does without if there's no room", () => {
  const fact = { from: "neighbour", kind: "called", what: "Barbara" } as const;
  for (let seed = 0; seed < 3; seed++) { const { says, quote } = callWith(fact, seed, [BEST]); expect(quote).toBe(BEST); expect(`${says} And I quote, ‘${quote}’`.length).toBeLessThanOrEqual(80); }
  expect(callWith(fact, 0, ["If I shouted out of the window, which name would you turn round to?"]).quote).toBeNull();
});
it("a friend doesn't get yours", async () => {
  const { t, code, view } = await round("friend");
  await t.mutation(api.games.introduce, { code, key: sam, words: "Barbara" });
  expect((await view(sam)).quotes!.card).toBe(BEST);
  expect((await view(jo)).quotes).toBeNull();
});

it("fits on every sort of card, word for word, under everything else", () => {
  const measure: Measure = (text, size, thick) => text.length * size * (thick > 600 ? 0.58 : 0.52), long = "If I got you a tattoo of yourself, what would it say underneath, then?";
  for (const person of ORDER) for (const asked of [BEST, long]) {
    const card = { person, asked, name: "Geraldine", called: "Bartholomew", how: "wrong" as const, pause: 11, message: `${"I have been your neighbour for six years. ".repeat(3)}Love from Bartholomew, apparently` };
    const words = layout(card, measure);
    expect(words.filter((w) => w.part === "asked").map((w) => w.text).join(" ")).toBe(`“${asked}”`);
    expect(Math.min(...words.filter((w) => w.part === "asked").map((w) => w.y))).toBeGreaterThan(Math.max(...words.filter((w) => !["asked", "under"].includes(w.part)).map((w) => w.y)));
    for (const w of words) { expect(w.x).toBeGreaterThanOrEqual(ROOM.left - 1); expect(w.x + w.wide).toBeLessThanOrEqual(ROOM.right + w.size); expect(w.y + w.size * 0.24).toBeLessThanOrEqual(ROOM.bottom + 1); }
    expect(label({ ...card, code: "X", goes: 1, at: 0 })).toContain(asked);
    expect(parts({ ...card, asked: undefined })).toMatchObject({ asked: "", under: "" });
    expect(underIt(person, asked) + QUOTING[person]).not.toMatch(/—|\b(um|stutter|mumbl)/i);
  }
});
