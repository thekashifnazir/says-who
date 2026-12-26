import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { onDone } from "./schema";
import { reading, type Clock } from "./time";

const vClock = v.object({ left: v.number(), from: v.union(v.number(), v.null()), endsAt: v.union(v.number(), v.null()), setAt: v.number() });
/** What a change gives back: the clock as it is now, or null if there isn't one, or its time was already up. */
const vChanged = v.union(vClock, v.null());

const face = ({ left, from, setAt }: Pick<Doc<"clocks">, "left" | "from" | "setAt">): Clock => ({ left, from, endsAt: from === null ? null : from + left, setAt });
const find = (ctx: QueryCtx, key: string) => ctx.db.query("clocks").withIndex("by_key", (q) => q.eq("key", key)).unique();

/** Whole milliseconds. NaN gets past v.number(), and a clock that ends at NaN never ends. */
function whole(ms: number, what: string) {
  if (!Number.isFinite(ms)) throw new Error(`${what} has to be an ordinary number.`);
  return Math.round(ms);
}

/** Saves the change, and books the end again. The old job's cancelled. If it's running already, its turn is out of date. */
async function set(ctx: MutationCtx, clock: Doc<"clocks">, left: number, from: number | null): Promise<Clock> {
  if (clock.job) await ctx.scheduler.cancel(clock.job);
  const turn = clock.turn + 1, now = whole(Date.now(), "Now");
  const job = from === null ? undefined : await ctx.scheduler.runAt(from + left, internal.lib.fire, { id: clock._id, turn });
  await ctx.db.patch("clocks", clock._id, { left, from, turn, job, setAt: now });
  return face({ left, from, setAt: now });
}

/** Finds the clock and changes it. Once the time's up it's up, even if its job hasn't run yet: nobody can sneak in and add more. */
async function change(ctx: MutationCtx, key: string, how: (left: number, from: number | null, now: number) => [left: number, from: number | null]) {
  const clock = await find(ctx, key), now = whole(Date.now(), "Now");
  if (!clock || (clock.from !== null && now >= clock.from + clock.left)) return null;
  return await set(ctx, clock, ...how(reading(clock, now).left, clock.from === null ? null : Math.max(now, clock.from), now));
}

/** A new clock, going now, or from `at`. If there's one with this key already, this replaces it, and that one never goes off. */
export const start = mutation({
  args: { key: v.string(), seconds: v.number(), onDone, at: v.optional(v.number()) },
  returns: vClock,
  handler: async (ctx, { key, seconds, onDone, at }) => {
    const now = whole(Date.now(), "Now"), left = Math.max(0, whole(seconds * 1000, "seconds")), from = Math.max(now, whole(at ?? now, "at"));
    const old = await find(ctx, key);
    if (old) await ctx.db.patch("clocks", old._id, { onDone });
    const id = old?._id ?? (await ctx.db.insert("clocks", { key, left, from, setAt: now, onDone, turn: 0 }));
    return await set(ctx, (await ctx.db.get("clocks", id))!, left, from);
  },
});

/** Stops it where it is. With `atMost`, it starts again by itself after that many seconds, in case nobody ever says. */
export const hold = mutation({
  args: { key: v.string(), atMost: v.optional(v.number()) },
  returns: vChanged,
  handler: async (ctx, { key, atMost }) => await change(ctx, key, (left, _, now) => [left, atMost === undefined ? null : now + Math.max(0, whole(atMost * 1000, "atMost"))]),
});

/** Carries on from where it stopped: now, or at a time. If it's going, a time stops it till then. */
export const resume = mutation({
  args: { key: v.string(), at: v.optional(v.number()) },
  returns: vChanged,
  handler: async (ctx, { key, at }) => await change(ctx, key, (left, _, now) => [left, Math.max(now, whole(at ?? now, "at"))]),
});

/** More time, or less if it's negative. If it's held, it stays held. */
export const add = mutation({
  args: { key: v.string(), seconds: v.number() },
  returns: vChanged,
  handler: async (ctx, { key, seconds }) => await change(ctx, key, (left, from) => [Math.max(0, left + whole(seconds * 1000, "seconds")), from]),
});

/** Gone, and it never goes off. True if there was one. */
export const stop = mutation({
  args: { key: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { key }) => {
    const clock = await find(ctx, key);
    if (clock?.job) await ctx.scheduler.cancel(clock.job);
    if (clock) await ctx.db.delete("clocks", clock._id);
    return clock !== null;
  },
});

/** The clock, or null. It never looks at the time, so Convex can cache it, and it only runs again when somebody changes the clock. */
export const read = query({
  args: { key: v.string() },
  returns: vChanged,
  handler: async (ctx, { key }) => { const clock = await find(ctx, key); return clock && face(clock); },
});

/** The end. The row goes first, so your function can start a new clock with the same key. */
export const fire = internalMutation({
  args: { id: v.id("clocks"), turn: v.number() },
  returns: v.null(),
  handler: async (ctx, { id, turn }) => {
    const clock = await ctx.db.get("clocks", id);
    if (clock?.turn !== turn) return null;
    await ctx.db.delete("clocks", id);
    // All one transaction, so nobody can ever see a clock that's gone off and a game that hasn't noticed. If your function throws,
    // what it did is undone, and it gets one more go as a job of its own, where the error shows up under its own name.
    try { await ctx.runMutation(clock.onDone, { key: clock.key }); } catch { await ctx.scheduler.runAfter(0, clock.onDone, { key: clock.key }); }
    return null;
  },
});
