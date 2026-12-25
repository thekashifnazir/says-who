import { ConvexError, v } from "convex/values";
import { hearJury, JURORS, RIVAL, sidesOf } from "../shared/jury.ts";
import { internal } from "./_generated/api";
import { action, env, internalMutation, internalQuery, mutation } from "./_generated/server";
import { startSearch } from "./find";
import { asHost, asPlayer, checkKey, trimTo } from "./lib/host.ts";
import { modelFromSettings } from "./lib/outside.ts";
import { allowed, searchBudget, TOO_BUSY } from "./limits";
import { side } from "./schema";

/**
 * Nobody to argue with? Roxy, an AI voice, takes the other side. You both try to
 * win over three AI jurors, then the real page settles it, and Roxy has no say in that.
 */
const host = { code: v.string(), ownerKey: v.string() };
const PER_MIND = 100;

/** "Hot dogs are sandwiches" becomes a question with two sides. Null if there's nothing there to argue about. */
export const takeOn = action({
  args: { ...host, claim: v.string() },
  returns: v.union(v.null(), v.object({ question: v.string(), mine: v.string(), theirs: v.string(), claim: v.string() })),
  handler: async (ctx, { claim, ...me }) => {
    await ctx.runQuery(internal.argue.hosting, me);
    const ask = modelFromSettings(), said = trimTo(claim, 160);
    if (!ask || said.length < 4) return null;
    if (!(await allowed(ctx, "understand", me.code))) throw new ConvexError(TOO_BUSY);
    const sides = await sidesOf(said, ask);
    return sides && { question: trimTo(sides.question, 200), mine: trimTo(sides.mine, 60), theirs: trimTo(sides.theirs, 60), claim: trimTo(sides.claim, 140) };
  },
});

/** Everybody sits down, one juror on your side and two on hers. The search starts now, so it's done by the time you are. */
export const begin = mutation({
  args: { ...host, key: v.string(), question: v.string(), mine: v.string(), theirs: v.string(), claim: v.string() },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, args) => {
    const { room, round } = await asHost(ctx, args.code, args.ownerKey);
    checkKey(args.key);
    if (round.phase !== "talk" || round.demo || room.quiz) throw new ConvexError("That one’s already started.");
    const question = trimTo(args.question, 200), a = trimTo(args.mine, 60), b = trimTo(args.theirs, 60);
    if (!question || !a || !b || a.toLowerCase() === b.toLowerCase()) throw new ConvexError("It needs a question and two different answers.");
    const via = await searchBudget(ctx, room.code);
    if (!via) return TOO_BUSY;
    const sit = async (key: string, name: string, face: string, scripted: boolean) =>
      (await asPlayer(ctx, room._id, key))?._id ?? (await ctx.db.insert("players", { roomId: room._id, key, name, face, score: 0, ...(scripted ? { scripted } : {}) }));
    const you = await sit(args.key, "You", "🙂", false);
    const roxy = await sit(`rival:${room._id}`, RIVAL.name, RIVAL.face, true);
    const friend = Math.floor(Math.random() * JURORS.length); // who starts on your side
    const jurors = [];
    for (const [i, j] of JURORS.entries()) {
      const playerId = await sit(`juror:${room._id}:${j.name}`, j.name, j.face, true);
      const starts = i === friend ? ("a" as const) : ("b" as const);
      await ctx.db.insert("votes", { roundId: round._id, playerId, side: starts, stake: 1 });
      await ctx.db.patch("players", playerId, { votedRound: round._id });
      jurors.push({ playerId, from: starts });
    }
    await ctx.db.insert("votes", { roundId: round._id, playerId: you, side: "a", stake: 1 });
    await ctx.db.patch("players", you, { votedRound: round._id });
    await ctx.db.patch("rooms", room._id, { players: JURORS.length + 2 });
    await ctx.db.patch("rounds", round._id, {
      phase: "vote", question, a, b, aName: "You", bName: RIVAL.name, votes: { a: 1, b: 2 }, // the jury's. Yours and hers don't count
      rival: { you, roxy, claim: trimTo(args.claim, 140) || b, jurors, heard: [] },
      search: { step: "searching", sites: [], lines: 0, thrownOut: 0 }, searchedAt: Date.now(),
    });
    await startSearch(ctx, { roundId: round._id, question, a, b, via });
    return null;
  },
});

