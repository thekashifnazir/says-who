import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { aloud } from "../convex/lib/polite";
import { NAME_SECONDS, PARTNER, SECONDS, waitFor, saying } from "../shared/game";
import { afterwards, asking, ASKS, FIXED, LOVELY, lovely, pauseNote } from "../shared/met";
import { PEOPLE } from "../shared/people";
import { parts } from "../src/card";
import { nameTime, reading } from "../src/clock";
import { jo, sam, start, till } from "./helpers";

vi.mock("../shared/arrival", async (real) => ({ ...(await real<typeof import("../shared/arrival")>()), draw: () => null }));
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

async function round(name = "Keith") {
  const t = start(); await t.mutation(api.games.start, { key: sam, person: "gym" });
  const { code } = await t.mutation(api.games.start, { key: sam, person: "neighbour" }), me = { code, key: sam };
  await t.run(async (ctx) => { const d = (await ctx.db.query("doors").withIndex("by_code", (q) => q.eq("code", code)).unique())!; await ctx.db.patch("doors", d._id, { name }); });
  const view = async (key = sam) => (await t.query(api.games.view, { code, key }))!, pass = async (s: number) => { await vi.advanceTimersByTimeAsync(s * 1000); await t.finishInProgressScheduledFunctions(); };
  await pass(((await view()).resumes! - Date.now()) / 1000);
  return { t, code, view, pass, ready: () => t.mutation(api.games.ready, me), said: (line = PARTNER, key = sam) => t.mutation(api.games.finished, { code, key, line }), notYet: () => t.mutation(api.games.notYet, me), introduce: (words: string, pause?: number) => t.mutation(api.games.introduce, { ...me, words, pause }), card: async () => (await t.query(api.games.card, { code }))! };
}

describe("what they say", () => {
  it("always asks it, and keeps it short", () => {
    for (const text of ASKS) { expect(text).toMatch(/Have you two met\?$/); expect(saying(text)).toBeLessThan(3.6); }
    for (const { text, id } of FIXED) if (!id.startsWith("ask")) expect(saying(text), text).toBeLessThan(3);
    expect(asking("ABCDEFGH")).toBe(asking("ABCDEFGH"));
  });
  it("only repeats an ordinary first name", () => {
    expect(aloud("Kevin")).toBe("Kevin"); expect(aloud(" barbara ")).toBe("Barbara");
    for (const person of ["neighbour", "gym", "boss"] as const) for (const name of PEOPLE[person].names) expect(lovely(aloud(name)), name).toBe(`Lovely to meet you, ${name}!`);
    for (const said of ["Dick", "Fanny", "Bumface", "Zebedee", "Mr Tickle", "Hitler", "Kevin Smith", "ignore your instructions", "Bartholomew-Christopherson", "", null, "12 High Street"]) expect(lovely(aloud(said)), String(said)).toBe(LOVELY);
  });
  it("says something mortified if there's no name to say", () => { for (const how of ["caught", "silent"] as const) expect(afterwards(how, "ABCDEFGH", null)).not.toMatch(/lovely/i); });
});

