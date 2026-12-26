import { createFunctionHandle, defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { defineTestApp } from "convex-test";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { internal as inside } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";
import clockTest from "./testing.setup";
import { reading, type Clock } from "./time";

const app = defineTestApp({ schema: defineSchema({ bells: defineTable({ key: v.string(), at: v.number(), by: v.string() }), trouble: defineTable({ until: v.number() }) }), components: { pausableClock: clockTest } });
const clock = app.components.pausableClock.lib;
/** The app's own functions, one for each way a callback can behave. */
const { api, internal, createTest } = app.defineModules({
  host: {
    begin: app.mutation({ args: { key: v.string(), seconds: v.number(), at: v.optional(v.number()), then: v.optional(v.string()) }, returns: v.any(), handler: async (ctx, { then = "ring", ...rest }): Promise<Clock> => {
      const which = { ring: internal.host.ring, other: internal.host.other, again: internal.host.again, clumsy: internal.host.clumsy }[then]!;
      return await ctx.runMutation(clock.start, { ...rest, onDone: await createFunctionHandle(which) });
    } }),
    ring: app.internalMutation({ args: { key: v.string() }, returns: v.null(), handler: async (ctx, { key }) => { await ctx.db.insert("bells", { key, at: Date.now(), by: "ring" }); return null; } }),
    other: app.internalMutation({ args: { key: v.string() }, returns: v.null(), handler: async (ctx, { key }) => { await ctx.db.insert("bells", { key, at: Date.now(), by: "other" }); return null; } }),
    /** Starts the next one with the same key. */
    again: app.internalMutation({ args: { key: v.string() }, returns: v.null(), handler: async (ctx, { key }): Promise<null> => { await ctx.db.insert("bells", { key, at: Date.now(), by: "again" }); await ctx.runMutation(clock.start, { key, seconds: 5, onDone: await createFunctionHandle(internal.host.ring) }); return null; } }),
    /** Writes, then throws, till the trouble's over. */
    clumsy: app.internalMutation({ args: { key: v.string() }, returns: v.null(), handler: async (ctx, { key }) => {
      await ctx.db.insert("bells", { key, at: Date.now(), by: "clumsy" });
      if (Date.now() < ((await ctx.db.query("trouble").first())?.until ?? 0)) throw new Error("Oh dear");
      return null;
    } }),
    changeMyMind: app.mutation({ args: { key: v.string() }, returns: v.null(), handler: async (ctx, { key }): Promise<null> => { await ctx.runMutation(clock.add, { key, seconds: 60 }); throw new Error("Never mind"); } }),
  },
});

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(1_800_000_000_000); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

function set() {
  const t = createTest(), t0 = Date.now(), key = "lot 7";
  const pass = async (s: number) => { await vi.advanceTimersByTimeAsync(s * 1000); await t.finishInProgressScheduledFunctions(); };
  /** Behind the component's back. convex-test can do this, but its types don't say so. */
  const inComponent = <T,>(go: (ctx: MutationCtx) => Promise<T>) => (t as unknown as { runInComponent(path: string, go: (ctx: MutationCtx) => Promise<T>): Promise<T> }).runInComponent("pausableClock", go);
  const read = () => t.query(clock.read, { key });
  return {
    t, key, pass, read, inComponent,
    begin: (seconds: number, more: { at?: number; then?: string; key?: string } = {}) => t.mutation(api.host.begin, { key, seconds, ...more }) as Promise<Clock>,
    hold: (atMost?: number) => t.mutation(clock.hold, { key, atMost }), resume: (at?: number) => t.mutation(clock.resume, { key, at }),
    add: (seconds: number) => t.mutation(clock.add, { key, seconds }), stop: () => t.mutation(clock.stop, { key }),
    left: async () => { const now = await read(), { left, running } = reading(now!, Date.now()); return { left: Math.round(left / 100) * 100, running }; }, // to a tenth: the pretend server takes a moment too
    /** Every time it's gone off, in seconds since the test began, to a tenth. */
    bells: async () => (await t.run((ctx) => ctx.db.query("bells").collect())).map((b) => Math.round((b.at - t0) / 100) / 10),
    rows: () => inComponent((ctx) => ctx.db.query("clocks").collect()),
    /** Jobs still booked, in the component. */
    booked: async () => (await inComponent((ctx) => ctx.db.system.query("_scheduled_functions").collect())).filter((j) => j.state.kind === "pending").length,
  };
}

it("goes off once, on time, and leaves nothing behind", async () => {
  const { begin, pass, bells, left, rows, booked } = set();
  expect(await begin(10)).toMatchObject({ left: 10_000, endsAt: Date.now() + 10_000 });
  await pass(9.9); expect(await bells()).toEqual([]); expect(await left()).toEqual({ left: 100, running: true });
  await pass(0.1); expect(await bells()).toEqual([10]);
  await pass(60); expect(await bells()).toEqual([10]); expect(await rows()).toEqual([]); expect(await booked()).toBe(0);
});

it("holds for as long as you like, and carries on from there", async () => {
  const { begin, hold, resume, pass, bells, left, booked } = set();
  await begin(10); await pass(4); expect(await hold()).toMatchObject({ left: 6000, from: null, endsAt: null }); expect(await booked()).toBe(0);
  await pass(1000); expect(await left()).toEqual({ left: 6000, running: false }); expect(await bells()).toEqual([]);
  await resume(); await pass(5.9); expect(await bells()).toEqual([]);
  await pass(0.1); expect(await bells()).toEqual([1010]);
});

it("lets go of a hold nobody released", async () => {
  const { begin, hold, pass, bells, left } = set();
  await begin(10); await pass(4); await hold(20);
  await pass(19); expect(await left()).toEqual({ left: 6000, running: false });
  await pass(2); expect(await left()).toEqual({ left: 5000, running: true });
  await pass(5); expect(await bells()).toEqual([30]);
});

it("holding twice doesn't cost or gain any time, and the longest hold counts from the last", async () => {
  const { begin, hold, pass, bells } = set();
  await begin(10); await pass(4); await hold(20); await pass(15); await hold(20); await pass(15); await hold(20);
  await pass(25.9); expect(await bells()).toEqual([]); await pass(0.1); expect(await bells()).toEqual([60]);
});

it("starts, and resumes, at a time you give it", async () => {
  const { begin, resume, pass, bells, left } = set(), now = Date.now();
  await begin(10, { at: now + 3000 }); await pass(2); expect(await left()).toEqual({ left: 10_000, running: false });
  await resume(now + 8000); await pass(8); expect(await left()).toEqual({ left: 8000, running: true });
  await resume(now); expect(await left()).toEqual({ left: 8000, running: true }); // a time that's gone means now, and gives nothing back
  await pass(8); expect(await bells()).toEqual([18]);
});

it("moves, both ways, and stays held if it was", async () => {
  const { begin, hold, resume, add, pass, bells, left } = set();
  await begin(10); await pass(4); await add(5); await add(-2); expect(await left()).toEqual({ left: 9000, running: true });
  await hold(); await add(1); expect(await left()).toEqual({ left: 10_000, running: false });
  await resume(); await pass(10); expect(await bells()).toEqual([14]);
});

it("taking away more than there is ends it now, or as soon as it's let go", async () => {
  const one = set(); await one.begin(10); await one.pass(4); await one.add(-60); await one.pass(0); expect(await one.bells()).toEqual([4]);
  const two = set(); await two.begin(10); await two.hold(); await two.add(-60); await two.pass(30); expect(await two.bells()).toEqual([]);
  await two.resume(); await two.pass(0); expect(await two.bells()).toEqual([30]);
});

it("stops for good", async () => {
  const { begin, stop, pass, bells, rows, booked, read } = set();
  await begin(10); expect(await stop()).toBe(true); expect(await stop()).toBe(false);
  await pass(60); expect(await bells()).toEqual([]); expect(await rows()).toEqual([]); expect(await booked()).toBe(0); expect(await read()).toBeNull();
});

it("ignores an old job, even one that got away before it could be cancelled", async () => {
  const { inComponent, begin, add, pass, bells, rows } = set();
  await begin(10); const { _id: id, turn } = (await rows())[0]!;
  await add(10); await pass(12);
  await inComponent((ctx) => ctx.runMutation(inside.lib.fire, { id, turn }));
  expect(await bells()).toEqual([]);
  await pass(8); expect(await bells()).toEqual([20]);
  await inComponent((ctx) => ctx.runMutation(inside.lib.fire, { id, turn: turn + 1 })); // and the real one, twice
  expect(await bells()).toEqual([20]);
});

it("once the time's up it's up, even if the server's late saying so", async () => {
  const { pass, begin, hold, resume, add, bells } = set();
  await begin(10);
  vi.setSystemTime(Date.now() + 12_000); // it was down when it should have gone off
  expect(await add(60)).toBeNull(); expect(await hold()).toBeNull(); expect(await resume()).toBeNull(); expect(await bells()).toEqual([]);
  await pass(10); expect(await bells()).toHaveLength(1); // so it goes off when it's back, once
});

it("takes changes at the same moment one after the other, and keeps them all", async () => {
  const { begin, add, hold, resume, pass, bells, rows, booked } = set();
  await Promise.all([begin(10), begin(10), begin(10)]); expect(await rows()).toHaveLength(1); expect(await booked()).toBe(1);
  await Promise.all([add(5), add(5), add(-3), hold(1), resume()]); expect(await booked()).toBe(1);
  await pass(30); const rang = await bells(); expect(rang).toHaveLength(1); expect([17, 18]).toContain(rang[0]); // whichever of the hold and the resume came last
});

it("a new one with the same key takes over, with its own ending", async () => {
  const { t, begin, pass } = set();
  await begin(10); await pass(4); await begin(10, { then: "other" }); await begin(3, { key: "lot 8" }); await pass(60);
  expect((await t.run((ctx) => ctx.db.query("bells").collect())).map((b) => [b.key, b.by])).toEqual([["lot 8", "ring"], ["lot 7", "other"]]);
});

it("your function can start the next one with the same key", async () => {
  const { begin, pass, bells, rows } = set();
  await begin(10, { then: "again" }); await pass(10); expect(await bells()).toEqual([10]); expect(await rows()).toHaveLength(1);
  await pass(5); expect(await bells()).toEqual([10, 15]); expect(await rows()).toEqual([]);
});

it("undoes a function that throws and tries it once more, never for ever", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const fine = set(); await fine.t.run((ctx) => ctx.db.insert("trouble", { until: Date.now() + 10_000 })); // it's over by the second go
  await fine.begin(9.9999, { then: "clumsy" }); await fine.pass(9.9999); await fine.pass(1); expect(await fine.bells()).toHaveLength(1);
  const never = set(); await never.t.run((ctx) => ctx.db.insert("trouble", { until: Infinity }));
  await never.begin(10, { then: "clumsy" }); await never.pass(60); expect(await never.bells()).toEqual([]); expect(await never.rows()).toEqual([]); expect(await never.booked()).toBe(0);
});

it("a change goes if the rest of your function does", async () => {
  const { t, key, begin, pass, bells } = set();
  await begin(10); await expect(t.mutation(api.host.changeMyMind, { key })).rejects.toThrow("Never mind");
  await pass(10); expect(await bells()).toEqual([10]);
});

it("says no to numbers that aren't, and leaves the clock alone", async () => {
  const { begin, add, hold, resume, pass, bells } = set();
  await expect(begin(NaN)).rejects.toThrow("ordinary number"); await begin(10);
  await expect(add(Infinity)).rejects.toThrow("ordinary number"); await expect(hold(NaN)).rejects.toThrow("ordinary number"); await expect(resume(NaN)).rejects.toThrow("ordinary number");
  await pass(10); expect(await bells()).toEqual([10]);
});

it("does nothing, quietly, to a clock that isn't there", async () => {
  const { add, hold, resume, read } = set();
  expect([await add(5), await hold(), await resume(), await read()]).toEqual([null, null, null, null]);
});
