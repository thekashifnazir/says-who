import { v, type Infer } from "convex/values";
import { blackout, clueLine } from "../shared/nerve.ts";
import { domainOf } from "../shared/proof.ts";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, query } from "./_generated/server";
import { presence } from "./lib/here.ts";
import { currentRound } from "./lib/host.ts";
import { clue as vClue, dare, search, verdict } from "./schema";

export const LETTERS = "BCDFGHJKLMNPQRSTVWXZ"; // no vowels, so no accidental words
export const MAX_PLAYERS = 40;

/**
 * What every phone in the game shows. One answer for everybody, so it's worked out
 * once however many are watching. Who's right isn't sent until its moment comes.
 */
export const view = query({
  args: { code: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      code: v.string(),
      roundId: v.id("rounds"),
      open: v.boolean(),
      question: v.string(),
      a: v.string(),
      b: v.string(),
      aName: v.string(),
      bName: v.string(),
      backing: v.number(),
      search: v.union(search, v.null()),
      players: v.array(v.object({ id: v.id("players"), name: v.string() })),
      dare: v.object({ ...dare.fields, ladder: v.number(), rung: v.number(), noWinner: v.boolean(), clue: v.union(v.null(), v.object({ words: v.array(v.union(v.string(), v.null())), site: v.string(), turned: v.array(vClue) })) }),
      reveal: v.union(v.null(), v.object({ beat: v.number(), votes: v.object({ a: v.number(), b: v.number() }), checkedAt: v.union(v.number(), v.null()), picture: v.union(v.string(), v.null()), verdict: v.union(verdict, v.null()) })),
    }),
  ),
  handler: async (ctx, { code }) => {
    const now = await currentRound(ctx, code);
    if (!now?.room.dare) return null;
    const { room, round } = now, { question, a, b, aName, bName, votes } = round;
    const players = await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", room._id)).take(MAX_PLAYERS);
    const beat = round.beat ?? 0, open = round.phase === "proof";
    return {
      code: room.code, roundId: round._id, open, question, a, b, aName, bName,
      backing: votes.a + votes.b,
      search: round.search ?? null,
      players: players.map((p) => ({ id: p._id, name: p.name })),
      dare: nerve(now.room.dare!, round),
      reveal: open ? {
        beat, votes, checkedAt: round.checkedAt && !round.searchedAt ? round.checkedAt : null,
        picture: beat >= 1 && round.picture ? await ctx.storage.getUrl(round.picture) : null, verdict: beat >= 1 ? (round.verdict ?? null) : null,
      } : null,
    };
  },
});

/** One for every raise. Never the proof itself, or the page it's on saying it another way. */
const turned = (round: Doc<"rounds">, rung: number) => (round.clues ?? []).filter((c) => !round.verdict?.proofs.some((p) => clueLine(p).includes(c.text))).slice(0, rung);

/** What both phones get to see of the game. Hidden words aren't sent at all, and how sure anybody was waits for the end. */
function nerve(now: Infer<typeof dare>, round: Doc<"rounds">) {
  const { gut, sure, ...rest } = now, ladder = now.ladder ?? 0, rung = now.rung ?? 0, first = round.verdict?.proofs[0], open = round.phase === "proof";
  const clue = now.playing && !open && first ? { words: blackout(clueLine(first), [round.a, round.b], rung), site: domainOf(first.url), turned: turned(round, rung) } : null;
  // Better to hear it before you've sent it than after they've turned up. It doesn't say who's right, because nobody is.
  const noWinner = round.search?.step === "done" && (!round.verdict || round.verdict.outcome === "cant_settle");
  return { ...rest, ladder, rung, noWinner, clue, ...(open && (round.beat ?? 0) >= 2 ? { ...(gut !== undefined ? { gut } : {}), ...(sure ? { sure } : {}) } : {}) };
}

/** Everything about a game is thrown away after a week, a few games at a time. */
export const tidy = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const old = await ctx.db.query("rooms").withIndex("by_creation_time", (q) => q.lt("_creationTime", Date.now() - 7 * 24 * 60 * 60 * 1000)).take(10);
    for (const room of old) {
      const rounds = await ctx.db.query("rounds").withIndex("by_room", (q) => q.eq("roomId", room._id)).take(10);
      for (const round of rounds) {
        const votes = await ctx.db.query("votes").withIndex("by_round", (q) => q.eq("roundId", round._id)).take(MAX_PLAYERS);
        for (const vote of votes) await ctx.db.delete("votes", vote._id);
        if (round.picture && !round.checkedAt) await ctx.storage.delete(round.picture);
        await ctx.db.delete("rounds", round._id);
      }
      if (rounds.length === 10) continue; // the rest next time round
      await presence.removeRoom(ctx, room.code);
      const players = await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", room._id)).take(MAX_PLAYERS);
      for (const player of players) await ctx.db.delete("players", player._id);
      await ctx.db.delete("rooms", room._id);
    }
    if (old.length === 10) await ctx.scheduler.runAfter(0, internal.rooms.tidy, {});
    else await ctx.scheduler.runAfter(0, internal.alerts.tidied, {});
    return null;
  },
});