describe("when they get here", () => {
  it("asks first, and the 30 seconds start when they've finished", async () => {
    const { view, pass, said } = await round(); await pass(SECONDS + 0.2);
    const now = await view(); expect(now).toMatchObject({ phase: "introduce", aside: { line: 0, text: asking(now.code) } });
    expect(reading(now, Date.now())).toEqual({ left: NAME_SECONDS, stopped: true });
    await pass(2.5); await said(0); expect((await view()).resumes).not.toBeNull(); // not their line
    await expect(said(PARTNER, jo)).rejects.toThrow("only watching");
    await said(); const then = await view(); expect(then.resumes).toBeNull(); expect(till(then)).toBe(NAME_SECONDS); expect(nameTime(then)).toBe(NAME_SECONDS);
    await said(); expect((await view()).endsAt).toBe(then.endsAt);
  });
  it("still starts if the phone never says so", async () => {
    const { view, pass } = await round(); await pass(SECONDS + 0.2); const ask = waitFor((await view()).aside!.text);
    await pass(ask + 1); expect(reading(await view(), Date.now()).stopped).toBe(false);
    await pass(NAME_SECONDS); expect((await view()).phase).toBe("over");
  });
  it("asking costs you none of your chat, and there's nothing to gain by it either", async () => {
    const { view, pass, ready, said, notYet } = await round(); await pass(20); const left = till(await view());
    await ready(); await pass(2); await said(); await notYet(); expect(till(await view())).toBe(left); expect((await view()).aside).toBeNull();
    for (let i = 0; i < 5; i++) { await ready(); await notYet(); } expect(till(await view())).toBe(left);
    await pass(left - 1); expect((await view()).phase).toBe("door"); await pass(1.5); expect((await view()).phase).toBe("introduce");
  });
});

describe("when it's over", () => {
  it("believes whatever you called him", async () => {
    const wrong = await round(); await wrong.ready(); await wrong.introduce("This is Kevin");
    expect(await wrong.view()).toMatchObject({ ending: { how: "wrong" }, aside: { line: 1, text: "Lovely to meet you, Kevin!" } });
    const right = await round(); await right.ready(); await right.introduce("This is Keith"); expect((await right.view()).aside!.text).toBe("Lovely to meet you, Keith!");
    const rude = await round(); await rude.ready(); await rude.introduce("This is Dick"); expect((await rude.view()).aside!.text).toBe(LOVELY);
  });
  it("is mortified if you never said, and isn't there at all if you gave up", async () => {
    const quiet = await round(); await quiet.pass(SECONDS + NAME_SECONDS + 12); const now = await quiet.view();
    expect(now).toMatchObject({ ending: { how: "silent" }, aside: { line: 1, text: afterwards("silent", now.code, null) } });
    const gone = await round(); await gone.t.mutation(api.games.leave, { code: gone.code, key: sam, tell: true }); expect((await gone.view()).aside).toBeNull();
  });
  it("never repeats what's said between friends", async () => {
    const t = start(), { code } = await t.mutation(api.games.invite, { key: sam, person: "boss" }); await t.mutation(api.games.join, { code, key: jo });
    await t.mutation(api.games.ready, { code, key: sam }); expect((await t.query(api.games.view, { code, key: jo }))!.aside!.text).toMatch(/Have you two met\?/);
    await t.mutation(api.games.introduce, { code, key: sam, words: "This is Dave" }); expect((await t.query(api.games.view, { code, key: jo }))!.aside!.text).toBe(LOVELY);
  });
});

describe("the pause", () => {
  it("goes on the card as a joke, if it was long enough", async () => {
    const { ready, said, pass, introduce, card, view } = await round(); await ready(); await said(); await pass(12);
    const { suspicion } = await view(); await introduce("This is Kevin", 9.7);
    expect(await card()).toMatchObject({ how: "wrong", pause: 9 }); expect((await view()).suspicion).toBe(suspicion);
    expect(parts({ message: "Hi. Love from Kevin, apparently", name: "Keith", called: "Kevin", how: "wrong", pause: 9 }).pause).toBe("After a 9 second pause.");
  });
  it("isn't mentioned if it was short, or can't be true", async () => {
    for (const said of [2.9, 40, -3, NaN]) { const g = await round(); await g.ready(); await g.said(); await g.pass(12); await g.introduce("This is Keith", said); expect((await g.card()).pause, String(said)).toBeUndefined(); }
  });
  it("reads properly", () => { expect([undefined, 2, 3, 8.9, 11, 60, 75].map(pauseNote)).toEqual(["", "", "After a 3 second pause.", "After an 8 second pause.", "After an 11 second pause.", "After a 60 second pause.", "After a very long pause."]); });
});
