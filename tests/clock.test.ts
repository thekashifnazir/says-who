import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { answer } from "../shared/brain";
import { FIRST_SECONDS, FRIEND_SECONDS, MID_WORD, NAME_SECONDS, PARTNER, saying, SECONDS, waitFor } from "../shared/game";
import { clockCheck, nameTime, reading } from "../src/clock";
import { split } from "../src/Naming";
import { jo, sam, start, till } from "./helpers";

vi.mock("../shared/brain", async (real) => ({ ...(await real<typeof import("../shared/brain")>()), answer: vi.fn() }));
vi.mock("../shared/arrival", async (real) => ({ ...(await real<typeof import("../shared/arrival")>()), draw: vi.fn(() => null) }));
const { draw } = await import("../shared/arrival"), brain = vi.mocked(answer);
const LINE = "It says Best Neighbour on it, second place, and I'm not bitter.", reply = { text: LINE, mood: "chatty" as const, suspicion: 0, slipped: false, trick: "" };
beforeEach(() => { vi.useFakeTimers(); brain.mockReset(); brain.mockResolvedValue(reply); });
afterEach(() => { vi.useRealTimers(); });

async function round({ first = false, hello = true } = {}, t = start()) {
  if (!first) await t.mutation(api.games.start, { key: sam, person: "gym" });
  const { code } = await t.mutation(api.games.start, { key: sam, person: "neighbour" }), me = { code, key: sam };
  const view = async (key = sam) => (await t.query(api.games.view, { code, key }))!;
  const pass = async (s: number) => { await vi.advanceTimersByTimeAsync(s * 1000); await t.finishInProgressScheduledFunctions(); };
  const door = () => t.run(async (ctx) => (await ctx.db.query("doors").withIndex("by_code", (q) => q.eq("code", code)).unique())!);
  /** What the phone shows. */
  const shows = async () => reading(await view(), Date.now());
  if (hello) await pass(((await view()).resumes! - Date.now()) / 1000);
  return { t, code, view, pass, door, shows, say: (words: string) => t.action(api.games.say, { ...me, words }), ready: async () => { await t.mutation(api.games.ready, me); await t.mutation(api.games.finished, { ...me, line: PARTNER }); }, notYet: () => t.mutation(api.games.notYet, me), introduce: (words: string) => t.mutation(api.games.introduce, { ...me, words }), done: (line: number, key = sam) => t.mutation(api.games.finished, { code, key, line }), still: (key = sam) => t.mutation(api.games.stillGoing, { code, key }) };
}

it("gives a fair guess at how long he takes to say something", () => {
  expect(saying("Hello.")).toBe(1.5);
  expect(saying(LINE)).toBeCloseTo(12 / 2.6 + 0.5);
  expect(saying("word ".repeat(60))).toBe(8);
});

it("150 seconds the first time, 120 after that, and 150 with a friend", async () => {
  expect((await (await round({ first: true })).view()).total).toBe(FIRST_SECONDS);
  expect((await (await round()).view()).total).toBe(SECONDS);
  const t = start(), { code } = await t.mutation(api.games.invite, { key: sam, person: "boss" });
  await t.mutation(api.games.join, { code, key: jo });
  const now = (await t.query(api.games.view, { code, key: jo }))!;
  expect(now).toMatchObject({ total: FRIEND_SECONDS, resumes: null }); expect(till(now)).toBe(FRIEND_SECONDS);
  await t.action(api.games.say, { code, key: sam, words: "Evening!" });
  expect(await t.query(api.games.view, { code, key: sam })).toMatchObject({ resumes: null, endsAt: now.endsAt }); // there's nobody to wait for
});

it("doesn't start till he's said hello", async () => {
  const { shows, view, pass } = await round({ hello: false }), hello = waitFor((await view()).lines[0]!.text);
  expect(await shows()).toEqual({ left: SECONDS, stopped: true });
  await pass(hello - 0.2); expect(await shows()).toEqual({ left: SECONDS, stopped: true });
  await pass(1.3); expect(await shows()).toEqual({ left: SECONDS - 1, stopped: false });
});

it("stops when you speak, stays stopped while he thinks and talks, and then carries on from there", async () => {
  const { shows, pass, say } = await round();
  await pass(10.5); expect(await shows()).toEqual({ left: 110, stopped: false });
  let tell: (a: typeof reply) => void = () => {};
  brain.mockReturnValueOnce(new Promise((yes) => (tell = yes)));
  const going = say("Is that your mug?");
  await vi.waitFor(() => expect(brain).toHaveBeenCalled());
  await pass(4); expect(await shows()).toEqual({ left: 110, stopped: true });
  tell(reply); await going;
  await pass(waitFor(LINE) - 0.3); expect(await shows()).toEqual({ left: 110, stopped: true });
  await pass(2.3); expect(await shows()).toEqual({ left: 108, stopped: false });
});

