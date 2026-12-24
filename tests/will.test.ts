import { beforeEach, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { BANK } from "../shared/bank";
import { DEBATES } from "../shared/debates";
import { jo, ownerKey, sam, start } from "./helpers";

beforeEach(() => { vi.useFakeTimers(); });
const ann = "a".repeat(32);

async function debate() {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey, demo: false });
  const me = { code, ownerKey };
  const ids = [];
  for (const [key, name] of [[sam, "Sam"], [jo, "Jo"], [ann, "Ann"]]) ids.push(await t.mutation(api.presence.join, { code, key, name }));
  await t.mutation(api.argue.giveUsOne, { ...me, opinion: true });
  const view = async () => (await t.query(api.rooms.view, { code }))!;
  const vote = (key: string, side: "a" | "b") => t.mutation(api.votes.cast, { code, key, side, stake: 1 });
  const again = (key: string, side: "a" | "b") => t.mutation(api.will.again, { code, key, side });
  const wait = async (ms: number) => { vi.advanceTimersByTime(ms); await t.finishInProgressScheduledFunctions(); };
  return { t, code, me, ids, view, vote, again, wait };
}

it("gives the win to whoever changes the most minds, not the bigger side", async () => {
  const { t, me, ids, view, vote, again, wait } = await debate();
  expect(DEBATES.map((d) => d.question)).toContain((await view()).question);
  await expect(t.mutation(api.will.start, me)).rejects.toThrow("pick a side first");
  await vote(sam, "a"); await vote(jo, "a"); await vote(ann, "b");
  await t.mutation(api.will.start, me);
  expect((await view()).will).toMatchObject({ turn: "a", before: { a: 0, b: 0 } }); // no hint of the count
  await expect(again(sam, "b")).rejects.toThrow("closed");
  await wait(20_001);
  expect((await view()).will?.turn).toBe("b");
  await wait(20_001);
  expect((await view()).will?.turn).toBe("vote");
  await again(sam, "b");
  expect((await view()).will?.movers).toEqual([]);
  await wait(15_001);
  expect((await view()).will).toMatchObject({ turn: "done", movers: [{ playerId: ids[0], to: "b" }], before: { a: 2, b: 1 }, after: { a: 1, b: 2 } });
  const speaker = (await view()).will!.speakers.b;
  expect(speaker).toBe(ids[2]); // the only one on that side
  expect((await view()).players.map((p) => p.score)).toEqual([0, 0, 100]); // paid for the mind they changed
  await expect(again(jo, "b")).rejects.toThrow("closed");
  await t.mutation(api.presence.remove, { ...me, playerId: ids[1] }); // the result stays as it was
  expect((await view()).will).toMatchObject({ before: { a: 2, b: 1 }, after: { a: 1, b: 2 } });
  await t.mutation(api.argue.next, me);
  expect(await view()).toMatchObject({ phase: "talk", number: 2, will: null });
});

it("lets the host move on early, one turn per tap, and old timers do nothing", async () => {
  const { t, me, view, vote, wait } = await debate();
  await vote(sam, "a"); await vote(jo, "b");
  await t.mutation(api.will.start, me);
  await t.mutation(api.will.skip, { ...me, turn: "a" });
  await t.mutation(api.will.skip, { ...me, turn: "a" });
  expect((await view()).will?.turn).toBe("b");
  await wait(19_000);
  expect((await view()).will?.turn).toBe("b");
  await expect(t.mutation(api.will.skip, { ...me, ownerKey: "x".repeat(32), turn: "b" })).rejects.toThrow("host");
});

it("won't reopen something the proof settled", async () => {
  const { t, me, vote } = await debate();
  await vote(sam, "a");
  await t.run(async (ctx) => {
    const round = (await ctx.db.query("rounds").first())!;
    await ctx.db.patch("rounds", round._id, { phase: "proof", beat: 3, opinion: false, verdict: { outcome: "a", reason: "", proofs: [], thrownOut: 0 } });
  });
  await expect(t.mutation(api.will.start, me)).rejects.toThrow("already settled");
});