export const seated = internalQuery({
  args: host,
  returns: v.union(v.null(), v.object({ roundId: v.id("rounds"), question: v.string(), a: v.string(), b: v.string(), starts: v.array(side) })),
  handler: async (ctx, { code, ownerKey }) => {
    const { round } = await asHost(ctx, code, ownerKey);
    if (round.phase !== "vote" || !round.rival) return null;
    const { _id: roundId, question, a, b } = round;
    return { roundId, question, a, b, starts: round.rival.jurors.map((j) => j.from) };
  },
});

/** One private line to Roxy. It works once, for this conversation only, and the real key never leaves the server. */
export const ring = action({
  args: host,
  returns: v.string(),
  handler: async (ctx, me): Promise<string> => {
    if (!(await ctx.runQuery(internal.rival.seated, me))) throw new ConvexError("That round’s over.");
    const key = env.ELEVENLABS_API_KEY, agent = env.RIVAL_AGENT_ID;
    if (!key || !agent) throw new ConvexError("Roxy isn’t in today. Skip to the proof.");
    if (!(await allowed(ctx, "rival", me.code))) throw new ConvexError("Roxy has talked herself hoarse today. Skip to the proof.");
    const answer = await fetch(`https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(agent)}`, { headers: { "xi-api-key": key }, signal: AbortSignal.timeout(8000) }).catch(() => null);
    const body = answer?.ok ? ((await answer.json().catch(() => null)) as { signed_url?: unknown } | null) : null;
    if (typeof body?.signed_url === "string") return body.signed_url;
    await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "rival-no-answer", status: answer?.status ?? 0 });
    throw new ConvexError("Roxy isn’t picking up. Try again, or skip to the proof.");
  },
});

/** Time's up. Each juror stays or goes, and has to quote the words that did it. */
export const judge = action({
  args: { ...host, said: v.array(v.object({ who: v.union(v.literal("you"), v.literal("roxy")), text: v.string() })) },
  returns: v.null(),
  handler: async (ctx, { said, ...me }): Promise<null> => {
    const round = await ctx.runQuery(internal.rival.seated, me);
    if (!round) return null;
    const turns = said.slice(0, 60).map((t) => ({ who: t.who, text: trimTo(t.text, 600) })).filter((t) => /[\p{L}\p{N}]/u.test(t.text)); // a silence can come through as "..."
    if (!turns.some((t) => t.who === "you")) throw new ConvexError("The jury didn’t hear you say anything. Have another go.");
    const ask = modelFromSettings();
    if (!ask) throw new ConvexError("The jury’s gone home. Skip to the proof.");
    if (!(await allowed(ctx, "understand", me.code))) throw new ConvexError(TOO_BUSY);
    const { roundId, starts, ...argument } = round;
    const heard = await hearJury(argument, starts, turns, ask).catch(async () => {
      await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "jury-failed" });
      throw new ConvexError("The jury can’t make up its mind. Try again, or skip to the proof.");
    });
    await ctx.runMutation(internal.rival.decide, { roundId, heard: heard.map(({ moved, line, why }) => ({ moved, line: trimTo(line, 160), why: trimTo(why, 110) })) });
    return null;
  },
});

export const decide = internalMutation({
  args: { roundId: v.id("rounds"), heard: v.array(v.object({ moved: v.boolean(), line: v.string(), why: v.string() })) },
  returns: v.null(),
  handler: async (ctx, { roundId, heard }) => {
    const round = await ctx.db.get("rounds", roundId);
    if (round?.phase !== "vote" || !round.rival || round.will) return null;
    const { you, roxy, jurors } = round.rival;
    const after = { a: 0, b: 0 }, movers = [];
    for (const [i, j] of jurors.entries()) {
      const to = heard[i]?.moved ? (j.from === "a" ? ("b" as const) : ("a" as const)) : j.from;
      after[to]++;
      if (to === j.from) continue;
      movers.push({ playerId: j.playerId, to });
      const vote = await ctx.db.query("votes").withIndex("by_round_and_player", (q) => q.eq("roundId", roundId).eq("playerId", j.playerId)).unique();
      if (vote) await ctx.db.patch("votes", vote._id, { second: to });
    }
    for (const [id, s] of [[you, "a"], [roxy, "b"]] as const) {
      const minds = movers.filter((m) => m.to === s).length, player = await ctx.db.get("players", id);
      if (player && minds) await ctx.db.patch("players", id, { score: player.score + minds * PER_MIND });
    }
    await ctx.db.patch("rounds", roundId, { phase: "will", rival: { ...round.rival, heard }, will: { turn: "done", speakers: { a: you, b: roxy }, movers, after } });
    return null;
  },
});

