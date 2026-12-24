import { ConvexError, v } from "convex/values";
import { BANK, cardById, internetMs, type Card } from "../shared/bank.ts";
import { HOUSE_RIVAL, rivalById, type Rival } from "../shared/rivals.ts";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { checkKey, trimTo } from "./lib/host.ts";
import { limits } from "./limits";
import { side, stake, survey } from "./schema";
import { points } from "./votes";

/**
 * Five quick arguments against the clock, on your own. You answer from memory
 * while the internet looks it up. The server keeps the answers and the time, so
 * "you beat the internet" can't be faked from the browser.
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

const total = (answers: { points: number }[]) => answers.reduce((sum, a) => Math.max(0, sum + a.points), 0);

/** A new hand. With a friend's game id you get their five, so it's a fair fight. */
export const start = mutation({
  args: { key: v.string(), name: v.string(), against: v.optional(v.string()), ai: v.string(), seen: v.array(v.string()) },
  returns: v.id("games"),
  handler: async (ctx, { key, name, against, ai, seen }) => {
    checkKey(key);
    const { ok } = await limits.limit(ctx, "createDemo");
    if (!ok) throw new ConvexError("Too many games today. Try again tomorrow.");
    const rivalId = against ? ctx.db.normalizeId("games", against) : null;
    const rival = rivalId ? await ctx.db.get("games", rivalId) : null;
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
    const right = cardById(card)!.right === pick;
    await ctx.db.patch("games", game._id, {
      answers: [...game.answers, { side: pick, stake: sure, points: points(pick, sure, cardById(card)!.right), ms: Date.now() - game.dealtAt }],
      dealtAt: null,
    });
    await tally(ctx, card, right);
    return null;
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

const aiPoints = (ai: Rival, c: Card) => points(ai.picks[c.id].pick, ai.picks[c.id].sure, c.right);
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
      aiName: v.string(),
      asking: v.union(v.null(), v.object({ id: v.string(), question: v.string(), a: v.string(), b: v.string(), internetMs: v.number() })),
      shown: v.union(v.null(), v.object({
        id: v.string(), question: v.string(), claim: v.string(), right: v.boolean(), points: v.number(), ms: v.number(), internetMs: v.number(),
        beatInternet: v.boolean(), proof: v.object({ url: v.string(), site: v.string(), quote: v.string() }), survey,
        ai: v.object({ claim: v.string(), right: v.boolean(), sure: stake }),
        here: v.object({ right: v.number(), wrong: v.number() }),
      })),
      done: v.union(v.null(), v.object({
        right: v.number(), beatInternet: v.number(), marks: v.array(v.boolean()), cards: v.array(v.string()),
        rival: v.union(v.null(), v.object({ name: v.string(), score: v.number(), finished: v.boolean() })),
      })),
    }),
  ),
  handler: async (ctx, { gameId, key }) => {
    const game = await mine(ctx, gameId, key);
    if (!game) return null;
    const { cards, answers } = game;
    const ai = rivalById(game.ai) ?? HOUSE_RIVAL;
    const base = { aiName: ai.name, number: Math.min(answers.length + (game.dealtAt === null ? 0 : 1), cards.length), of: cards.length, score: total(answers), aiScore: total(answers.map((_, i) => ({ points: aiPoints(ai, cardById(cards[i])!) }))) };
    if (game.dealtAt !== null) return { ...base, asking: asked(cardById(cards[answers.length])!), shown: null, done: null };
    const last = answers[answers.length - 1];
    const card = cardById(cards[answers.length - 1])!;
    const row = await ctx.db.query("tallies").withIndex("by_card", (q) => q.eq("card", card.id)).unique();
    const rows = answers.map((a, i) => ({ ok: a.points > 0, fast: a.points > 0 && a.ms < internetMs(cardById(cards[i])!) }));
    const rival = game.rivalId ? await ctx.db.get("games", game.rivalId) : null;
    return {
      ...base,
      asking: null,
      shown: {
        id: card.id, question: card.question, claim: card.right === "a" ? card.a : card.b,
        right: last.points > 0, points: last.points, ms: last.ms, internetMs: internetMs(card), beatInternet: rows[rows.length - 1].fast,
        proof: card.proof, survey: card.survey,
        ai: { claim: ai.picks[card.id].pick === "a" ? card.a : card.b, right: !slipsOn(ai, card), sure: ai.picks[card.id].sure }, here: { right: row?.right ?? 0, wrong: row?.wrong ?? 0 },
      },
      done: answers.length < cards.length ? null : {
        right: rows.filter((r) => r.ok).length, beatInternet: rows.filter((r) => r.fast).length, marks: rows.map((r) => r.ok), cards,
        rival: rival && { name: rival.name || "Your friend", score: total(rival.answers), finished: rival.answers.length === rival.cards.length },
      },
    };
  },
});
