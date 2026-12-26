import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, components, internal } from "../convex/_generated/api";
import { answer } from "../shared/brain";
import { FIRST_SECONDS, NAME_SECONDS } from "../shared/game";
import { reading } from "../src/clock";
import { sam, start } from "./helpers";

// A new version goes up while somebody's playing. Their clock was booked by the old one, with no component, and the round still has to end.
vi.mock("../shared/brain", async (real) => ({ ...(await real<typeof import("../shared/brain")>()), answer: vi.fn() }));
vi.mock("../shared/arrival", async (real) => ({ ...(await real<typeof import("../shared/arrival")>()), draw: () => null }));
beforeEach(() => { vi.useFakeTimers(); vi.mocked(answer).mockResolvedValue({ text: "Lovely weather for it.", mood: "chatty", suspicion: 0, slipped: false, trick: "" }); });
afterEach(() => { vi.useRealTimers(); });

/** A round just as the old version left it: no clock in the component, and its own job on the way. */
async function old(before?: (me: { code: string; key: string }, t: ReturnType<typeof start>) => Promise<unknown>) {
  const t = start(), { code } = await t.mutation(api.games.start, { key: sam, person: "neighbour" }), me = { code, key: sam };
  const pass = async (s: number) => { await vi.advanceTimersByTimeAsync(s * 1000); await t.finishInProgressScheduledFunctions(); };
  const view = async () => (await t.query(api.games.view, me))!;
  await pass(((await view()).resumes! - Date.now()) / 1000 + 10);
  await before?.(me, t);
  await t.run(async (ctx) => {
    const { _id, phase, endsAt } = (await ctx.db.query("doors").first())!;
    await ctx.runMutation(components.pausableClock.lib.stop, { key: _id }); await ctx.db.patch("doors", _id, { timed: undefined });
    await ctx.scheduler.runAt(endsAt!, internal.games.timeUp, { doorId: _id, phase: phase as "door" | "introduce", endsAt });
  });
  return { t, me, pass, view, shows: async () => reading(await view(), Date.now()) };
}

it("still ends if nobody says another word", async () => {
  const { pass, view, shows } = await old(); expect(await shows()).toEqual({ left: FIRST_SECONDS - 10, stopped: false });
  await pass(FIRST_SECONDS - 11); expect((await view()).phase).toBe("door");
  await pass(1.5); expect((await view()).phase).toBe("introduce");
  await pass(NAME_SECONDS + 12); expect((await view()).phase).toBe("over");
});

it("hands its time over when they speak, and the old job can't end it early", async () => {
  const { t, me, pass, view, shows } = await old(), was = (await view()).endsAt!;
  await t.action(api.games.say, { ...me, words: "Is that your mug?" });
  expect(await shows()).toEqual({ left: FIRST_SECONDS - 10, stopped: true });
  const { endsAt } = await view(); expect(endsAt).toBeGreaterThan(was + 1000);
  await pass((was - Date.now()) / 1000 + 0.5); expect((await view()).phase).toBe("door"); // that's the old job been and gone
  await pass((endsAt! - Date.now()) / 1000 + 0.5); expect((await view()).phase).toBe("introduce");
  await pass(NAME_SECONDS + 12); expect((await view()).phase).toBe("over");
});

it("while they're saying the name, 'Not yet' and running out both still work", async () => {
  const { t, me, pass, view, shows } = await old((me, t) => t.mutation(api.games.ready, me));
  await pass(2); await t.mutation(api.games.notYet, me); expect(await view()).toMatchObject({ phase: "door" }); expect((await shows()).left).toBeCloseTo(FIRST_SECONDS - 12, -1);
  await pass(FIRST_SECONDS - 10); expect((await view()).phase).toBe("introduce");
  const quiet = await old((me, t) => t.mutation(api.games.ready, me));
  await quiet.pass(FIRST_SECONDS + 12); expect((await quiet.view()).phase).toBe("over");
});

it("and the other way: handed back, a round ends by its old job alone, with nothing left in the component", async () => {
  for (const early of [false, true]) {
    const t = start(), { code } = await t.mutation(api.games.start, { key: sam, person: "neighbour" }), me = { code, key: sam };
    const view = async () => (await t.query(api.games.view, me))!, pass = async (s: number) => { await vi.advanceTimersByTimeAsync(s * 1000); await t.finishInProgressScheduledFunctions(); };
    await pass(20); if (early) await t.mutation(api.games.ready, me);
    const { endsAt, phase } = await view(), { _id } = await t.run(async (ctx) => (await ctx.db.query("doors").first())!);
    expect(await t.mutation(internal.games.handBack, {})).toBe(1); expect(await t.mutation(internal.games.handBack, {})).toBe(0);
    expect(await t.run((ctx) => ctx.runQuery(components.pausableClock.lib.read, { key: _id }))).toBeNull(); expect(await view()).toMatchObject({ endsAt, phase });
    await pass((endsAt! - Date.now()) / 1000 - 1); expect((await view()).phase).toBe(phase);
    await pass(1.5); expect((await view()).phase).toBe(early ? "over" : "introduce");
    await pass(NAME_SECONDS + 12); expect((await view()).phase).toBe("over");
    expect(await t.mutation(internal.games.handBack, {})).toBe(0); // a round that's over doesn't stand in the way
  }
});