it("never searches the web for a matter of taste", async () => {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey, demo: false });
  await t.mutation(api.argue.openVote, { code, ownerKey, question: "Tea or coffee?", a: "Tea", b: "Coffee", aName: "", bName: "", opinion: true });
  expect(await t.query(api.rooms.view, { code })).toMatchObject({ phase: "vote", opinion: true, search: null });
});

it("makes somebody argue the other side when everyone agrees", async () => {
  const { t, me, ids, view, vote, again } = await debate();
  await vote(sam, "b"); await vote(jo, "b");
  await t.mutation(api.will.start, me);
  const { will } = await view();
  expect(will).toMatchObject({ turn: "a", devil: true, speakers: { b: null } });
  expect(ids.slice(0, 2)).toContain(will!.speakers.a);
  await t.mutation(api.will.skip, { ...me, turn: "a" });
  expect((await view()).will?.turn).toBe("vote"); // straight to it, nobody needs the case for what they think already
  await again(will!.speakers.a === ids[0] ? jo : sam, "a");
  await t.mutation(api.will.skip, { ...me, turn: "vote" });
  expect((await view()).players.map((p) => p.score).sort()).toEqual([0, 0, 100]);
});

it("skips an empty side if there's nobody to argue it, and latecomers don't count as won over", async () => {
  const { t, me, view, vote, again } = await debate();
  await vote(sam, "b");
  await t.mutation(api.will.start, me);
  expect((await view()).will?.turn).toBe("b");
  await t.mutation(api.will.skip, { ...me, turn: "b" });
  await again(ann, "a"); await again(ann, "b");
  await t.mutation(api.will.skip, { ...me, turn: "vote" });
  expect((await view()).will).toMatchObject({ movers: [], after: { a: 0, b: 2 }, before: { a: 0, b: 1 } });
});

it("crowns whoever reaches the target, then starts everyone again from nothing", async () => {
  const { t, me, ids, view, vote } = await debate();
  await vote(sam, "a");
  await t.mutation(api.will.start, me);
  for (const turn of ["a", "vote"] as const) await t.mutation(api.will.skip, { ...me, turn });
  await t.mutation(api.argue.crown, me);
  expect((await view()).phase).toBe("will"); // nobody's there yet
  await t.run((ctx) => ctx.db.patch("players", ids[1], { score: 1000 }));
  await t.mutation(api.argue.crown, me);
  expect((await view()).phase).toBe("final");
  await t.mutation(api.argue.newGame, me);
  expect(await view()).toMatchObject({ phase: "talk", number: 2 });
  expect((await view()).players.every((p) => p.score === 0)).toBe(true);
});

it("tells two people with the same name apart", async () => {
  const { t, code, view } = await debate();
  await t.mutation(api.presence.join, { code, key: "z".repeat(32), name: "sam" });
  const { players } = await view();
  expect(players.map((p) => p.name)).toContain("sam 2");
  expect(new Set(players.map((p) => p.face)).size).toBe(4);
});

it("moves on if the speaker is taken out, and a latecomer leaving doesn't upset the count", async () => {
  const { t, me, ids, view, vote, again } = await debate();
  await vote(sam, "a"); await vote(jo, "b");
  await t.mutation(api.will.start, me);
  await t.mutation(api.presence.remove, { ...me, playerId: ids[0] });
  expect((await view()).will).toMatchObject({ turn: "b", speakers: { a: null, b: ids[1] } });
  await t.mutation(api.will.skip, { ...me, turn: "b" });
  await again(ann, "a");
  await t.mutation(api.presence.remove, { ...me, playerId: ids[2] });
  await t.mutation(api.will.skip, { ...me, turn: "vote" });
  expect((await view()).will).toMatchObject({ before: { a: 0, b: 1 }, after: { a: 0, b: 1 } });
});

