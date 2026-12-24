import { beforeEach, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { deal } from "../convex/solo";
import { points } from "../shared/scoring";
import { findOnPage } from "../shared/proof.ts";
import { BANK, cardById, internetMs } from "../shared/bank";
import { OPPONENTS, OUT_OF } from "../shared/opponents";
import { HOUSE_RIVAL, RIVALS } from "../shared/rivals";
import { jo, ownerKey, sam, start } from "./helpers";

beforeEach(() => { vi.useFakeTimers(); });

async function play() {
  const t = start();
  const gameId = await t.mutation(api.solo.start, { key: sam, name: "Sam", ai: "haiku", seen: [] });
  const view = async () => (await t.query(api.solo.view, { gameId, key: sam }))!;
  const answer = async (right: boolean, after = 1000, stake: 1 | 2 | 3 = 1) => {
    const card = cardById((await view()).asking!.id)!;
    vi.advanceTimersByTime(after);
    const side = right ? card.right : card.right === "a" ? "b" : "a";
    await t.mutation(api.solo.answer, { gameId, key: sam, card: card.id, side, stake });
    return card;
  };
  const next = () => t.mutation(api.solo.next, { gameId, key: sam });
  return { t, gameId, view, answer, next };
}

it("never sends the answer, proof or survey with the question", async () => {
  const { view } = await play();
  const game = await view();
  const card = cardById(game.asking!.id)!;
  expect(Object.keys(game.asking!).sort()).toEqual(["a", "b", "id", "internetMs", "question"]);
  expect(JSON.stringify(game)).not.toContain(card.proof.url);
  expect(game.aiScore).toBe(0);
});

it("beats the internet only if you're right and quicker, by the server's clock", async () => {
  const { view, answer, next } = await play();
  await answer(true, 1000, 3);
  expect((await view()).shown).toMatchObject({ right: true, points: 300 + (await view()).shown!.bonus, ms: 1000, beatInternet: true });
  const { shown, aiScore } = await view();
  expect(shown!.bonus).toBeGreaterThan(90);
  const first = shown!.points;
  expect(aiScore > 0).toBe(shown!.ai.right);
  await next();
  await answer(true, 120_000);
  expect((await view()).shown).toMatchObject({ right: true, points: 100, bonus: 0, beatInternet: false });
  await next();
  await answer(false, 500, 2);
  expect(await view()).toMatchObject({ score: first + 100 - 150, shown: { right: false, points: -150, beatInternet: false } });
});

it("finishes after five, counts everyone, and lets a friend play the same five", async () => {
  const { t, gameId, view, answer, next } = await play();
  for (let i = 0; i < 5; i++) { await answer(i !== 2); if (i < 4) await next(); }
  const { done, score } = await view();
  expect(done).toMatchObject({ right: 4, beatInternet: 4, rival: null });
  expect(done!.marks.map((m) => m.right)).toEqual([true, true, false, true, true]);
  expect(score).toBeGreaterThan(400 + 4 * 90); // a wrong guess costs nothing
  await t.mutation(api.solo.sign, { gameId, key: jo, name: "Not Sam" });
  expect(await t.query(api.solo.challenge, { gameId, key: jo })).toMatchObject({ name: "Sam", score, right: 4, of: 5 });
  expect(await t.query(api.solo.challenge, { gameId: "nonsense", key: jo })).toBeNull();
  const rows = await t.run((ctx) => ctx.db.query("tallies").collect());
  expect(rows.reduce((n, r) => n + r.right, 0)).toBe(4);
  expect(rows.reduce((n, r) => n + r.wrong, 0)).toBe(1);
  const theirs = await t.mutation(api.solo.start, { key: jo, name: "Jo", ai: "sonnet", seen: [], against: gameId });
  expect((await t.run((ctx) => ctx.db.get("games", theirs)))?.cards).toEqual((await t.run((ctx) => ctx.db.query("games").first()))!.cards);
});

it("a double tap counts once, and nobody can play somebody else's game", async () => {
  const { t, gameId, view } = await play();
  const { id } = (await view()).asking!;
  const tap = { gameId, key: sam, card: id, side: "a" as const, stake: 1 as const };
  await t.mutation(api.solo.answer, tap);
  await t.mutation(api.solo.answer, tap);
  expect((await view()).number).toBe(1);
  expect(await t.query(api.solo.view, { gameId, key: jo })).toBeNull();
  await expect(t.mutation(api.solo.answer, { ...tap, key: jo })).rejects.toThrow("That game has gone");
});

it("doesn't repeat questions until they run out", () => {
  const first = deal(Math.random);
  expect(new Set(first).size).toBe(5);
  for (let i = 0; i < 200; i++) {
    const hand = deal(Math.random, first);
    const again = hand.filter((id) => first.includes(id));
    expect(hand).toHaveLength(5);
    expect(again.every((id) => HOUSE_RIVAL.picks[id].pick !== cardById(id)!.right)).toBe(true);
    // Five right and sworn on always beats the AI.
    const ai = hand.reduce((n, id) => n + points(HOUSE_RIVAL.picks[id].pick, HOUSE_RIVAL.picks[id].sure, cardById(id)!.right), 0);
    expect(ai).toBeLessThan(1500);
  }
  expect(deal(Math.random, BANK.map((c) => c.id))).toHaveLength(5);
});

it("gives a room one, hides the survey until the end, and doesn't repeat it", async () => {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey, demo: false });
  const me = { code, ownerKey };
  const run = () => t.finishAllScheduledFunctions(() => vi.advanceTimersByTime(500));
  const seen = new Set<string>();
  for (let i = 0; i < 3; i++) {
    await t.mutation(api.argue.giveUsOne, me);
    const asked = (await t.query(api.rooms.view, { code }))!;
    const card = BANK.find((c) => c.question === asked.question)!;
    expect(JSON.stringify(asked)).not.toContain(card.survey.url);
    seen.add(card.id);
    await run();
    await t.mutation(api.votes.reveal, me);
    await run();
    expect((await t.query(api.rooms.view, { code }))?.reveal).toMatchObject({ beat: 3, survey: { wrong: card.survey.wrong }, verdict: { outcome: card.right } });
    await t.mutation(api.argue.next, me);
  }
  expect(seen.size).toBe(3);
});

