import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { firstHalf } from "../convex/limits";
import { sam, start } from "./helpers";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.unstubAllEnvs(); });

it("one connection with a script can't use up everybody's checks, and we hear about it", async () => {
  vi.stubEnv("TAVILY_API_KEY", "x");
  const t = start();
  const check = async (ip: string) => {
    const from = t.withRequestMetadata({ ip });
    return await from.mutation(api.dare.send, { key: sam, name: "Sam", toName: "", question: "Bell or tower?", mine: "Bell", theirs: "Tower", ladder: 0, sure: 80 }).then((r) => ("sorry" in r ? r.sorry : "sent"));
  };
  for (let i = 0; i < 80; i++) expect(await check("203.0.113.1")).toBe("sent");
  expect(await check("203.0.113.1")).toContain("had enough");
  const jobs = await t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect());
  expect(jobs.filter((j) => j.name.startsWith("alerts"))).toHaveLength(1);
});

it("counts a whole household as one, however many addresses it has", () => {
  expect(firstHalf("2001:db8:1:2::1")).toBe(firstHalf("2001:0db8:0001:0002:ffff:1:2:3"));
  expect(firstHalf("2001:db8::1")).toBe("2001:db8:0:0");
  expect(firstHalf("2001:db8:1:3::1")).not.toBe(firstHalf("2001:db8:1:2::1"));
});

it("moves on to Firecrawl when Tavily's share of the day is gone, and stops when both are", async () => {
  vi.stubEnv("TAVILY_API_KEY", "x");
  const t = start();
  const check = async (n: number) => {
    const from = t.withRequestMetadata({ ip: `198.51.100.${n}` });
    return await from.mutation(api.dare.send, { key: sam, name: "Sam", toName: "", question: "Bell or tower?", mine: "Bell", theirs: "Tower", ladder: 0, sure: 80 }).then((r) => ("sorry" in r ? r.sorry : "sent"));
  };
  for (let n = 0; n < 200; n++) expect(await check(n)).toBe("sent");
  expect(await check(201)).toContain("had enough");
  vi.stubEnv("FIRECRAWL_API_KEY", "x");
  for (let n = 0; n < 8; n++) expect(await check(210 + n)).toBe("sent");
  expect(await check(220)).toContain("had enough");
});
