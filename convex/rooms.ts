import { ConvexError, v, type Infer } from "convex/values";
import { cardById } from "../shared/bank.ts";
import { DEMO } from "../shared/demo.ts";
import { blackout } from "../shared/nerve.ts";
import { domainOf } from "../shared/proof.ts";
import { PICTURES } from "../shared/pictures.ts";
import { HOUSE_RIVAL } from "../shared/rivals.ts";
import { QUIZ } from "../shared/scoring.ts";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, mutation, query, type QueryCtx } from "./_generated/server";
import { presence } from "./lib/here.ts";
import { checkKey, currentRound, newRound, proofToCome, roomByCode } from "./lib/host.ts";
import { homeAllowed, limits } from "./limits";
import { lineup, standing } from "./lib/lineup.ts";
import { aiPick, dare, live, phase, result, rival, search, survey, took, verdict, will } from "./schema";

export const LETTERS = "BCDFGHJKLMNPQRSTVWXZ"; // no vowels, so no accidental words
export const MAX_PLAYERS = 40;

export const create = mutation({
  args: { ownerKey: v.string(), demo: v.boolean(), crowd: v.optional(v.boolean()), quiz: v.optional(v.boolean()) },
  returns: v.string(),
  handler: async (ctx, { ownerKey, demo, crowd, quiz }) => {
    checkKey(ownerKey);
    // Counted apart, so a rush on live rooms can never close the demo.
    const { ok } = await limits.limit(ctx, demo ? "createDemo" : "createRoom");
    if (!ok || !(await homeAllowed(ctx, demo ? "houseDemo" : "houseRoom"))) throw new ConvexError("Too many rooms opened from here today. You can still play on your own.");
    for (let attempt = 0; attempt < 10; attempt++) {
      const code = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join("");
      if (await roomByCode(ctx, code)) continue;
      const pretend = demo && crowd ? DEMO.crowd : [];
      const roomId = await ctx.db.insert("rooms", { code, ownerKey, players: pretend.length, ...(quiz && !demo ? { quiz: QUIZ.questions } : {}) });
      for (const [i, { name }] of pretend.entries()) {
        await ctx.db.insert("players", { roomId, key: crypto.randomUUID(), name, face: ["🦖", "🦉"][i], score: 0, scripted: true });
      }
      await newRound(ctx, roomId, 1, demo);
      return code;
    }
    throw new ConvexError("Couldn't open a room. Try again.");
  },
});

/**
 * What every screen in the room shows. One answer for everybody, so it's worked
 * out once however many phones are watching. Who picked what isn't sent until the
 * reveal, and the verdict isn't sent until its moment in it.
 */
export const view = query({
  args: { code: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      code: v.string(),
      roundId: v.id("rounds"),
      number: v.number(),
      demo: v.boolean(),
      phase,
      question: v.string(),
      a: v.string(),
      b: v.string(),
      aName: v.string(),
      bName: v.string(),
      votesIn: v.number(),
      search: v.union(search, v.null()),
      players: v.array(v.object({
        id: v.id("players"),
        name: v.string(),
        face: v.string(),
        score: v.number(),
        voted: v.boolean(),
        scripted: v.boolean(),
      })),
      saved: v.boolean(),
      until: v.union(v.number(), v.null()),
      quiz: v.union(v.number(), v.null()),
      lineup: v.array(standing), // how every AI would have done on the same questions, once it's over
      versus: v.object({ room: v.number(), internet: v.number() }),
      opinion: v.boolean(),
      rival: v.union(rival, v.null()),
      dare: v.union(v.null(), v.object({ ...dare.fields, ladder: v.number(), rung: v.number(), noWinner: v.boolean(), clue: v.union(v.null(), v.object({ words: v.array(v.union(v.string(), v.null())), site: v.string() })) })),
      will: v.union(v.object({ ...will.fields, before: v.object({ a: v.number(), b: v.number() }), proofNext: v.boolean() }), v.null()),
      reveal: v.union(v.object({ ai: v.union(aiPick, v.null()), survey: v.union(survey, v.null()), beat: v.number(), live: v.union(live, v.null()), took: v.union(took, v.null()), checkedAt: v.union(v.number(), v.null()), picture: v.union(v.string(), v.null()), verdict: v.union(verdict, v.null()), results: v.array(result), swayed: v.union(will, v.null()) }), v.null()),
    }),
  ),
  handler: async (ctx, { code }) => {
    const now = await currentRound(ctx, code);
    if (!now) return null;
    const { room, round } = now;
    const players = await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", room._id)).take(MAX_PLAYERS);
    const { number, demo, phase, question, a, b, aName, bName } = round;
    const won = new Map((round.results ?? []).map((r) => [r.playerId, r.points]));
    const beat = round.beat ?? 0;
    const showing = phase === "proof";
    const card = round.card ? cardById(round.card) : undefined;
    return {
      code: room.code,
      roundId: round._id,
      number, demo, phase, question, a, b, aName, bName,
      versus: (showing && beat < 3 ? round.versusBefore : undefined) ?? room.versus ?? { room: 0, internet: 0 }, // no spoilers here either
      saved: demo || Boolean(round.card),
      until: round.until ?? null,
      quiz: room.quiz ?? null,
      lineup: room.quiz && phase === "final" ? lineup(await askedIn(ctx, room._id, room.quiz)) : [],
      opinion: round.opinion ?? false,
      rival: round.rival ?? null,
      dare: room.dare ? nerve(room.dare, round) : null,
      // The first count stays hidden until the second one is in, so nobody follows the crowd.
      will: phase === "will" && round.will ? { ...round.will, before: round.will.turn === "done" ? round.votes : { a: 0, b: 0 }, proofNext: proofToCome(round) } : null,
      votesIn: round.votes.a + round.votes.b,
      search: round.search ?? null,
      players: players.map((p) => ({
        id: p._id,
        name: p.name,
        face: p.face,
        score: showing && beat < 3 ? p.score - (won.get(p._id) ?? 0) : p.score, // no spoilers
        voted: p.votedRound === round._id,
        scripted: p.scripted ?? false,
      })),
      reveal: showing ? { ai: card ? { side: HOUSE_RIVAL.picks[card.id].pick, sure: HOUSE_RIVAL.picks[card.id].sure } : null, survey: beat >= 3 && card ? card.survey : null, beat, live: beat >= 2 ? (round.live ?? null) : null, took: beat >= 2 ? (round.took ?? null) : null, checkedAt: round.checkedAt && !round.searchedAt ? round.checkedAt : null, picture: beat < 1 ? null : round.picture ? await ctx.storage.getUrl(round.picture) : card ? (PICTURES[card.id] ?? null) : null, verdict: beat >= 1 ? (round.verdict ?? null) : null, results: (round.results ?? []).map((r) => (beat >= 3 ? r : { ...r, points: 0 })), swayed: beat >= 3 ? (round.will ?? null) : null } : null,
    };
  },
});

