import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const side = v.union(v.literal("a"), v.literal("b"));
/** How sure you are: a guess, pretty sure, or swear on it. */
export const stake = v.union(v.literal(1), v.literal(2), v.literal(3));
export const heckle = v.union(v.literal("clap"), v.literal("laugh"), v.literal("eyeroll"));

export const proof = v.object({
  url: v.string(),
  title: v.string(),
  quote: v.string(),
  also: v.optional(v.string()), // the other half of a comparison
  supports: v.union(v.literal("a"), v.literal("b"), v.literal("neither")),
});

export const verdict = v.object({
  outcome: v.union(v.literal("a"), v.literal("b"), v.literal("both_wrong"), v.literal("cant_settle")),
  reason: v.string(),
  proofs: v.array(proof),
  thrownOut: v.number(),
  poll: v.optional(v.boolean()), // no right answer, so it's what most people said
});

/** A published survey showing how many people got it wrong, and who was asked. */
export const survey = v.object({
  wrong: v.number(), who: v.string(), year: v.string(), country: v.string(), sample: v.string(), url: v.string(),
});

/** What the AI said from memory, for the ready-made arguments. */
export const aiPick = v.object({ side, sure: stake });

export const phase = v.union(
  v.literal("talk"), // two people argue, phones join and heckle
  v.literal("check"), // the host checks what we heard
  v.literal("vote"), // the room picks sides while the search runs
  v.literal("proof"), // the line is on screen
  v.literal("will"), // nothing to look up, so whoever changes the most minds wins
  v.literal("final"), // somebody got to the target
);

/** One last pitch each, then the second vote. */
export const willTurn = v.union(v.literal("a"), v.literal("b"), v.literal("vote"), v.literal("done"));
export const will = v.object({
  turn: willTurn,
  devil: v.optional(v.boolean()), // everyone agreed, so somebody has to argue the other side
  speakers: v.object({ a: v.union(v.id("players"), v.null()), b: v.union(v.id("players"), v.null()) }),
  movers: v.array(v.object({ playerId: v.id("players"), to: side })), // empty until it's done
  after: v.object({ a: v.number(), b: v.number() }),
});

/** What the room sees of the search. It never hints at who's winning. */
export const search = v.object({
  step: v.union(v.literal("searching"), v.literal("reading"), v.literal("checking"), v.literal("done"), v.literal("failed")),
  sites: v.array(v.string()),
  lines: v.number(),
  thrownOut: v.number(),
  taste: v.optional(v.boolean()), // a matter of taste, so it went looking for a poll
  again: v.optional(v.boolean()), // the first pages couldn't settle it, so it asked better ones
});

/** How long each step of a live check took, in milliseconds from when it started. Shown with the proof. */
export const took = v.object({ read: v.optional(v.number()), pick: v.optional(v.number()), check: v.optional(v.number()), photo: v.optional(v.number()) });

/** The last check: opening the live page to see the line with our own eyes. It never changes who won. */
export const live = v.union(v.literal("looking"), v.literal("found"), v.literal("hidden"));

/** Arguing with Roxy: who is who, where each juror began, and what they said about it. */
export const heard = v.object({ moved: v.boolean(), line: v.string(), why: v.string() });
export const rival = v.object({
  you: v.id("players"), roxy: v.id("players"),
  claim: v.string(), // her side as a whole sentence. "Yes" on its own had her arguing for the wrong one
  jurors: v.array(v.object({ playerId: v.id("players"), from: side })),
  heard: v.array(heard), // empty until they've decided
});

/** One game of nerve: who sent it, who took it on, how high it's gone, and who blinked. */
export const dare = v.object({
  from: v.id("players"), to: v.optional(v.id("players")),
  toName: v.string(),
  ladder: v.optional(v.number()), // what they're playing for
  rung: v.optional(v.number()), // how many times it's been raised
  playing: v.optional(v.boolean()), // both in, and there's a line to be nervous about
  folded: v.optional(side),
  moved: v.optional(v.number()), // when the last move was, in case somebody wanders off
  said: v.optional(v.string()), // Roxy's last words, by the name of the sound file
  gut: v.optional(v.number()), // how sure Roxy was, from memory. Kept back until it's open
  forfeit: v.optional(v.string()), // links sent before there was any raising
  opened: v.boolean(), // somebody else has seen it
  paid: v.array(v.id("players")), // who's done their dare
});