it("matches a long typed name to its player, and never gives one person both pitches", async () => {
  const { t, code, me, ids, view, vote } = await debate();
  await t.mutation(api.presence.join, { code, key: sam, name: "Christopher Smith" });
  await vote(sam, "b"); await vote(jo, "b");
  await t.run(async (ctx) => { const r = (await ctx.db.query("rounds").first())!; await ctx.db.patch("rounds", r._id, { aName: "Christopher Smith" }); });
  await t.mutation(api.will.start, me);
  expect((await view()).will?.speakers).toEqual({ a: ids[0], b: ids[1] });
});

/** A question with a right answer: vote, pitch, vote again, and only then the proof. */
async function fact() {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey, demo: false });
  const me = { code, ownerKey };
  const ids = [];
  for (const [key, name] of [[sam, "Sam"], [jo, "Jo"], [ann, "Ann"]]) ids.push(await t.mutation(api.presence.join, { code, key, name }));
  await t.mutation(api.argue.giveUsOne, me);
  const view = async () => (await t.query(api.rooms.view, { code }))!;
  const { question } = await view();
  const yes = BANK.find((c) => c.question === question)!.right;
  const no = yes === "a" ? ("b" as const) : ("a" as const);
  const vote = (key: string, side: "a" | "b", stake: 1 | 2 | 3 = 1) => t.mutation(api.votes.cast, { code, key, side, stake });
  const wait = async (ms: number) => { for (let i = 0; i < ms; i += 500) { vi.advanceTimersByTime(500); await t.finishInProgressScheduledFunctions(); } };
  const talk = async () => { await t.mutation(api.will.start, me); while ((await view()).will!.turn !== "vote") await t.mutation(api.will.skip, { ...me, turn: (await view()).will!.turn }); };
  return { t, code, me, ids, view, yes, no, vote, wait, talk };
}

it("pays a bluffer for minds changed, and moves the bet of whoever fell for it", async () => {
  const { t, code, me, ids, view, yes, no, vote, wait, talk } = await fact();
  await vote(sam, no, 1); await vote(jo, yes, 3); await vote(ann, yes, 1);
  await talk();
  await t.mutation(api.will.again, { code, key: jo, side: no }); // Sam's bluff works on Jo
  await t.mutation(api.will.skip, { ...me, turn: "vote" });
  const moved = await view();
  expect(moved.will).toMatchObject({ turn: "done", proofNext: true });
  expect(moved.players.map((p) => p.score)).toEqual([100, 0, 0]);
  const quote = BANK.find((c) => c.question === moved.question)!.proof.quote;
  expect(JSON.stringify(moved)).not.toContain(quote); // still no hint of who's right
  await t.mutation(api.argue.next, me); // the proof can't be skipped by mistake
  expect((await view()).phase).toBe("will");
  await t.mutation(api.votes.reveal, me);
  expect((await view()).reveal?.swayed).toBeNull();
  await wait(9000);
  const end = await view();
  expect(end.players.map((p) => p.score)).toEqual([100, -400, 100]); // Jo's bet went with the switch
  expect(end.reveal?.results.find((r) => r.playerId === ids[1])).toMatchObject({ side: no, points: -400 });
  expect(end.reveal?.swayed?.movers).toEqual([{ playerId: ids[1], to: no }]);
  await expect(t.mutation(api.will.start, me)).rejects.toThrow("already settled");
  await t.mutation(api.argue.next, me);
  expect(await view()).toMatchObject({ phase: "talk", number: 2 });
});

it("can go straight to the proof, and never pitches in a quick quiz", async () => {
  const { t, me, view, yes, vote } = await fact();
  await vote(sam, yes);
  await t.mutation(api.votes.reveal, me);
  expect((await view()).phase).toBe("proof");
  const code = await t.mutation(api.rooms.create, { ownerKey, demo: false, quiz: true });
  await t.mutation(api.presence.join, { code, key: sam, name: "Sam" });
  await t.mutation(api.quiz.begin, { code, ownerKey });
  await t.mutation(api.votes.cast, { code, key: sam, side: "a", stake: 1 });
  await expect(t.mutation(api.will.start, { code, ownerKey })).rejects.toThrow("already settled");
});
