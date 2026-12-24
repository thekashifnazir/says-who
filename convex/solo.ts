import { ConvexError, v } from "convex/values";
import { BANK, cardById, internetMs, type Card } from "../shared/bank.ts";
import { PICTURES } from "../shared/pictures.ts";
import { HOUSE_RIVAL, rivalById, type Rival } from "../shared/rivals.ts";
import { points, speedBonus } from "../shared/scoring.ts";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { checkKey, trimTo } from "./lib/host.ts";
import { aiPoints, lineup, standing } from "./lib/lineup.ts";
import { homeAllowed, limits } from "./limits";
import { side, stake, survey } from "./schema";

/**
 * Five quick arguments against the clock, on your own. You answer from memory
 * while the internet looks it up. The server keeps the answers and the time.
 */
const HAND = 5;

function shuffled<T>(list: T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const slipsOn = (ai: Rival, c: Card) => ai.picks[c.id].pick !== c.right;

/** A hand has at least one this AI really got wrong, if there is one, so it can be beaten. */
export function deal(random: () => number, avoid: string[] = [], size = HAND, ai: Rival = HOUSE_RIVAL): string[] {
  const fresh = BANK.filter((c) => !avoid.includes(c.id));
  const pool = shuffled(fresh.length >= size ? fresh : BANK, random);
  if (size < HAND) return pool.slice(0, size).map((c) => c.id);
  const slip = pool.find((c) => slipsOn(ai, c)) ?? shuffled(BANK, random).find((c) => slipsOn(ai, c));
  const rest = pool.filter((c) => c !== slip);
  return shuffled(slip ? [slip, ...rest.slice(0, size - 1)] : rest.slice(0, size), random).map((c) => c.id);
}

async function mine(ctx: QueryCtx, gameId: string, key: string) {
  const id = ctx.db.normalizeId("games", gameId);
  const game = id ? await ctx.db.get("games", id) : null;
  return game && game.key === key ? game : null;
}

const total = (answers: { points: number }[]) => answers.reduce((sum, a) => sum + a.points, 0);

/** A new hand. With a friend's game id you get their five, so it's a fair fight. */
export const start = mutation({
  args: { key: v.string(), name: v.string(), against: v.optional(v.string()), ai: v.string(), seen: v.array(v.string()) },
  returns: v.id("games"),
  handler: async (ctx, { key, name, against, ai, seen }) => {
    checkKey(key);
    const { ok } = await limits.limit(ctx, "playSolo");
    if (!ok || !(await homeAllowed(ctx, "homeSolo"))) throw new ConvexError("Too many games today. Try again tomorrow.");
    const rivalId = against ? ctx.db.normalizeId("games", against) : null;
    const rival = rivalId ? await ctx.db.get("games", rivalId) : null;
    const source = rival?.rivalId ? await ctx.db.get("games", rival.rivalId) : null;
    if (rival?.key === key || source?.key === key) throw new ConvexError("You’ve already played that five. Have five more.");
    const chosen = rivalById(rival?.ai ?? ai) ?? HOUSE_RIVAL;
    return await ctx.db.insert("games", {
      ai: chosen.id,
      key,
      name: trimTo(name, 14),
      cards: rival?.cards ?? deal(Math.random, seen.slice(0, 100), HAND, chosen),
      answers: [],
      dealtAt: Date.now(),
      rivalId: rival?._id,
    });
  },
});

async function tally(ctx: MutationCtx, card: string, right: boolean) {
  const row = await ctx.db.query("tallies").withIndex("by_card", (q) => q.eq("card", card)).unique();
  if (row) await ctx.db.patch("tallies", row._id, right ? { right: row.right + 1 } : { wrong: row.wrong + 1 });
  else await ctx.db.insert("tallies", { card, right: right ? 1 : 0, wrong: right ? 0 : 1 });
}

export const answer = mutation({
  args: { gameId: v.string(), key: v.string(), card: v.string(), side, stake },
  returns: v.null(),
  handler: async (ctx, { gameId, key, card, side: pick, stake: sure }) => {
    const game = await mine(ctx, gameId, key);
    if (!game) throw new ConvexError("That game has gone. Start a new one.");
    // A double tap, or a slow phone sending twice, only counts once.
    if (game.cards[game.answers.length] !== card || game.dealtAt === null) return null;
    const it = cardById(card)!;
    const right = it.right === pick;
    const ms = Date.now() - game.dealtAt;
    const bonus = right ? speedBonus(ms, internetMs(it)) : 0; // the AI doesn't get one, it doesn't have to read
    await ctx.db.patch("games", game._id, {
      answers: [...game.answers, { side: pick, stake: sure, points: points(pick, sure, it.right) + bonus, ms }],
      dealtAt: null,
    });
    await tally(ctx, card, right);
    return null;
  },
});

/** Put a name to your game, so a friend knows who they're up against. */
export const sign = mutation({
  args: { gameId: v.string(), key: v.string(), name: v.string() },
  returns: v.null(),
  handler: async (ctx, { gameId, key, name }) => {
    const game = await mine(ctx, gameId, key);
    if (game) await ctx.db.patch("games", game._id, { name: trimTo(name, 14) });
    return null;
  },
});

/** What a friend sees before they take it on. Null if the link's wrong or the game's gone. */
export const challenge = query({
  args: { gameId: v.string(), key: v.string() },
  returns: v.union(v.null(), v.object({ yours: v.boolean(), yourScore: v.union(v.number(), v.null()), name: v.string(), score: v.number(), right: v.number(), of: v.number(), aiName: v.string() })),
  handler: async (ctx, { gameId, key }) => {
    const id = ctx.db.normalizeId("games", gameId);
    const game = id ? await ctx.db.get("games", id) : null;
    if (!game || game.answers.length < game.cards.length) return null;
    const source = game.rivalId ? await ctx.db.get("games", game.rivalId) : null;
    return {
      yours: game.key === key,
      yourScore: source?.key === key ? total(source.answers) : null, // they played the five you sent them
      name: game.name || "Your friend", score: total(game.answers), of: game.cards.length, aiName: rivalById(game.ai)?.name ?? "",
      right: game.answers.filter((a, i) => a.side === cardById(game.cards[i])!.right).length,
    };
  },
});

export const next = mutation({
  args: { gameId: v.string(), key: v.string() },
  returns: v.null(),
  handler: async (ctx, { gameId, key }) => {
    const game = await mine(ctx, gameId, key);
    if (game && game.dealtAt === null && game.answers.length < game.cards.length) {
      await ctx.db.patch("games", game._id, { dealtAt: Date.now() });
    }
    return null;
  },
});

const asked = (c: Card) => ({ id: c.id, question: c.question, a: c.a, b: c.b, internetMs: internetMs(c) });

export const view = query({
  args: { gameId: v.string(), key: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      number: v.number(),
      of: v.number(),
      score: v.number(),
      aiScore: v.number(),
      aiId: v.string(),
      aiName: v.string(),
      asking: v.union(v.null(), v.object({ id: v.string(), question: v.string(), a: v.string(), b: v.string(), internetMs: v.number() })),
      shown: v.union(v.null(), v.object({
        id: v.string(), question: v.string(), claim: v.string(), right: v.boolean(), points: v.number(), bonus: v.number(), ms: v.number(), internetMs: v.number(),
        beatInternet: v.boolean(), proof: v.object({ url: v.string(), site: v.string(), quote: v.string() }), picture: v.union(v.string(), v.null()), survey,
        stake, ai: v.object({ claim: v.string(), right: v.boolean(), sure: stake, points: v.number() }),
        here: v.object({ right: v.number(), wrong: v.number() }),
      })),
      done: v.union(v.null(), v.object({
        right: v.number(), beatInternet: v.number(), marks: v.array(v.object({ right: v.boolean(), question: v.string(), answer: v.string(), picked: v.string(), stake, points: v.number(), wrong: v.number() })), quicker: v.number(),
        lineup: v.array(standing), plain: v.number(), // your score without the speed bonus, to be fair to the AIs
        rival: v.union(v.null(), v.object({ name: v.string(), score: v.number(), finished: v.boolean() })),
      })),
    }),
  ),
  handler: async (ctx, { gameId, key }) => {
    const game = await mine(ctx, gameId, key);
    if (!game) return null;
    const { cards, answers } = game;
    const ai = rivalById(game.ai) ?? HOUSE_RIVAL;
    const base = { aiId: ai.id, aiName: ai.name, number: Math.min(answers.length + (game.dealtAt === null ? 0 : 1), cards.length), of: cards.length, score: total(answers), aiScore: total(answers.map((_, i) => ({ points: aiPoints(ai, cardById(cards[i])!) }))) };
    if (game.dealtAt !== null) return { ...base, asking: asked(cardById(cards[answers.length])!), shown: null, done: null };
    const last = answers[answers.length - 1];
    const card = cardById(cards[answers.length - 1])!;
    const row = await ctx.db.query("tallies").withIndex("by_card", (q) => q.eq("card", card.id)).unique();
    const rows = answers.map((a, i) => ({ ok: a.side === cardById(cards[i])!.right, fast: a.side === cardById(cards[i])!.right && a.ms < internetMs(cardById(cards[i])!), saved: internetMs(cardById(cards[i])!) - a.ms }));
    const rival = game.rivalId ? await ctx.db.get("games", game.rivalId) : null;
    return {
      ...base,
      asking: null,
      shown: {
        id: card.id, question: card.question, claim: card.right === "a" ? card.a : card.b,
        right: last.side === card.right, points: last.points, bonus: last.side === card.right ? speedBonus(last.ms, internetMs(card)) : 0, ms: last.ms, internetMs: internetMs(card), beatInternet: rows[rows.length - 1].fast,
        proof: card.proof, picture: PICTURES[card.id] ?? null, survey: card.survey,
        ai: { claim: ai.picks[card.id].pick === "a" ? card.a : card.b, right: !slipsOn(ai, card), sure: ai.picks[card.id].sure, points: aiPoints(ai, card) }, stake: last.stake, here: { right: row?.right ?? 0, wrong: row?.wrong ?? 0 },
      },
      done: answers.length < cards.length ? null : {
        right: rows.filter((r) => r.ok).length, beatInternet: rows.filter((r) => r.fast).length, quicker: rows.reduce((n, r) => (r.fast ? n + r.saved : n), 0),
        marks: rows.map((r, i) => { const c = cardById(cards[i])!; return { right: r.ok, question: c.question, answer: c.right === "a" ? c.a : c.b, picked: answers[i].side === "a" ? c.a : c.b, stake: answers[i].stake, points: answers[i].points, wrong: c.survey.wrong }; }),
        lineup: lineup(cards), plain: answers.reduce((n, a, i) => n + points(a.side, a.stake, cardById(cards[i])!.right), 0),
        rival: rival && { name: rival.name || "Your friend", score: total(rival.answers), finished: rival.answers.length === rival.cards.length },
      },
    };
  },
});