export const result = v.object({ playerId: v.id("players"), side, stake, points: v.number() });

export default defineSchema({
  rooms: defineTable({
    code: v.string(),
    ownerKey: v.string(), // only the host's browser has this
    roundId: v.optional(v.id("rounds")),
    players: v.number(),
    versus: v.optional(v.object({ room: v.number(), internet: v.number() })), // the running score between them
    quiz: v.optional(v.number()), // set for a quick quiz: how many questions
    dare: v.optional(dare),
    keep: v.optional(v.literal(true)), // sent by link, so it lasts a week and not a day
  }).index("by_code", ["code"]).index("by_keep", ["keep"]),

  players: defineTable({
    roomId: v.id("rooms"),
    key: v.string(), // only this player's browser has this
    name: v.string(),
    face: v.string(),
    score: v.number(),
    votedRound: v.optional(v.id("rounds")),
    scripted: v.optional(v.boolean()), // one of the demo's pretend players
    heckle: v.optional(v.object({ kind: heckle, count: v.number() })), // older rooms only: they have their own table now
  })
    .index("by_room", ["roomId"])
    .index("by_room_and_key", ["roomId", "key"]),

  /** Kept apart from the players, so a tap reaches the big screen and not every phone. */
  heckles: defineTable({ roomId: v.id("rooms"), playerId: v.id("players"), kind: heckle, count: v.number() })
    .index("by_room", ["roomId"])
    .index("by_player", ["playerId"]),

  rounds: defineTable({
    roomId: v.id("rooms"),
    number: v.number(),
    demo: v.boolean(),
    card: v.optional(v.string()), // set when the host asked for a ready-made one
    opinion: v.optional(v.boolean()), // taste, so there's no search
    phase,
    question: v.string(),
    a: v.string(),
    b: v.string(),
    aName: v.string(),
    bName: v.string(),
    votes: v.object({ a: v.number(), b: v.number() }), // running totals
    search: v.optional(search),
    searchedAt: v.optional(v.number()),
    took: v.optional(took),
    until: v.optional(v.number()), // when this turn or question runs out
    verdict: v.optional(verdict),
    picture: v.optional(v.id("_storage")), // the real page with the line lit up
    checkedAt: v.optional(v.number()), // the line came from an earlier check, and so did its picture
    live: v.optional(live),
    results: v.optional(v.array(result)),
    versusBefore: v.optional(v.object({ room: v.number(), internet: v.number() })),
    /** How far the reveal has got: 0 the picks, 1 the line, 2 who's right, 3 the scores. */
    beat: v.optional(v.number()),
    will: v.optional(will),
    rival: v.optional(rival),
  }).index("by_room", ["roomId"]),

  votes: defineTable({
    roundId: v.id("rounds"),
    playerId: v.id("players"),
    side,
    stake,
    second: v.optional(side), // after the last pitch
    late: v.optional(v.boolean()), // first picked in the second vote
  })
    .index("by_round", ["roundId"])
    .index("by_round_and_player", ["roundId", "playerId"]),

  /** One person's hand of five. */
  games: defineTable({
    key: v.string(), // only this player's browser has this
    name: v.string(),
    cards: v.array(v.string()),
    answers: v.array(v.object({ side, stake, points: v.number(), ms: v.number() })),
    dealtAt: v.union(v.number(), v.null()), // null while an answer is on screen
    ai: v.string(), // which AI you're up against
    rivalId: v.optional(v.id("games")), // a friend's game, when it's a challenge
  }),

  /** How everybody has done on each saved question. No names, just counts. */
  tallies: defineTable({ card: v.string(), right: v.number(), wrong: v.number() }).index("by_card", ["card"]),

  /** The last real check of each ready-made question, so trying it out is quick and never used up. Looked up again after a week. */
  checked: defineTable({ question: v.string(), a: v.string(), b: v.string(), verdict, picture: v.optional(v.id("_storage")), at: v.number() }).index("by_question", ["question"]),

  /** Page text, kept only while a search is running. */
  pages: defineTable({
    roundId: v.id("rounds"),
    url: v.string(),
    title: v.string(),
    text: v.string(),
  }).index("by_round", ["roundId"]),
});
