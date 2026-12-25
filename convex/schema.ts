import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const person = v.union(v.literal("neighbour"), v.literal("gym"), v.literal("boss"));
export const mood = v.union(v.literal("warm"), v.literal("chatty"), v.literal("proud"), v.literal("puzzled"), v.literal("suspicious"), v.literal("hurt"), v.literal("delighted"));
export const line = v.object({ who: v.union(v.literal("you"), v.literal("them")), text: v.string(), mood: v.optional(mood) });
export const how = v.union(v.literal("right"), v.literal("wrong"), v.literal("caught"), v.literal("silent"));
export const phase = v.union(v.literal("waiting"), v.literal("door"), v.literal("introduce"), v.literal("over"));
export const mode = v.union(v.literal("solo"), v.literal("friend"));

export default defineSchema({
  /** One go at one front door, from the first hello to how it ended. */
  doors: defineTable({
    code: v.string(),
    mode,
    person,
    name: v.optional(v.string()), // the secret. A friend's isn't picked till they turn up
    you: v.string(), // the key in the player's browser
    them: v.optional(v.string()), // and in the friend's
    phase,
    endsAt: v.optional(v.number()),
    suspicion: v.number(),
    lines: v.array(line), // never more than MAX_LINES
    goes: v.number(),
    thinking: v.optional(v.number()), // which go they're answering, so an old answer can't land on a newer one
    tricks: v.array(v.string()), // what got something out of them. The next person's heard about it
    clues: v.optional(v.array(v.string())), // for the notepad: "Starts with M"
    tells: v.optional(v.array(v.string())), // what you said each time an eyebrow went up
    paper: v.optional(v.object({ text: v.string(), site: v.string(), url: v.string(), picture: v.optional(v.id("_storage")) })), // today's story, in solo games
    memories: v.optional(v.array(v.string())), // what they remember about this player. Never sent to a phone
    ending: v.optional(v.object({ how, called: v.union(v.string(), v.null()) })),
  })
    .index("by_code", ["code"])
    .index("by_you", ["you"]),

  /** Christmas cards. They belong to a browser, and anybody with the link can see one. */
  cards: defineTable({
    key: v.string(),
    code: v.string(),
    person,
    name: v.string(),
    called: v.union(v.string(), v.null()),
    how,
    message: v.string(),
    goes: v.number(),
    at: v.number(),
  })
    .index("by_key", ["key"])
    .index("by_code", ["code"]),

  /** A few light things from today's news, for people to chat about on the doorstep. */
  news: defineTable({
    day: v.string(),
    lines: v.array(v.string()),
    sources: v.array(v.string()), // one for each line
    pictures: v.optional(v.array(v.union(v.id("_storage"), v.null()))), // and so are these
    at: v.number(),
  }).index("by_day", ["day"]),

  /** What Supermemory's holding for us, so it can be deleted there after a week. See memory.ts. */
  visits: defineTable({ key: v.string(), person, code: v.string() }).index("by_key_and_person", ["key", "person"]),

  /** What the street's been calling them, a few rows for each person each day. See lib/street.ts for why it's a few. */
  street: defineTable({ day: v.string(), person, part: v.number(), played: v.number(), right: v.number(), names: v.record(v.string(), v.number()) })
    .index("by_person_day_part", ["person", "day", "part"]),
});
