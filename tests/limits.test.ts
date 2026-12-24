import { existsSync } from "node:fs";
import { beforeEach, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { firstHalf } from "../convex/limits";
import { cardById } from "../shared/bank";
import { PICTURES } from "../shared/pictures";
import { jo, ownerKey, sam, start } from "./helpers";

beforeEach(() => { vi.useFakeTimers(); });
const typed = { question: "Is it?", a: "Yes", b: "No", aName: "", bName: "" };

it("one connection with a script can't use up everybody's checks", async () => {
  const t = start();
  const from = (ip: string) => t.withRequestMetadata({ ip });
  const check = async (ip: string) => {
    const code = await from(ip).mutation(api.rooms.create, { ownerKey, demo: false });
    await from(ip).mutation(api.argue.openVote, { code, ownerKey, ...typed });
  };
  for (let i = 0; i < 15; i++) await check("203.0.113.1");
  await expect(check("203.0.113.1")).rejects.toThrow("live checks");
  await check("203.0.113.2"); // somebody else is fine
});

it("won't let you replay your own five as a challenge", async () => {
  const t = start();
  const against = await t.mutation(api.solo.start, { key: sam, name: "", ai: "llama", seen: [] });
  await expect(t.mutation(api.solo.start, { key: sam, name: "", ai: "llama", seen: [], against })).rejects.toThrow("already played");
  await t.mutation(api.solo.start, { key: jo, name: "", ai: "llama", seen: [], against });
});

it("every picture is there, and its name doesn't give the question away", () => {
  for (const [id, path] of Object.entries(PICTURES)) {
    expect(cardById(id)).toBeDefined();
    expect(existsSync(`public${path}`)).toBe(true);
    expect(path).not.toContain(id);
  }
});

it("counts a whole household as one, however many addresses it has", () => {
  expect(firstHalf("2001:db8:1:2::1")).toBe(firstHalf("2001:0db8:0001:0002:ffff:1:2:3"));
  expect(firstHalf("2001:db8::1")).toBe("2001:db8:0:0");
  expect(firstHalf("2001:db8:1:3::1")).not.toBe(firstHalf("2001:db8:1:2::1"));
});

it("sending it back doesn't give you your own five again", async () => {
  const t = start();
  const finish = async (key: string, against?: string) => {
    const gameId = await t.mutation(api.solo.start, { key, name: "", ai: "llama", seen: [], ...(against ? { against } : {}) });
    for (let i = 0; i < 5; i++) {
      const { asking } = (await t.query(api.solo.view, { gameId, key }))!;
      await t.mutation(api.solo.answer, { gameId, key, card: asking!.id, side: "a", stake: 1 });
      await t.mutation(api.solo.next, { gameId, key });
    }
    return gameId;
  };
  const back = await finish(jo, await finish(sam));
  expect(await t.query(api.solo.challenge, { gameId: back, key: sam })).toMatchObject({ yours: false, yourScore: expect.any(Number) });
  await expect(finish(sam, back)).rejects.toThrow("already played");
});
