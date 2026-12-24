import { existsSync } from "node:fs";
import { beforeEach, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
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
  for (let i = 0; i < 10; i++) await check("203.0.113.1");
  await expect(check("203.0.113.1")).rejects.toThrow("live checks");
  await check("203.0.113.2"); // somebody else is fine
});

it("won't let you replay your own five as a challenge", async () => {
  const t = start();
  const against = await t.mutation(api.solo.start, { key: sam, name: "", ai: "llama", seen: [] });
  await expect(t.mutation(api.solo.start, { key: sam, name: "", ai: "llama", seen: [], against })).rejects.toThrow("your own game");
  await t.mutation(api.solo.start, { key: jo, name: "", ai: "llama", seen: [], against });
});

it("every picture is there, and its name doesn't give the question away", () => {
  for (const [id, path] of Object.entries(PICTURES)) {
    expect(cardById(id)).toBeDefined();
    expect(existsSync(`public${path}`)).toBe(true);
    expect(path).not.toContain(id);
  }
});
