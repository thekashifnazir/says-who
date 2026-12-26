import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const onDone = v.function({ fnType: "mutation", args: { key: v.string() }, returns: v.null() });

export default defineSchema({
  /** One row for each clock that hasn't finished. It's deleted when it does. */
  clocks: defineTable({
    key: v.string(), // yours: a game's id, a lot number
    left: v.number(), // milliseconds to go, counted from `from`
    from: v.union(v.number(), v.null()), // when it starts, or last started, counting down. Null: held till somebody says
    setAt: v.number(),
    onDone,
    /** Goes up with every change, so a job booked before that knows it's out of date. */
    turn: v.number(),
    job: v.optional(v.id("_scheduled_functions")), // none while it's held for good
  }).index("by_key", ["key"]),
});
