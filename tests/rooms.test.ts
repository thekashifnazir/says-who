import { beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { allowed } from "../convex/limits";
import { points } from "../shared/scoring";
import { jo, ownerKey, sam, start, words } from "./helpers";

beforeEach(() => { vi.useFakeTimers(); });

/** A demo room with two players in, voting open and the replayed search finished. */
async function voting() {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey, demo: true });
  const me = { code, ownerKey };
  const samId = await t.mutation(api.presence.join, { code, key: sam, name: "Sam" });
  const joId = await t.mutation(api.presence.join, { code, key: jo, name: "Jo" });
  await t.mutation(api.argue.openVote, { ...me, ...words });
  const view = async () => (await t.query(api.rooms.view, { code }))!;
  const vote = (key: string, side: "a" | "b", stake: 1 | 2 | 3) => t.mutation(api.votes.cast, { code, key, side, stake });
  const ready = () => t.finishAllScheduledFunctions(() => vi.advanceTimersByTime(500));
  return { t, code, me, samId, joId, view, vote, ready };
}

it("plays the whole demo with no keys, and scores it", async () => {
  const { t, me, samId, joId, view, vote, ready } = await voting();
  await vote(sam, "a", 3);
  await vote(jo, "b", 2);
  await expect(t.mutation(api.votes.reveal, me)).rejects.toThrow("Still looking");
  await ready();
  await t.mutation(api.votes.reveal, me);
  // The server sets the pace: picks, then the line, then the scores.
  let room = await view();
  expect(room.reveal).toMatchObject({ beat: 0, verdict: null });
  expect(room.players.map((p) => p.score)).toEqual([0, 0]);
  await ready();
  room = await view();
  expect(room.reveal?.beat).toBe(3);
  expect(room.reveal?.verdict?.outcome).toBe("a");
  expect(room.reveal?.results).toEqual([
    { playerId: samId, side: "a", stake: 3, points: 300 },
    { playerId: joId, side: "b", stake: 2, points: -150 },
  ]);
  expect(room.players.map((p) => p.score)).toEqual([300, -150]);
  expect(room.versus).toEqual({ room: 0, internet: 0 }); // one right, one wrong: nobody's point
  await t.mutation(api.votes.reveal, me); // a second tap changes nothing
  expect((await view()).players[0].score).toBe(300);
});

it("sends no picks, scores or verdict before the reveal", async () => {
  const { t, code, view, vote, ready } = await voting();
  await vote(sam, "a", 3);
  await ready();
  const room = await view();
  expect(room).toMatchObject({ votesIn: 1, reveal: null, search: { step: "done" } });
  expect(room.players.map((p) => p.voted)).toEqual([true, false]);
  const sent = JSON.stringify(room);
  for (const secret of [ownerKey, sam, jo, "Scientific", '"side"', '"votes"']) expect(sent).not.toContain(secret);
  expect(await t.query(api.votes.mine, { code, key: jo })).toMatchObject({ vote: null });
  expect(await t.query(api.votes.mine, { code, key: sam })).toMatchObject({ vote: { side: "a", stake: 3 } });
});

it("keeps the running totals right when people switch", async () => {
  const { t, view, vote } = await voting();
  await vote(sam, "a", 1);
  await vote(sam, "b", 1);
  await vote(sam, "b", 3);
  await vote(jo, "b", 1);
  const { roundId, votesIn } = await view();
  expect(votesIn).toBe(2);
  expect((await t.run((ctx) => ctx.db.get("rounds", roundId)))?.votes).toEqual({ a: 0, b: 2 });
});

it("shows the search moving without saying who's winning", async () => {
  const { t, view } = await voting();
  expect((await view()).search).toMatchObject({ step: "searching", sites: [] });
  vi.advanceTimersByTime(1600);
  await t.finishInProgressScheduledFunctions();
  const room = await view();
  expect(room.search).toMatchObject({ step: "reading", sites: ["scientificamerican.com", "britannica.com", "skyatnightmagazine.com"] });
  expect(room.reveal).toBeNull();
});

it("only listens to the host, and only counts people who've joined", async () => {
  const { t, code, vote } = await voting();
  const fake = { code, ownerKey: "x".repeat(32) };
  await expect(t.mutation(api.votes.reveal, fake)).rejects.toThrow("Only the host");
  await expect(t.mutation(api.argue.next, fake)).rejects.toThrow("Only the host");
  await expect(vote("z".repeat(32), "a", 1)).rejects.toThrow("Join the room first");
});

it("coming back keeps your face, and names are tidied", async () => {
  const { t, code, samId, view } = await voting();
  expect(await t.mutation(api.presence.join, { code, key: sam, name: "  Samantha   the Great and Good " })).toBe(samId);
  const { players } = await view();
  expect(players).toHaveLength(2);
  expect(players[0].name).toBe("Samantha the G");
  await expect(t.mutation(api.presence.join, { code, key: "n".repeat(32), name: "  " })).rejects.toThrow("Pop a name in");
});

