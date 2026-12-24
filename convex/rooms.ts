import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { DEMO } from "./lib/demo.ts";
import { limits, TOO_BUSY } from "./limits";
import { phase, side, verdict } from "./schema";

const LETTERS = "BCDFGHJKLMNPQRSTVWXZ";
const MAX_VOTES = 500;

function trimTo(text: string, max: number): string {
  return text.replace(/\s+/g, " ").trim().slice(0, max);
}

function checkKey(key: string) {
  if (key.length < 16 || key.length > 80) throw new ConvexError("Something's off with this browser. Refresh and try again.");
}

async function roomByCode(ctx: QueryCtx, code: string) {
  return await ctx.db.query("rooms").withIndex("by_code", (q) => q.eq("code", code.toUpperCase())).unique();
}

async function hosted(ctx: QueryCtx, code: string, ownerKey: string): Promise<{ room: Doc<"rooms">; round: Doc<"rounds"> }> {
  const room = await roomByCode(ctx, code);
  if (!room || room.ownerKey !== ownerKey) throw new ConvexError("Only the host can do that.");
  const round = room.roundId ? await ctx.db.get("rounds", room.roundId) : null;
  if (!round) throw new ConvexError("This room has closed.");
  return { room, round };
}

async function newRound(ctx: MutationCtx, roomId: Id<"rooms">, number: number, demo: boolean) {
  return await ctx.db.insert("rounds", {
    roomId, number, demo, phase: "talk", transcript: "", question: "", a: "", b: "",
    aName: demo ? DEMO.aName : "", bName: demo ? DEMO.bName : "", finding: "idle",
  });
}

export const create = mutation({
  args: { ownerKey: v.string(), demo: v.boolean() },
  returns: v.string(),
  handler: async (ctx, { ownerKey, demo }) => {
    checkKey(ownerKey);
    const { ok } = await limits.limit(ctx, "createRoom");
    if (!ok) throw new ConvexError("Too many rooms open today. Try again tomorrow.");
    for (let attempt = 0; attempt < 10; attempt++) {
      const code = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join("");
      if (await roomByCode(ctx, code)) continue;
      const roomId = await ctx.db.insert("rooms", { code, ownerKey });
      await ctx.db.patch("rooms", roomId, { roundId: await newRound(ctx, roomId, 1, demo) });
      return code;
    }
    throw new ConvexError("Couldn't open a room. Try again.");
  },
});

/** Everything a screen may show. Votes and the verdict stay hidden until the reveal. */
export const view = query({
  args: { code: v.string(), voterKey: v.optional(v.string()) },
  returns: v.union(
    v.null(),
    v.object({
      code: v.string(),
      roundId: v.id("rounds"),
      number: v.number(),
      demo: v.boolean(),
      phase,
      transcript: v.string(),
      question: v.string(),
      a: v.string(),
      b: v.string(),
      aName: v.string(),
      bName: v.string(),
      ready: v.boolean(),
      votes: v.number(),
      myVote: v.union(side, v.null()),
      split: v.union(v.object({ a: v.number(), b: v.number() }), v.null()),
      failed: v.boolean(),
      verdict: v.union(verdict, v.null()),
    }),
  ),
  handler: async (ctx, { code, voterKey }) => {
    const room = await roomByCode(ctx, code);
    const round = room?.roundId ? await ctx.db.get("rounds", room.roundId) : null;
    if (!room || !round) return null;
    const votes = await ctx.db.query("votes").withIndex("by_round", (q) => q.eq("roundId", round._id)).take(MAX_VOTES);
    const shown = round.phase === "proof";
    const aVotes = votes.filter((x) => x.side === "a").length;
    return {
      code: room.code,
      roundId: round._id,
      number: round.number,
      demo: round.demo,
      phase: round.phase,
      transcript: round.transcript,
      question: round.question,
      a: round.a,
      b: round.b,
      aName: round.aName,
      bName: round.bName,
      ready: round.finding === "done" || round.finding === "failed",
      votes: votes.length,
      myVote: votes.find((x) => x.voterKey === voterKey)?.side ?? null,
      split: shown ? { a: aVotes, b: votes.length - aVotes } : null,
      failed: shown && round.finding === "failed",
      verdict: shown ? (round.verdict ?? null) : null,
    };
  },
});

export const hear = mutation({
  args: { code: v.string(), ownerKey: v.string(), transcript: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, ownerKey, transcript }) => {
    const { round } = await hosted(ctx, code, ownerKey);
    if (round.phase !== "talk") return null;
    await ctx.db.patch("rounds", round._id, { transcript: transcript.slice(0, 4000) });
    return null;
  },
});

/** Used by actions, which can't read the database themselves. */
export const hostRound = internalQuery({
  args: { code: v.string(), ownerKey: v.string() },
  returns: v.object({ roundId: v.id("rounds"), phase, demo: v.boolean() }),
  handler: async (ctx, { code, ownerKey }) => {
    const { round } = await hosted(ctx, code, ownerKey);
    return { roundId: round._id, phase: round.phase, demo: round.demo };
  },
});

export const understood = internalMutation({
  args: { roundId: v.id("rounds"), question: v.string(), a: v.string(), b: v.string() },
  returns: v.null(),
  handler: async (ctx, { roundId, question, a, b }) => {
    const round = await ctx.db.get("rounds", roundId);
    if (round?.phase !== "talk") return null;
    await ctx.db.patch("rounds", roundId, {
      phase: "check", question: trimTo(question, 200), a: trimTo(a, 120), b: trimTo(b, 120),
    });
    return null;
  },
});

