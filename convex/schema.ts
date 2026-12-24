import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const side = v.union(v.literal("a"), v.literal("b"));

export const proof = v.object({
  url: v.string(),
  title: v.string(),
  quote: v.string(),
  supports: v.union(v.literal("a"), v.literal("b"), v.literal("neither")),
});

export const verdict = v.object({
  outcome: v.union(v.literal("a"), v.literal("b"), v.literal("both_wrong"), v.literal("cant_settle")),
  reason: v.string(),
  proofs: v.array(proof),
  /** How many lines the checks threw out. */
  thrownOut: v.number(),
});

export const phase = v.union(
  v.literal("talk"), // the two people are arguing
  v.literal("check"), // the host checks what we heard
  v.literal("vote"), // the room picks sides while we look for proof
  v.literal("proof"), // the line is on screen
);

export default defineSchema({
  rooms: defineTable({
    code: v.string(),
    /** Only the host's browser has this. Never returned by a query. */
    ownerKey: v.string(),
    roundId: v.optional(v.id("rounds")),
  }).index("by_code", ["code"]),

  rounds: defineTable({
    roomId: v.id("rooms"),
    number: v.number(),
    demo: v.boolean(),
    phase,
    transcript: v.string(),
    question: v.string(),
    a: v.string(),
    b: v.string(),
    aName: v.string(),
    bName: v.string(),
    finding: v.union(v.literal("idle"), v.literal("running"), v.literal("done"), v.literal("failed")),
    verdict: v.optional(verdict),
  }).index("by_room", ["roomId"]),

  votes: defineTable({
    roundId: v.id("rounds"),
    voterKey: v.string(),
    side,
  })
    .index("by_round", ["roundId"])
    .index("by_round_and_voter", ["roundId", "voterKey"]),
});
