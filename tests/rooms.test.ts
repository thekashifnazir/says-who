import rateLimiter from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");
const owner = "owner-key-0123456789";
const v1 = "voter-key-0123456789";
const v2 = "voter-key-9876543210";
const words = { question: "Is Big Ben the bell or the tower?", a: "The bell", b: "The tower", aName: "Jo", bName: "Sam" };

function start() {
  const t = convexTest(schema, modules);
  rateLimiter.register(t);
  return t;
}
beforeEach(() => { vi.useFakeTimers(); });

it("plays the whole demo with no keys", async () => {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey: owner, demo: true });
  await t.mutation(api.rooms.openVote, { code, ownerKey: owner, ...words });
  await t.mutation(api.rooms.castVote, { code, voterKey: v1, side: "a" });
  await t.mutation(api.rooms.showProof, { code, ownerKey: owner });
  const room = await t.query(api.rooms.view, { code, voterKey: v1 });
  expect(room?.verdict?.outcome).toBe("a");
  expect(room?.split).toEqual({ a: 1, b: 0 });
  expect(room?.question).toContain("sharks");
});

it("keeps the running score and the verdict from phones until the reveal", async () => {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey: owner, demo: true });
  await t.mutation(api.rooms.openVote, { code, ownerKey: owner, ...words });
  await t.mutation(api.rooms.castVote, { code, voterKey: v1, side: "a" });
  const seen = await t.query(api.rooms.view, { code, voterKey: v2 });
  expect(seen).toMatchObject({ votes: 1, myVote: null, split: null, verdict: null });
  expect(JSON.stringify(seen)).not.toContain(owner);
  expect(JSON.stringify(seen)).not.toContain(v1);
});

it("counts one vote each, and lets people switch until the proof is up", async () => {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey: owner, demo: true });
  await expect(t.mutation(api.rooms.castVote, { code, voterKey: v1, side: "a" })).rejects.toThrow();
  await t.mutation(api.rooms.openVote, { code, ownerKey: owner, ...words });
  await t.mutation(api.rooms.castVote, { code, voterKey: v1, side: "a" });
  await t.mutation(api.rooms.castVote, { code, voterKey: v1, side: "b" });
  await t.mutation(api.rooms.castVote, { code, voterKey: v2, side: "b" });
  await t.mutation(api.rooms.showProof, { code, ownerKey: owner });
  expect((await t.query(api.rooms.view, { code }))?.split).toEqual({ a: 0, b: 2 });
  await expect(t.mutation(api.rooms.castVote, { code, voterKey: v1, side: "a" })).rejects.toThrow();
});

it("only listens to the host", async () => {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey: owner, demo: true });
  const ownerKey = "somebody-else-0123456789";
  await expect(t.mutation(api.rooms.openVote, { code, ownerKey, ...words })).rejects.toThrow("Only the host");
  await expect(t.mutation(api.rooms.showProof, { code, ownerKey })).rejects.toThrow("Only the host");
  await expect(t.mutation(api.rooms.hear, { code, ownerKey, transcript: "x" })).rejects.toThrow("Only the host");
});

it("a real argument waits for proof, and says so if the search fails", async () => {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey: owner, demo: false });
  await t.mutation(api.rooms.openVote, { code, ownerKey: owner, ...words });
  await expect(t.mutation(api.rooms.showProof, { code, ownerKey: owner })).rejects.toThrow("Still looking");
  await t.finishAllScheduledFunctions(vi.runAllTimers); // no keys here, so the search fails
  await t.mutation(api.rooms.showProof, { code, ownerKey: owner });
  expect(await t.query(api.rooms.view, { code })).toMatchObject({ phase: "proof", failed: true, verdict: null });
});

it("a late answer can't change a round that's finished", async () => {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey: owner, demo: true });
  await t.mutation(api.rooms.openVote, { code, ownerKey: owner, ...words });
  const roundId = (await t.query(api.rooms.view, { code }))!.roundId;
  await t.mutation(internal.rooms.saveVerdict, { roundId, verdict: null });
  await t.mutation(api.rooms.showProof, { code, ownerKey: owner });
  expect((await t.query(api.rooms.view, { code }))?.verdict?.outcome).toBe("a");
});

it("throws rooms away after a day", async () => {
  const t = start();
  const code = await t.mutation(api.rooms.create, { ownerKey: owner, demo: true });
  await t.mutation(api.rooms.openVote, { code, ownerKey: owner, ...words });
  await t.mutation(api.rooms.castVote, { code, voterKey: v1, side: "a" });
  await t.mutation(internal.rooms.tidy, {});
  expect(await t.query(api.rooms.view, { code })).not.toBeNull();
  vi.setSystemTime(Date.now() + 25 * 60 * 60 * 1000);
  await t.mutation(internal.rooms.tidy, {});
  expect(await t.query(api.rooms.view, { code })).toBeNull();
  expect(await t.run((ctx) => ctx.db.query("votes").collect())).toEqual([]);
});