export const talkAgain = mutation({
  args: { code: v.string(), ownerKey: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, ownerKey }) => {
    const { round } = await hosted(ctx, code, ownerKey);
    if (round.phase === "check") await ctx.db.patch("rounds", round._id, { phase: "talk", transcript: "" });
    return null;
  },
});

/** The host is happy with the wording. Voting opens and the search starts together. */
export const openVote = mutation({
  args: {
    code: v.string(), ownerKey: v.string(), question: v.string(),
    a: v.string(), b: v.string(), aName: v.string(), bName: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room, round } = await hosted(ctx, args.code, args.ownerKey);
    if (round.phase !== "talk" && round.phase !== "check") throw new ConvexError("Voting is already open.");
    const agreed = round.demo
      ? { question: DEMO.question, a: DEMO.a, b: DEMO.b, transcript: DEMO.lines.map((l) => l.text).join(" ") }
      : { question: trimTo(args.question, 200), a: trimTo(args.a, 120), b: trimTo(args.b, 120), transcript: round.transcript };
    if (!agreed.question || !agreed.a || !agreed.b) throw new ConvexError("Fill in the question and both sides first.");
    if (agreed.a.toLowerCase() === agreed.b.toLowerCase()) throw new ConvexError("Both sides say the same thing.");
    if (!round.demo) {
      const perRoom = await limits.limit(ctx, "perRoomProof", { key: room._id });
      if (!perRoom.ok) throw new ConvexError("Give it a minute before the next one.");
      const all = await limits.limit(ctx, "findProof");
      if (!all.ok) throw new ConvexError(TOO_BUSY);
    }
    await ctx.db.patch("rounds", round._id, {
      ...agreed,
      phase: "vote",
      aName: trimTo(args.aName, 24) || "One side",
      bName: trimTo(args.bName, 24) || "The other side",
      finding: round.demo ? "done" : "running",
      ...(round.demo ? { verdict: DEMO.verdict } : {}),
    });
    if (!round.demo) {
      await ctx.scheduler.runAfter(0, internal.find.run, {
        roundId: round._id, question: agreed.question, a: agreed.a, b: agreed.b,
      });
      // If the search dies without a word, don't leave the room waiting for ever.
      await ctx.scheduler.runAfter(90_000, internal.rooms.giveUp, { roundId: round._id });
    }
    return null;
  },
});

export const castVote = mutation({
  args: { code: v.string(), voterKey: v.string(), side },
  returns: v.null(),
  handler: async (ctx, { code, voterKey, side: pick }) => {
    checkKey(voterKey);
    const room = await roomByCode(ctx, code);
    const round = room?.roundId ? await ctx.db.get("rounds", room.roundId) : null;
    if (round?.phase !== "vote") throw new ConvexError("Voting is closed.");
    const mine = await ctx.db
      .query("votes")
      .withIndex("by_round_and_voter", (q) => q.eq("roundId", round._id).eq("voterKey", voterKey))
      .unique();
    if (mine) {
      await ctx.db.patch("votes", mine._id, { side: pick });
      return null;
    }
    const others = await ctx.db.query("votes").withIndex("by_round", (q) => q.eq("roundId", round._id)).take(MAX_VOTES);
    if (others.length >= MAX_VOTES) throw new ConvexError("This room is full.");
    await ctx.db.insert("votes", { roundId: round._id, voterKey, side: pick });
    return null;
  },
});

export const saveVerdict = internalMutation({
  args: { roundId: v.id("rounds"), verdict: v.union(verdict, v.null()) },
  returns: v.null(),
  handler: async (ctx, { roundId, verdict: result }) => {
    const round = await ctx.db.get("rounds", roundId);
    if (round?.finding !== "running") return null;
    await ctx.db.patch("rounds", roundId, result ? { finding: "done", verdict: result } : { finding: "failed" });
    return null;
  },
});

export const giveUp = internalMutation({
  args: { roundId: v.id("rounds") },
  returns: v.null(),
  handler: async (ctx, { roundId }) => {
    const round = await ctx.db.get("rounds", roundId);
    if (round?.finding === "running") await ctx.db.patch("rounds", roundId, { finding: "failed" });
    return null;
  },
});

export const showProof = mutation({
  args: { code: v.string(), ownerKey: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, ownerKey }) => {
    const { round } = await hosted(ctx, code, ownerKey);
    if (round.phase !== "vote") return null;
    if (round.finding === "running") throw new ConvexError("Still looking. Nearly there.");
    await ctx.db.patch("rounds", round._id, { phase: "proof" });
    return null;
  },
});

export const nextRound = mutation({
  args: { code: v.string(), ownerKey: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, ownerKey }) => {
    const { room, round } = await hosted(ctx, code, ownerKey);
    if (round.phase !== "proof") return null;
    await ctx.db.patch("rooms", room._id, { roundId: await newRound(ctx, room._id, round.number + 1, false) });
    return null;
  },
});

/** Rooms are thrown away after a day. */
export const tidy = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const old = await ctx.db
      .query("rooms")
      .withIndex("by_creation_time", (q) => q.lt("_creationTime", Date.now() - 24 * 60 * 60 * 1000))
      .take(20);
    for (const room of old) {
      let left = false;
      for (const round of await ctx.db.query("rounds").withIndex("by_room", (q) => q.eq("roomId", room._id)).take(20)) {
        const votes = await ctx.db.query("votes").withIndex("by_round", (q) => q.eq("roundId", round._id)).take(200);
        for (const vote of votes) await ctx.db.delete("votes", vote._id);
        if (votes.length === 200) left = true;
        else await ctx.db.delete("rounds", round._id);
      }
      if (!left && !(await ctx.db.query("rounds").withIndex("by_room", (q) => q.eq("roomId", room._id)).first())) {
        await ctx.db.delete("rooms", room._id);
      }
    }
    return null;
  },
});