it("the bank is sound: one right side, a real sentence, a survey with its source", () => {
  expect(new Set(BANK.map((c) => c.id)).size).toBe(BANK.length);
  for (const c of BANK) {
    expect(c.a).not.toBe(c.b);
    expect(findOnPage(c.proof.quote, `Before.\n${c.proof.quote}\nAfter.`).ok, c.id).toBe(true);
    expect(c.survey.wrong).toBeGreaterThan(0);
    expect(c.survey.wrong).toBeLessThan(100);
    expect(c.survey.url).toMatch(/^https:/);
    expect(internetMs(c), c.id).toBeGreaterThan(1000);
  }
});

it("the opponents' scores on the start screen are the real ones", () => {
  expect(OPPONENTS.map((o) => [o.id, o.name, o.right])).toEqual(RIVALS.map((r) => [r.id, r.name, r.right]));
  expect(OUT_OF).toBe(BANK.length);
  for (const r of RIVALS) {
    expect(Object.keys(r.picks).sort()).toEqual(BANK.map((c) => c.id).sort());
    expect(BANK.filter((c) => r.picks[c.id].pick === c.right)).toHaveLength(r.right);
  }
});

it("makes swearing on it a real bet", () => {
  const worth = (sure: 1 | 2 | 3, chance: number) => chance * points("a", sure, "a") + (1 - chance) * points("b", sure, "a");
  const best = (chance: number) => ([1, 2, 3] as const).reduce((x, y) => (worth(y, chance) > worth(x, chance) ? y : x));
  expect([0.5, 0.65, 0.8].map(best)).toEqual([1, 2, 3]);
});