it("loses you nothing if you talk over him", async () => {
  const { shows, pass, say } = await round();
  await pass(10.5);
  for (let i = 0; i < 5; i++) { await say("Go on."); await pass(1); expect(await shows()).toEqual({ left: 110, stopped: true }); }
  expect(brain.mock.calls.at(-1)![0]).toMatchObject({ left: 110 }); // and that's what the AI's told
});

it("brings your partner once, when your own time's up and not when it would have been", async () => {
  const { view, pass, say, done } = await round();
  for (let i = 0; i < 6; i++) { await pass(10); await say("Lovely evening."); await pass(waitFor(LINE)); }
  expect(till(await view())).toBe(SECONDS - 60);
  await pass(59); expect((await view()).phase).toBe("door");
  await pass(1.5); await done(PARTNER); const here = await view(); expect(here.phase).toBe("introduce");
  await pass(NAME_SECONDS - 3); expect(await view()).toMatchObject({ phase: "introduce", endsAt: here.endsAt }); // seven old clocks have gone off by now
  await pass(3.5); expect((await view()).phase).toBe("over");
});

it("never leaves a game hanging if the answer doesn't come", async () => {
  const { shows, pass, say, view } = await round();
  await pass(10.5);
  brain.mockReturnValueOnce(new Promise(() => {}));
  void say("Hello?");
  await vi.waitFor(() => expect(brain).toHaveBeenCalled());
  await pass(12.5); expect((await view()).thinking).toBe(false); // he says something anyway
  await pass(9); expect((await shows()).stopped).toBe(false);
  await pass(120); expect((await view()).phase).toBe("introduce");
});

it("still ends if even that never comes", async () => {
  const { view, pass, door, t } = await round(), { _id } = await door();
  await pass(10);
  brain.mockReturnValueOnce(new Promise(() => {}));
  void (await t.mutation(internal.games.heard, { code: (await view()).code, key: sam, words: "Hello?" }));
  await t.run((ctx) => ctx.db.patch("doors", _id, { thinking: 99 })); // so neither answer counts
  await pass(21); expect((await view()).phase).toBe("door");
  await pass(112); expect((await view()).phase).toBe("introduce");
});

it("a refresh, or a second tab, shows the same clock", async () => {
  const { shows, pass, say, view } = await round();
  await pass(20.5); await say("Nice lights.");
  expect(await shows()).toEqual({ left: 100, stopped: true }); // nothing's remembered on the phone, so this is all a new page gets
  await expect(Promise.all([say("One"), say("Two")])).rejects.toThrow("let them answer");
  await pass(0.1); expect(await shows()).toEqual({ left: 100, stopped: true });
  expect(await view(jo)).toMatchObject({ role: "watcher", resumes: (await view()).resumes });
});

it("knows when the phone's clock is wrong", () => {
  const right = clockCheck(); right.saw(1_000_400, 1_000_600); expect(right.out).toBe(0); // only the signal
  right.saw(1_010_000, 1_030_000); expect(right.out).toBe(0); // it was in a pocket for twenty seconds
  const wrong = clockCheck(); wrong.saw(1_000_000, 1_300_000); wrong.saw(1_010_000, 1_325_000); expect(wrong.out).toBe(-300_000);
  const game = { phase: "door" as const, endsAt: 1_100_000, resumes: 1_010_000, setAt: 1_000_000, total: 120 };
  expect(reading(game, 1_300_000 + wrong.out)).toEqual({ left: 90, stopped: true });
});

it("'I've got it' while he's talking starts your time then, and 'Not yet' gives back exactly that", async () => {
  const { shows, pass, say, ready, notYet, view } = await round();
  await pass(10.5); await say("Is that your mug?"); await pass(1);
  await ready();
  expect(await view()).toMatchObject({ phase: "introduce", resumes: null });
  await pass(4); await notYet();
  expect(await shows()).toEqual({ left: 106, stopped: false }); // 109.5, less the 4 you spent wondering
  await pass(105); expect((await view()).phase).toBe("door");
  await pass(1); expect((await view()).phase).toBe("introduce"); // and that clock's real
});

it("the twist waits for the clock to be going, and counts in your own time", async () => {
  vi.mocked(draw).mockReturnValueOnce(null).mockReturnValueOnce({ at: 30, kind: "dropped" });
  const { pass, say, view, shows } = await round();
  for (let i = 0; i < 2; i++) { await pass(14); await say("Go on."); await pass(waitFor(LINE)); }
  expect((await view()).twist).toBeNull(); // 50 seconds by the wall, 28 of yours
  await pass(1.5); await say("Really?");
  await pass(3); expect((await view()).twist).toBeNull(); // he's talking
  await pass(waitFor(LINE)); const { twist } = await view();
  expect(twist).toMatchObject({ kind: "dropped", seconds: 10 }); expect(twist!.at).toBeGreaterThanOrEqual(29.9); expect(twist!.at).toBeLessThan(31);
  expect((await shows()).left).toBeGreaterThan(SECONDS + 10 - 42);
});