it("the host can take somebody out, and their pick goes too", async () => {
  const { t, me, samId, view, vote } = await voting();
  await vote(sam, "a", 1);
  await expect(t.mutation(api.presence.remove, { ...me, ownerKey: "x".repeat(32), playerId: samId })).rejects.toThrow("Only the host");
  await t.mutation(api.presence.remove, { ...me, playerId: samId });
  expect(await view()).toMatchObject({ votesIn: 0, players: [{ name: "Jo" }] });
});

it("heckles bounce on the big screen, but not for ever, and phones aren't sent them", async () => {
  const { t, code, view } = await voting();
  const before = await view();
  for (let i = 0; i < 20; i++) await t.mutation(api.presence.heckle, { code, key: sam, kind: "clap" });
  expect(await t.query(api.presence.heckles, { code })).toMatchObject([{ kind: "clap", count: 6 }]);
  expect(await view()).toEqual(before);
});

it("knows who's here, and won't let you pretend to be in the room", async () => {
  const { t, code, samId } = await voting();
  const beat = { roomId: code, sessionId: "one", interval: 10_000 };
  const { roomToken } = await t.mutation(api.presence.heartbeat, { ...beat, userId: `${samId}|${sam}` });
  expect(await t.query(api.presence.list, { roomToken })).toMatchObject([{ userId: samId, online: true }]);
  await expect(t.mutation(api.presence.heartbeat, { ...beat, userId: "somebody" })).rejects.toThrow("not in this room");
  await expect(t.mutation(api.presence.heartbeat, { ...beat, userId: `${samId}|${"x".repeat(32)}` })).rejects.toThrow("not in this room");
  await expect(t.mutation(api.presence.heartbeat, { ...beat, userId: "host" })).rejects.toThrow("not in this room");
});

it("throws everything away after a day", async () => {
  const { t, code, vote } = await voting();
  await vote(sam, "a", 1);
  await t.mutation(internal.rooms.tidy, {});
  expect(await t.query(api.rooms.view, { code })).not.toBeNull();
  vi.setSystemTime(Date.now() + 25 * 60 * 60 * 1000);
  await t.mutation(internal.rooms.tidy, {});
  for (const table of ["rooms", "rounds", "votes", "players"] as const) {
    expect(await t.run((ctx) => ctx.db.query(table).collect())).toEqual([]);
  }
});

it("pays more the surer you are, and nothing if it can't be settled", () => {
  expect([points("a", 1, "a"), points("a", 3, "a"), points("b", 3, "a")]).toEqual([100, 300, -400]);
  expect([points("a", 2, "both_wrong"), points("a", 3, "cant_settle"), points("a", 3, undefined)]).toEqual([-150, 0, 0]);
});

it("a rush on live rooms can't close the demo, and one room can't use everyone's checks", async () => {
  const t = start();
  for (let i = 0; i < 1000; i++) await t.mutation(api.rooms.create, { ownerKey, demo: false });
  await expect(t.mutation(api.rooms.create, { ownerKey, demo: false })).rejects.toThrow("Too many rooms");
  const code = await t.mutation(api.rooms.create, { ownerKey, demo: true });
  const got = await t.run(async (ctx) => {
    let ok = 0;
    for (let i = 0; i < 20; i++) if (await allowed(ctx, "listen", code)) ok++;
    return ok;
  });
  expect(got).toBe(5);
});

it("keeps score between the room and the internet, without giving it away early", async () => {
  const { t, me, view, vote, ready } = await voting();
  await vote(sam, "b", 1); await vote(jo, "b", 1); // both wrong
  await ready();
  await t.mutation(api.votes.reveal, me);
  expect((await view()).versus).toEqual({ room: 0, internet: 0 });
  await ready();
  expect((await view()).versus).toEqual({ room: 0, internet: 1 });
});

it("fills the demo room with two scripted players, who vote, then go home", async () => {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey, demo: true, crowd: true });
  const me = { code, ownerKey };
  const view = async () => (await t.query(api.rooms.view, { code }))!;
  const ready = () => t.finishAllScheduledFunctions(() => vi.advanceTimersByTime(500));
  await t.mutation(api.presence.join, { code, key: sam, name: "You" });
  await t.mutation(api.argue.openVote, { ...me, ...words });
  await ready();
  expect((await view()).players.map((p) => [p.name, p.scripted, p.voted])).toEqual([["Priya", true, true], ["Kofi", true, true], ["You", false, false]]);
  await t.mutation(api.votes.reveal, me); await ready();
  expect((await view()).players.map((p) => p.score)).toEqual([-400, 200, 0]);
  await t.mutation(api.argue.next, me);
  expect(await view()).toMatchObject({ players: [], number: 1, demo: false, versus: { room: 0, internet: 0 } });
});