/** What both phones get to see of the game. Hidden words aren't sent at all, and Roxy's gut feeling waits for the end. */
function nerve(now: Infer<typeof dare>, round: Doc<"rounds">) {
  const { gut, ...rest } = now, ladder = now.ladder ?? 0, rung = now.rung ?? 0, first = round.verdict?.proofs[0];
  const clue = now.playing && round.phase === "vote" && first ? { words: blackout(first.also ? `${first.quote} ${first.also}` : first.quote, [round.a, round.b], rung), site: domainOf(first.url) } : null;
  // Better to hear it before you've sent it than after they've turned up. It doesn't say who's right, because nobody is.
  const noWinner = round.search?.step === "done" && (!round.verdict || round.verdict.outcome === "cant_settle");
  return { ...rest, ladder, rung, noWinner, clue, ...(round.phase === "proof" && gut !== undefined ? { gut } : {}) };
}

/** The questions in the quiz that's just finished. */
async function askedIn(ctx: QueryCtx, roomId: Id<"rooms">, quiz: number) {
  const rounds = await ctx.db.query("rounds").withIndex("by_room", (q) => q.eq("roomId", roomId)).order("desc").take(quiz);
  return rounds.flatMap((r) => r.card ?? []);
}

/** Rooms are thrown away after a day, links after a week, and solo games after 30 days, a few at a time. */
export const tidy = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const before = (days: number) => Date.now() - days * 24 * 60 * 60 * 1000;
    const rooms = await ctx.db.query("rooms").withIndex("by_keep", (q) => q.eq("keep", undefined).lt("_creationTime", before(1))).take(10);
    const links = await ctx.db.query("rooms").withIndex("by_keep", (q) => q.eq("keep", true).lt("_creationTime", before(7))).take(10);
    const old = [...rooms, ...links].slice(0, 10);
    for (const room of old) {
      const rounds = await ctx.db.query("rounds").withIndex("by_room", (q) => q.eq("roomId", room._id)).take(10);
      for (const round of rounds) {
        const votes = await ctx.db.query("votes").withIndex("by_round", (q) => q.eq("roundId", round._id)).take(MAX_PLAYERS);
        for (const vote of votes) await ctx.db.delete("votes", vote._id);
        if (round.picture && !round.checkedAt) await ctx.storage.delete(round.picture);
        await ctx.db.delete("rounds", round._id);
      }
      if (rounds.length === 10) continue; // the rest next time round
      for (const h of await ctx.db.query("heckles").withIndex("by_room", (q) => q.eq("roomId", room._id)).take(100)) await ctx.db.delete("heckles", h._id);
      await presence.removeRoom(ctx, room.code);
      const players = await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", room._id)).take(MAX_PLAYERS);
      for (const player of players) await ctx.db.delete("players", player._id);
      await ctx.db.delete("rooms", room._id);
    }
    const games = await ctx.db
      .query("games")
      .withIndex("by_creation_time", (q) => q.lt("_creationTime", before(30)))
      .take(100);
    for (const game of games) await ctx.db.delete("games", game._id);
    if (old.length === 10 || games.length === 100) await ctx.scheduler.runAfter(0, internal.rooms.tidy, {});
    else await ctx.scheduler.runAfter(0, internal.alerts.tidied, {});
    return null;
  },
});