it("counts the seconds to spare from when you tapped, in your own time", async () => {
  const { pass, say, ready, introduce, door, t, code } = await round();
  await pass(20); await say("Is that your mug?"); await pass(2); // he's still talking
  await ready(); await pass(40);
  await introduce((await door()).name!);
  expect(await t.query(api.games.card, { code })).toMatchObject({ how: "right", spare: 100 });
});

it("30 seconds to say the name, or what you had left if that's more", async () => {
  const late = await round();
  await late.pass(SECONDS + 1); await late.done(PARTNER);
  expect(nameTime(await late.view())).toBe(NAME_SECONDS);
  const early = await round(); await early.pass(20); await early.ready();
  expect(nameTime(await early.view())).toBe(100);
  await early.pass(98); expect((await early.view()).phase).toBe("introduce");
  await early.pass(3); expect((await early.view()).ending?.how).toBe("silent");
  const nearly = await round(); await nearly.pass(110); await nearly.ready();
  expect(nameTime(await nearly.view())).toBe(NAME_SECONDS);
});

it("the same with a friend", async () => {
  const t = start(), { code } = await t.mutation(api.games.invite, { key: sam, person: "gym" }), view = async (key = jo) => (await t.query(api.games.view, { code, key }))!;
  await t.mutation(api.games.join, { code, key: jo });
  await vi.advanceTimersByTimeAsync(50_000); await t.mutation(api.games.ready, { code, key: sam });
  expect(nameTime(await view())).toBe(100); expect(await view()).toMatchObject({ phase: "introduce", role: "them", clues: [] });
});

it("five more seconds if you're halfway through saying it, once", async () => {
  const { pass, ready, still, view, introduce } = await round(); await pass(105); await ready();
  await pass(NAME_SECONDS - 1); await still(); expect((await view()).grace).toBe(false);
  await pass(1.2); const more = await view();
  expect(more).toMatchObject({ phase: "introduce", grace: true }); expect(nameTime(more)).toBe(MID_WORD);
  await still(); await pass(3); await still();
  await introduce("This is Zebedee"); expect((await view()).ending).toEqual({ how: "wrong", called: "Zebedee", shown: "Zebedee" });

  const again = await round(); await again.pass(105); await again.ready(); await again.pass(NAME_SECONDS - 1); await again.still();
  for (let i = 0; i < 5; i++) { await again.pass(1); await again.still(); }
  await again.pass(1.5); expect((await again.view()).ending?.how).toBe("silent");
});

it("but not if you stopped a while ago, and nobody can ask for you", async () => {
  const { pass, ready, still, view } = await round(); await pass(105); await ready();
  await expect(still(jo)).rejects.toThrow("only watching");
  await pass(NAME_SECONDS - 5); await still(); await pass(5.2);
  expect((await view()).ending?.how).toBe("silent");
});

it("shows only the clues you've earned, big, and never the name", async () => {
  expect(["Starts with Ke", "Ends with H", "Sounds a bit like teeth", "5 letters", "Two syllables"].map(split)).toEqual([["Starts with", "Ke", ""], ["Ends with", "H", ""], ["Sounds like", "teeth", ""], ["", "5", "letters"], ["", "Two", "syllables"]]);
  const { t, door, pass, ready, view } = await round(), { _id } = await door();
  await t.run((ctx) => ctx.db.patch("doors", _id, { name: "Zebedee", clues: ["Starts with Z"] })); await pass(105); await ready();
  const now = await view(); expect(now).toMatchObject({ clues: ["Starts with Z"], heard: null, name: null }); expect(JSON.stringify(now)).not.toMatch(/zebedee/i);
});

it("starts the moment he stops talking, when the phone says so", async () => {
  const { shows, pass, say, done, view } = await round();
  await pass(10.5); await say("Is that your mug?"); await pass(3);
  await done(0); expect(await shows()).toEqual({ left: 110, stopped: true }); // that was the line before
  await expect(done(2, jo)).rejects.toThrow("only watching");
  await done(2); expect((await view()).resumes).toBeNull();
  await pass(2.1); expect(await shows()).toEqual({ left: 108, stopped: false });
  const { endsAt } = await view(); await done(2); await pass(20); expect((await view()).endsAt).toBe(endsAt); // the second tab says it too, or it was late
  let tell: (a: typeof reply) => void = () => {}; brain.mockReturnValueOnce(new Promise((yes) => (tell = yes)));
  const going = say("And the hat?"); await vi.waitFor(() => expect(brain).toHaveBeenCalledTimes(2)); await done(2); await done(3);
  expect((await shows()).stopped).toBe(true); // he's thinking
  tell(reply); await going; await pass(1); expect((await shows()).stopped).toBe(true);
});

it("doesn't let a longer first game set a best nobody could beat", async () => {
  const card = async (first: boolean) => { const { pass, ready, introduce, door, t, code } = await round({ first }); await pass(20); await ready(); await introduce((await door()).name!); return (await t.query(api.games.card, { code }))!; };
  expect(await card(true)).toMatchObject({ spare: 130, extra: 30 });
  const usual = await card(false); expect(usual.spare).toBe(100); expect(usual.extra).toBeUndefined();
});
