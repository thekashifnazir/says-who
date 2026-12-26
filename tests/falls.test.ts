import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { NAME_SECONDS, PARTNER, SAVE_SECONDS, SECONDS } from "../shared/game";
import { factsOf, noteFor } from "../shared/gossip";
import { changedTo, knownNames } from "../shared/names";
import { layout, parts, ROOM, type Measure } from "../src/card";
import { settling } from "../src/falls";
import { label } from "../src/Mantelpiece";
import { ORDER, PEOPLE } from "../shared/people";
import { jo, sam, start, till } from "./helpers";

vi.mock("../shared/arrival", async (real) => ({ ...(await real<typeof import("../shared/arrival")>()), draw: () => null }));
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

/** A round where his name's Brian, and your partner's just asked. */
async function round({ asked = true, early = 0 } = {}, t = start()) {
  await t.mutation(api.games.start, { key: sam, person: "gym" }); // so it's not their first
  const { code } = await t.mutation(api.games.start, { key: sam, person: "neighbour" }), me = { code, key: sam };
  const door = () => t.run(async (ctx) => (await ctx.db.query("doors").withIndex("by_code", (q) => q.eq("code", code)).unique())!);
  const { _id } = await door();
  await t.run((ctx) => ctx.db.patch("doors", _id, { name: "Brian", lines: [{ who: "them", text: "Only me!" }] }));
  const view = async (key = sam) => (await t.query(api.games.view, { code, key }))!, pass = async (s: number) => { await vi.advanceTimersByTimeAsync(s * 1000); await t.finishInProgressScheduledFunctions(); };
  const said = () => t.mutation(api.games.finished, { ...me, line: PARTNER });
  if (asked) { await pass(((await view()).resumes! - Date.now()) / 1000 + early); await t.mutation(api.games.ready, me); await said(); }
  return { t, code, me, door, view, pass, said, hears: (words: string, key = sam) => t.mutation(api.games.started, { code, key, words }), introduce: (words: string, typed = false) => t.mutation(api.games.introduce, { ...me, words, typed }), notYet: () => t.mutation(api.games.notYet, me), card: async () => (await t.query(api.games.card, { code }))! };
}

it("his face falls at the wrong name, and saying the right one before you let go saves it, for half the time to spare", async () => {
  const { hears, introduce, view, card, door } = await round({ early: 20 });
  expect(await hears("This is Barry")).toBe("cold");
  const now = await view(); expect(now).toMatchObject({ phase: "introduce", fell: "cold", ending: null, before: null }); expect(till(now)).toBe(SAVE_SECONDS);
  expect(await introduce("This is Barry. I mean Brian!")).toBe(true);
  expect(await view()).toMatchObject({ phase: "over", fell: null, ending: { how: "right", called: "Brian", first: "Barry" }, aside: { text: "Lovely to meet you, Brian!" } });
  expect(await card()).toMatchObject({ how: "right", name: "Brian", first: "Barry", spare: (SECONDS - 20) / 2 });
  expect((await door()).rang?.fact).toMatchObject({ kind: "close", what: "Barry" }); // and the next one hears about it
});

it("lights up at the right one, and a mishearing as you let go can't undo that", async () => {
  const one = await round({ early: 20 }); expect(await one.hears("This is Brian")).toBe("warm");
  expect(await one.view()).toMatchObject({ fell: "warm" });
  await one.introduce("This is Ryan"); expect((await one.view()).ending).toEqual({ how: "right", called: "Brian", shown: "Brian" }); expect((await one.card()).spare).toBe(SECONDS - 20);
  const two = await round(); await two.hears("This is Brian"); // but you can still talk yourself out of it
  await two.introduce("This is Brian, no, Kevin"); expect((await two.view()).ending).toEqual({ how: "wrong", called: "Kevin", shown: "Kevin", first: "Brian" });
});

it("the second one's wrong as well, and that's that", async () => {
  const { hears, introduce, view, card } = await round(); await hears("This is Barry");
  expect(await introduce("This is Barry, no, Keith")).toBe(true);
  expect(await view()).toMatchObject({ ending: { how: "wrong", called: "Keith", first: "Barry" }, aside: { text: "Lovely to meet you, Keith!" } });
  expect(await card()).toMatchObject({ how: "wrong", called: "Keith", first: "Barry" });
});

it("if you'd let go before you saw it, you get your go now, and only the one", async () => {
  const { hears, introduce, view } = await round(); await hears("This is Barry");
  expect(await introduce("This is Barry.")).toBe(false);
  const now = await view(); expect(now).toMatchObject({ phase: "introduce", fell: "cold", ending: null }); expect(till(now)).toBe(SAVE_SECONDS);
  expect(await introduce("Barry")).toBe(true); expect((await view()).ending).toEqual({ how: "wrong", called: "Barry", shown: "Barry" });
  await introduce("I mean Brian"); expect((await view()).ending!.how).toBe("wrong"); // too late
});

