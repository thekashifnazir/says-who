import { beforeEach, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { BANK } from "../shared/bank";
import { LINES } from "../shared/lines";
import { RIVALS } from "../shared/rivals";
import { QUIZ } from "../shared/scoring";
import { jo, ownerKey, sam, start } from "./helpers";

beforeEach(() => { vi.useFakeTimers(); });

async function quiz() {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey, demo: false, quiz: true });
  const host = { code, ownerKey };
  const join = (key: string, name: string) => t.mutation(api.presence.join, { code, key, name });
  const view = async () => (await t.query(api.rooms.view, { code }))!;
  const card = async () => { const { question } = await view(); return BANK.find((c) => c.question === question)!; };
  const pick = async (key: string, right: boolean, stake: 1 | 2 | 3 = 1) => { const c = await card(); await t.mutation(api.votes.cast, { code, key, stake, side: right ? c.right : c.right === "a" ? "b" : "a" }); };
  const wait = async (seconds: number) => { for (let i = 0; i < seconds * 2; i++) { vi.advanceTimersByTime(500); await t.finishInProgressScheduledFunctions(); } };
  return { t, code, host, join, view, card, pick, wait };
}

it("waits for the host, then runs all ten questions by itself and crowns somebody", async () => {
  const { t, host, join, view, card, pick, wait } = await quiz();
  await join(sam, "Sam"); await join(jo, "Jo");
  expect(await view()).toMatchObject({ phase: "talk", quiz: QUIZ.questions, lineup: [] });
  await t.mutation(api.quiz.begin, host);
  const asked = new Set<string>();
  for (let n = 1; n <= QUIZ.questions; n++) {
    expect(await view()).toMatchObject({ phase: "vote", number: n });
    expect(JSON.stringify(await view())).not.toContain((await card()).proof.quote);
    asked.add((await card()).id);
    await pick(sam, true); await pick(jo, false);
    await wait(2); // everybody's in, so it doesn't sit out the clock
    expect((await view()).phase).toBe("proof");
    await wait(8 + QUIZ.reading);
  }
  const end = await view();
  expect(asked.size).toBe(QUIZ.questions);
  expect(end.phase).toBe("final");
  expect(end.players.map((p) => p.score)).toEqual([1000, 0]);
  expect(end.lineup).toHaveLength(RIVALS.length);
  expect(end.lineup.map((r) => r.score)).toEqual(end.lineup.map((r) => r.score).sort((x, y) => y - x));
  await t.mutation(api.argue.newGame, host);
  expect(await view()).toMatchObject({ phase: "talk", number: 1, lineup: [] });
  expect((await view()).players.every((p) => p.score === 0)).toBe(true);
});

it("shows the answer when time's up, even if somebody's gone quiet", async () => {
  const { t, host, join, view, pick, wait } = await quiz();
  await join(sam, "Sam"); await join(jo, "Jo");
  await t.mutation(api.quiz.begin, host);
  await pick(sam, true, 2);
  await wait(QUIZ.seconds - 2);
  expect((await view()).phase).toBe("vote");
  await wait(3);
  expect((await view()).phase).toBe("proof");
  await expect(pick(jo, true)).rejects.toThrow("Voting is closed");
});

it("the host can hurry it along, once, and nobody else can", async () => {
  const { t, code, host, join, view, pick, wait } = await quiz();
  await join(sam, "Sam");
  await t.mutation(api.quiz.begin, host);
  await t.mutation(api.quiz.begin, host); // a double tap
  expect((await view()).number).toBe(1);
  await pick(sam, true);
  await wait(2);
  await t.mutation(api.quiz.next, host); // too early: the proof isn't up yet
  expect((await view()).number).toBe(1);
  await wait(9);
  await expect(t.mutation(api.quiz.next, { code, ownerKey: sam })).rejects.toThrow("Only the host");
  await t.mutation(api.quiz.next, host);
  await t.mutation(api.quiz.next, host);
  expect(await view()).toMatchObject({ number: 2, phase: "vote" });
  await wait(QUIZ.reading); // the old timer goes off and finds nothing to do
  expect(await view()).toMatchObject({ number: 2, phase: "vote" });
});

it("every spoken line has a recording, and no recording is left over", () => {
  const files = Object.keys(import.meta.glob("../public/voice/*.mp3")).map((f) => f.split("/").at(-1)!.replace(".mp3", "")).sort();
  expect(files).toEqual(Object.entries(LINES).flatMap(([m, l]) => l.map((_, i) => `${m}-${i + 1}`)).sort());
});

it("doesn't wait for a phone that's gone, but does wait for one that's still here", async () => {
  const { t, code, host, join, view, pick, wait } = await quiz();
  const samId = await join(sam, "Sam"), joId = await join(jo, "Jo");
  const beat = (id: string, key: string) => t.mutation(api.presence.heartbeat, { roomId: code, sessionId: key, interval: 10_000, userId: `${id}|${key}` });
  await beat(samId, sam);
  const { sessionToken } = await beat(joId, jo);
  await t.mutation(api.quiz.begin, host);
  await pick(sam, true);
  await wait(2);
  expect((await view()).phase).toBe("vote");
  await t.mutation(api.presence.disconnect, { sessionToken });
  await pick(sam, true);
  await wait(2);
  expect((await view()).phase).toBe("proof");
});

it("gets through a quiz question's proof in seven seconds, not ten", async () => {
  const { t, host, join, view, pick, wait } = await quiz();
  await join(sam, "Sam");
  await t.mutation(api.quiz.begin, host);
  await pick(sam, true);
  await wait(7);
  expect((await view()).reveal?.beat).toBe(3);
});
