import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const side = v.union(v.literal("a"), v.literal("b"));

export const proof = v.object({
  url: v.string(),
  title: v.string(),
  quote: v.string(),
  also: v.optional(v.string()), // the other half of a comparison
  before: v.optional(v.string()), // the sentence next to a short line, so there's something to uncover
  after: v.optional(v.string()),
  supports: v.union(v.literal("a"), v.literal("b"), v.literal("neither")),
});

export const verdict = v.object({
  outcome: v.union(v.literal("a"), v.literal("b"), v.literal("both_wrong"), v.literal("cant_settle")),
  reason: v.string(),
  proofs: v.array(proof),
  thrownOut: v.number(),
  poll: v.optional(v.boolean()), // no right answer, so it's what most people said
});

/** A real line from a page it read, turned over by a raise. It can point the wrong way. */
export const clue = v.object({ text: v.string(), site: v.string() });

/** What the players see of the search. It never hints at who's winning. */
export const search = v.object({
  step: v.union(v.literal("searching"), v.literal("reading"), v.literal("checking"), v.literal("done"), v.literal("failed")),
  sites: v.array(v.string()),
  lines: v.number(),
  thrownOut: v.number(),
  taste: v.optional(v.boolean()), // a matter of taste, so it went looking for a poll
  again: v.optional(v.boolean()), // the first pages couldn't settle it, so it asked better ones
});

/** How long each step of a live check took, in milliseconds from when it started. */
export const took = v.object({ read: v.optional(v.number()), pick: v.optional(v.number()), check: v.optional(v.number()), photo: v.optional(v.number()) });

/** The last check: opening the live page to see the line with our own eyes. It never changes who won. */
export const live = v.union(v.literal("looking"), v.literal("found"), v.literal("hidden"));

/** One game of nerve: who sent it, who took it on, how high it's gone, and who blinked. */
export const dare = v.object({
  from: v.id("players"), to: v.optional(v.id("players")),
  toName: v.string(),
  ladder: v.optional(v.number()), // what they're playing for
  rung: v.optional(v.number()), // how many times it's been raised
  sure: v.optional(v.object({ a: v.optional(v.number()), b: v.optional(v.number()) })), // out of 100, and a secret till it's open
  playing: v.optional(v.boolean()), // both in, and there's a line to be nervous about
  folded: v.optional(side),
  moved: v.optional(v.number()), // when the last move was, in case somebody wanders off
  said: v.optional(v.string()), // Roxy's last words, by the name of the sound file
  gut: v.optional(v.number()), // how sure Roxy was, from memory
  opened: v.boolean(), // somebody else has seen it
  paid: v.array(v.id("players")), // who's done their dare
  forfeit: v.optional(v.string()), // only on links sent on 25 December
});

/** Left over from the party version, on links that are still open. They'll all be gone by 2 January. */
const old = v.optional(v.any());

export default defineSchema({
  rooms: defineTable({
    code: v.string(),
    roundId: v.optional(v.id("rounds")),
    players: v.number(),
    dare: v.optional(dare),
    ownerKey: old, versus: old, quiz: old, keep: old,
  }).index("by_code", ["code"]),

  players: defineTable({
    roomId: v.id("rooms"),
    key: v.string(), // only this player's browser has this
    name: v.string(),
    scripted: v.optional(v.boolean()), // Roxy
    face: old, score: old, votedRound: old, heckle: old,
  })
    .index("by_room", ["roomId"])
    .index("by_room_and_key", ["roomId", "key"]),

  /** One go at the wording. Change it, and there's a new one. */
  rounds: defineTable({
    roomId: v.id("rooms"),
    number: v.number(),
    phase: v.union(v.literal("vote"), v.literal("proof"), v.literal("talk"), v.literal("check"), v.literal("will"), v.literal("final")), // hidden, then open. The rest are old
    question: v.string(),
    a: v.string(),
    b: v.string(),
    aName: v.string(),
    bName: v.string(),
    votes: v.object({ a: v.number(), b: v.number() }), // how many onlookers are backing each side
    search: v.optional(search),
    searchedAt: v.optional(v.number()),
    took: v.optional(took),
    verdict: v.optional(verdict),
    clues: v.optional(v.array(clue)),
    picture: v.optional(v.id("_storage")), // the real page with the line lit up
    checkedAt: v.optional(v.number()), // the line came from an earlier check, and so did its picture
    live: v.optional(live),
    /** How far the reveal has got: 0 nothing yet, 1 the line, 2 who's right, 3 who owes what. */
    beat: v.optional(v.number()),
    demo: old, card: old, opinion: old, until: old, results: old, versusBefore: old, will: old, rival: old,
  }).index("by_room", ["roomId"]),

  votes: defineTable({ roundId: v.id("rounds"), playerId: v.id("players"), side, stake: old, second: old, late: old })
    .index("by_round", ["roundId"])
    .index("by_round_and_player", ["roundId", "playerId"]),

  /** The last real check of each ready-made question, so trying it out is quick and never used up. Looked up again after a week. */
  checked: defineTable({ question: v.string(), a: v.string(), b: v.string(), verdict, clues: v.optional(v.array(clue)), picture: v.optional(v.id("_storage")), at: v.number() }).index("by_question", ["question"]),

  /** Page text, kept only while a search is running. */
  pages: defineTable({
    roundId: v.id("rounds"),
    url: v.string(),
    title: v.string(),
    text: v.string(),
  }).index("by_round", ["roundId"]),
});