it("typing gets the same: one more go after a wrong name, and none after a right one", async () => {
  const one = await round(); expect(await one.introduce("Barry", true)).toBe(false); expect(await one.view()).toMatchObject({ fell: "cold" });
  await one.pass(3); await one.introduce("Brian", true); expect((await one.view()).ending).toEqual({ how: "right", called: "Brian", shown: "Brian", first: "Barry" });
  const two = await round(); await two.introduce("Barry", true); expect(await two.introduce("I mean Colin", true)).toBe(true); expect((await two.view()).ending).toEqual({ how: "wrong", called: "Colin", shown: "Colin", first: "Barry" });
  const three = await round(); expect(await three.introduce("Brian", true)).toBe(true); expect((await three.view()).ending).toEqual({ how: "right", called: "Brian", shown: "Brian" });
});

it("being misheard isn't held against you", async () => {
  const fine = await round({ early: 20 }); expect(await fine.hears("This is Ryan")).toBe("cold");
  await fine.introduce("This is Brian."); expect((await fine.view()).ending).toEqual({ how: "right", called: "Brian", shown: "Brian" }); expect((await fine.card()).spare).toBe(SECONDS - 20);
  const other = await round(); await other.hears("This is Ryan"); // it changed its mind, and it's still wrong
  expect(await other.introduce("This is Rhys.")).toBe(false); expect(await other.introduce("Brian")).toBe(true); expect((await other.view()).ending!.how).toBe("right");
});

it("if the live words never got here, it's exactly how it was", async () => {
  const wrong = await round(); expect(await wrong.introduce("This is Barry")).toBe(true); expect((await wrong.view()).ending).toEqual({ how: "wrong", called: "Barry", shown: "Barry" });
  const breath = await round(); await breath.introduce("This is Kevin, no, Brian"); expect((await breath.view()).ending).toEqual({ how: "right", called: "Brian", shown: "Brian" });
  const quiet = await round(); await quiet.pass(NAME_SECONDS * 5); expect((await quiet.view()).ending).toEqual({ how: "silent", called: null, shown: null });
});

it("answers once a round, so it can't be used to go through a list", async () => {
  const { hears, view, notYet } = await round();
  expect(await hears("This is Barry")).toBe("cold"); const { endsAt } = await view();
  expect([await hears("This is Brian"), await hears("Colin"), await hears("This is Barry")]).toEqual([null, null, null]);
  expect(await view()).toMatchObject({ endsAt, fell: "cold" });
  await notYet(); expect((await view()).phase).toBe("introduce"); // or to go back and ask some more
  const both = await round(); expect((await Promise.all([both.hears("Barry"), both.hears("Brian")])).filter(Boolean)).toHaveLength(1);
});

it("says nothing if it's asked early, late, by somebody else, or without a name", async () => {
  const { hears, said, pass, view, t, me } = await round({ asked: false });
  expect(await hears("This is Brian")).toBeNull();
  await pass(10); await t.mutation(api.games.ready, me); expect(await hears("This is Brian")).toBeNull(); // your partner's still asking
  await said(); expect([await hears("This is"), await hears("What's your name?"), await hears("")]).toEqual([null, null, null]);
  await expect(hears("This is Brian", jo)).rejects.toThrow("only watching");
  vi.setSystemTime((await view()).endsAt! + 1); expect(await hears("This is Brian")).toBeNull();
  expect(await view()).toMatchObject({ fell: null });
});

it("isn't in a friend's game", async () => {
  const t = start(), { code } = await t.mutation(api.games.invite, { key: sam, person: "gym" }), me = { code, key: sam }; await t.mutation(api.games.join, { code, key: jo });
  await t.mutation(api.games.ready, me); await t.mutation(api.games.finished, { ...me, line: PARTNER });
  expect(await t.mutation(api.games.started, { ...me, words: "This is Zebedee" })).toBeNull();
  expect(await t.mutation(api.games.introduce, { ...me, words: "Zebedee", typed: true })).toBe(true);
  expect((await t.query(api.games.view, { code, key: jo }))!.ending).toEqual({ how: "wrong", called: "Zebedee", shown: "Zebedee" });
});

it("counts what you did say if the clock runs out in the middle", async () => {
  const cold = await round(); await cold.hears("This is Barry"); await cold.pass(SAVE_SECONDS - 1); expect((await cold.view()).phase).toBe("introduce");
  await cold.pass(1.5); expect((await cold.view()).ending).toEqual({ how: "wrong", called: "Barry", shown: "Barry" });
  await cold.introduce("I mean Brian"); expect((await cold.view()).ending!.how).toBe("wrong");
  const warm = await round(); await warm.hears("This is Brian"); await warm.pass(NAME_SECONDS * 5); expect((await warm.view()).ending).toEqual({ how: "right", called: "Brian", shown: "Brian" });
  const going = await round(); await going.hears("This is Barry"); await going.pass(SAVE_SECONDS - 1); await going.t.mutation(api.games.stillGoing, going.me); await going.pass(1.5); // halfway through a word
  expect(await going.view()).toMatchObject({ phase: "introduce", grace: true }); await going.introduce("This is Barry, I mean Brian"); expect((await going.view()).ending!.how).toBe("right");
});

