import { v } from "convex/values";
import { SITUATIONS, STREETS } from "../eval/situations.ts";
import { noteFor } from "../shared/gossip.ts";
import { internal } from "./_generated/api";
import { internalAction, internalMutation } from "./_generated/server";
import { supermemory } from "./memory";

/** Run by hand, from eval/remember.ts: is Supermemory better at this than matching words? Only made-up notes, in spaces with "test" in the name, and all of it's deleted at the end. */
const vWay = v.union(v.literal("superrag"), v.literal("memory"));
type Found = { results?: { id?: string; metadata?: { fact?: unknown }; similarity?: number; memory?: string; chunk?: string }[] } | null;
const spaceOf = (street: string, way: string) => `test_street_${way}_${street}`;
const look = async (space: string, query: string, way: string) => (await supermemory(`${space}/search`, "POST", { query, searchMode: way === "memory" ? "memories" : "chunks", limit: 8, threshold: 0.3 }, 10_000)) as Found;

export const add = internalAction({
  args: { way: vWay },
  returns: v.any(),
  handler: async (_, { way }) => {
    for (const [street, facts] of Object.entries(STREETS)) {
      const documents = facts.map((f, i) => ({ id: `test_${way}_${street}_${i}`, content: noteFor(f), metadata: { fact: f.what, from: f.from } }));
      await supermemory(`${spaceOf(street, way)}/document/batch`, "POST", { documents, taskType: way, ...(way === "memory" ? { dreaming: "instant" } : {}) }, 20_000);
    }
    return null;
  },
});
/** How many of each street's notes can be found yet. */
export const ready = internalAction({
  args: { way: vWay },
  returns: v.any(),
  handler: async (_, { way }) => Object.fromEntries(await Promise.all(Object.entries(STREETS).map(async ([street, facts]) => {
    const found = await Promise.all(facts.map(async (f) => (await look(spaceOf(street, way), noteFor(f), way))?.results?.some((r) => r.metadata?.fact === f.what) ?? false));
    return [street, found.filter(Boolean).length] as const;
  }))),
});
export const ask = internalAction({
  args: { way: vWay },
  returns: v.any(),
  handler: async (_, { way }) => {
    const out = [];
    for (const { street, said } of SITUATIONS) {
      const from = Date.now(), got = await look(spaceOf(street, way), said, way);
      out.push({ said, ms: Date.now() - from, found: (got?.results ?? []).map((r) => ({ fact: r.metadata?.fact ?? null, alike: r.similarity ?? 0, ...(way === "memory" ? { text: r.memory } : {}) })) });
    }
    return out;
  },
});
/** Our own queue does the deleting, so this tries the real thing: one note first, then the rest, space and all. */
export const queue = internalMutation({
  args: { way: vWay, all: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { way, all }) => {
    for (const street of Object.keys(STREETS)) await ctx.db.insert("owed", { space: spaceOf(street, way), note: all ? "" : `test_${way}_${street}_0`, last: all });
    await ctx.scheduler.runAfter(0, internal.memory.forget, {});
    return null;
  },
});
/** What's still there: found by searching, and on their own list. */
export const left = internalAction({
  args: { way: vWay },
  returns: v.any(),
  handler: async (_, { way }) => {
    const out: Record<string, unknown> = {};
    for (const [street, facts] of Object.entries(STREETS)) {
      const listed = (await supermemory(`${spaceOf(street, way)}/list/documents?limit=50`, "POST", {}, 10_000)) as Record<string, unknown[]> | null;
      const first = await look(spaceOf(street, way), noteFor(facts[0]!), way);
      out[street] = { first: first?.results?.some((r) => r.metadata?.fact === facts[0]!.what) ?? false, found: first?.results?.length ?? 0, listed: listed && Object.fromEntries(Object.entries(listed).map(([k, x]) => [k, Array.isArray(x) ? x.length : x])) };
    }
    return out;
  },
});