it("never sends the name, a letter of it or a count, only warm or cold", async () => {
  const { t, code, door, hears, introduce, view } = await round(), { _id } = await door();
  await t.run((ctx) => ctx.db.patch("doors", _id, { name: "Zebedee" }));
  const before = await view(), replies = [await hears("This is Barry"), await hears("This is Barry"), await introduce("Barry")], after = await view();
  expect(replies).toEqual(["cold", null, false]);
  for (const key of [sam, jo]) { const seen = (await t.query(api.games.view, { code, key }))!; expect(JSON.stringify(seen)).not.toMatch(/zebedee/i); expect(seen).toMatchObject({ name: null, heard: null, clues: [] }); }
  const changed = Object.keys(after).filter((k) => JSON.stringify(after[k as "code"]) !== JSON.stringify(before[k as "code"])); // and nothing else gives it away
  expect(changed.sort()).toEqual(["before", "endsAt", "fell", "setAt"]);
});

it("finds what they changed it to, and not just anything they said next", () => {
  const known = (n: string) => knownNames(n).length > 0, to = (s: string) => changedTo(s, "Barry", known);
  expect(["This is Barry... I mean Brian!", "Barry, no, sorry, Zebedee", "This is Barry. Not Barry, Keith!", "This is Barry Keith"].map(to)).toEqual(["Brian", "Zebedee", "Keith", "Keith"]);
  expect(["This is Barry", "This is Barry from Leeds", "Barry, our lovely neighbour", "This is Brian", ""].map(to)).toEqual(["", "", "", "", ""]);
});

it("waits for a name to finish turning up before he hears it", () => {
  expect(settling("This is")).toBeNull(); expect(settling("This is my mate from the")).toBeNull();
  expect(settling("This is Barry")).toEqual({ name: "Barry", ms: 160 }); // it could still grow
  expect(settling("This is Barry.")!.ms).toBe(0); expect(settling("This is Barry and")!.ms).toBe(0);
  expect(settling("This is Zebedee")).toEqual({ name: "Zebedee", ms: 450 }); expect(settling("this is plonk")).toBeNull();
});

it("the card has both, with the wrong ones crossed out, and it all fits", () => {
  const measure: Measure = (text, size, thick) => text.length * size * (thick > 600 ? 0.58 : 0.52);
  const saved = { message: "Keep the ladder. Love from Brian", how: "right" as const, name: "Brian", called: "Brian", first: "Barry" }, both = { ...saved, message: "Six years. Love from Keith, apparently", how: "wrong" as const, called: "Keith" };
  expect(parts(saved)).toMatchObject({ message: "Keep the ladder.", signature: "Love from Barry. No, Brian. Apparently.", note: "" }); expect(parts(both)).toMatchObject({ signature: "Love from Barry. No, Keith. Apparently.", note: "It’s Brian." });
  const crossed = (c: typeof saved | typeof both) => layout(c, measure).filter((w) => w.crossed).map((w) => w.text);
  expect(crossed(saved)).toEqual(["Barry"]); expect(crossed(both)).toEqual(["Barry", "Keith"]); expect(crossed({ ...both, first: "Fro" })).toEqual(["Fro", "Keith"]);
  expect(label({ ...both, person: "neighbour", code: "X", goes: 1, at: 0 })).toContain("Barry and Keith are crossed out. It’s Brian.");
  for (const id of ORDER) for (const how of ["right", "wrong"] as const) for (const message of PEOPLE[id].cards[how]) {
    const words = layout({ message: message.replace(/\{\w+\}/g, "Bartholomew"), how, name: "Geraldine", called: how === "right" ? "Geraldine" : "Bartholomew", first: "Christopher", pause: 9, person: id, asked: "If I got you a tattoo of yourself, what would it say underneath, then?" }, measure);
    expect(Math.max(...words.map((w) => w.y))).toBeLessThanOrEqual(ROOM.bottom); expect(Math.min(...words.map((w) => w.size))).toBeGreaterThan(24);
  }
});

it("tells the next one about it, and never repeats a name that isn't ordinary", async () => {
  expect(noteFor(factsOf({ person: "gym", lines: [{ who: "you", text: "Hi" }], story: null, how: "right", called: "Kofi", first: "Barry" })[0]!)).toBe("They nearly called the gym regular Barry, then got the name right.");
  const { hears, introduce, door } = await round(); await hears("This is Bumface"); await introduce("This is Bumface, I mean Brian");
  const { rang, ending } = await door(); expect(ending!.first).toBe("Bumface"); expect(rang!.fact).toMatchObject({ kind: "close", what: "somebody else" });
});
