import { v, type Infer } from "convex/values";
import type { Ending, PersonId } from "../shared/game.ts";
import { factsOf, noteFor, safe } from "../shared/gossip.ts";
import { says } from "../shared/names.ts";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { env, internalAction, internalMutation, internalQuery, type ActionCtx, type MutationCtx } from "./_generated/server";
import { ordinary } from "./lib/street.ts";
import { limits } from "./limits";
import { fact, person } from "./schema";

/**
 * Gossip: the three of them talk about you behind your back.
 *
 * Convex keeps the facts. They're there the moment a game ends, so the next one always has
 * some, with no key, on a slow day, or ten seconds later. It knows what's been said already,
 * and it can match the same excuse or the same word.
 *
 * Supermemory chooses. It gets the same sentences and finds the one that fits what you've
 * just said by what it means, so a question about a gym locker brings up the parcel label you
 * asked the neighbour about. All we take back is which fact it was. Their words never reach the
 * game, and if it's slow or down, the plain match does.
 *
 * They go in as "superrag", which stores the sentence as it is and can be searched in seconds.
 * As "memory" it'd be reworded first, wait longer, and cost five times as much.
 */
const WEEK = 7 * 24 * 60 * 60 * 1000;
const WAIT = 400; // it holds up an answer

/** One space for each player. It's made from their key, and can't be turned back into it. */
export async function spaceFor(key: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`have-you-two-met|${key}`));
  return `player_${[...new Uint8Array(hash)].slice(0, 20).map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

async function supermemory(path: string, method: "POST" | "DELETE", body: object | null, waitMs: number): Promise<unknown> {
  const response = await fetch(`https://api.supermemory.ai/ns/${path}`, {
    method,
    headers: { Authorization: `Bearer ${env.SUPERMEMORY_API_KEY}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    signal: AbortSignal.timeout(waitMs),
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (response.status === 404) return null; // nothing kept there yet, or it's already gone
  if (!response.ok) throw new Error(`Supermemory answered ${response.status}`);
  return await response.json();
}

/** Somebody should know, but once a day's enough. */
async function trouble(ctx: ActionCtx, error: unknown) {
  if (!(await limits.limit(ctx, "memoryAlert")).ok) return;
  const status = Number(/answered (\d{3})/.exec(String(error))?.[1]) || undefined;
  await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "memory-failed", status });
}

const vNote = v.object({ id: v.id("gossip"), text: v.string(), from: person });

/** As a solo game ends. Convex has the facts first, so nothing's ever sent that we don't know to delete. */
export async function keep(ctx: MutationCtx, door: Doc<"doors">, how: Ending, called: string | null) {
  const facts = factsOf({ person: door.person, lines: door.lines, story: door.paper?.text ?? null, how, called: ordinary(called) });
  if (!facts.length) return;
  const sent = Boolean(env.SUPERMEMORY_API_KEY) && (await limits.limit(ctx, "playerMemory", { key: door.you })).ok && (await limits.limit(ctx, "dayMemory")).ok;
  const notes: Infer<typeof vNote>[] = [];
  for (const f of facts) notes.push({ id: await ctx.db.insert("gossip", { key: door.you, fact: f, sent, told: false }), text: noteFor(f), from: f.from });
  if (sent) await ctx.scheduler.runAfter(0, internal.memory.store, { key: door.you, notes });
}

export const store = internalAction({
  args: { key: v.string(), notes: v.array(vNote) },
  returns: v.null(),
  handler: async (ctx, { key, notes }) => {
    try {
      const documents = notes.map(({ id, text, from }) => ({ id, content: text, metadata: { fact: id, from } }));
      await supermemory(`${await spaceFor(key)}/document/batch`, "POST", { documents, taskType: "superrag" }, 10_000);
    } catch (error) { await trouble(ctx, error); }
    return null;
  },
});

/** What this person could have heard: from the other two, not told yet, and no help with today's name. Newest first. */
export async function heardBy(ctx: MutationCtx, key: string, who: PersonId, name: string) {
  const rows = await ctx.db.query("gossip").withIndex("by_key", (q) => q.eq("key", key)).order("desc").take(24);
  const old = new Set(rows.filter((r) => r.told && r.fact.what).map((r) => r.fact.what)); // two people saying you like parcels is the same joke
  const fresh = rows.filter((r) => !r.told && !old.has(r.fact.what) && r.fact.from !== who && safe(r.fact, name)).slice(0, 8);
  return fresh.map(({ _id: id, fact, sent }) => ({ id, sent, ...fact }));
}
export const vHeard = v.object({ id: v.id("gossip"), sent: v.boolean(), ...fact.fields });

/** Nobody hears the same thing twice. */
export const tellOnce = async (ctx: MutationCtx, id: Id<"gossip">) => { if (await ctx.db.get("gossip", id)) await ctx.db.patch("gossip", id, { told: true }); };

/** Which facts fit what they've just said, best first, by meaning. Null if there's no telling, and the plain match has to do. */
export async function fitting(ctx: ActionCtx, key: string, who: PersonId, said: string): Promise<string[] | null> {
  if (!env.SUPERMEMORY_API_KEY || !(await limits.limit(ctx, "dayRecall")).ok) return null;
  try {
    const body = { query: said, searchMode: "chunks", limit: 5, threshold: 0.5, filter: { field: "from", operator: "neq", value: who } };
    const got = (await supermemory(`${await spaceFor(key)}/search`, "POST", body, WAIT)) as { results?: { metadata?: { fact?: unknown } }[] } | null;
    return (got?.results ?? []).map((r) => r.metadata?.fact).filter((id) => typeof id === "string");
  } catch (error) {
    await trouble(ctx, error);
    return null;
  }
}

/** The wrong name from last time, for when it's the same person at the door again. They don't need to be told. */
export function grudge(last: Doc<"doors"> | undefined, name: string): string[] {
  const wrong = last?.ending?.how === "wrong" ? ordinary(last.ending.called) : null;
  return wrong && !says(name, wrong) ? [`They introduced you as ${wrong} last time`] : [];
}

export const old = internalQuery({
  args: { before: v.number() },
  returns: v.array(v.object({ id: v.id("gossip"), key: v.string(), sent: v.boolean() })),
  handler: async (ctx, { before }) =>
    (await ctx.db.query("gossip").withIndex("by_creation_time", (q) => q.lt("_creationTime", before)).take(50)).map(({ _id, key, sent }) => ({ id: _id, key, sent })),
});

/** Every hour. A fact's deleted after a week, here and there. If that fails, our copy stays to remind us, and it's tried again next hour. */
export const forget = internalAction({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const facts = await ctx.runQuery(internal.memory.old, { before: Date.now() - WEEK });
    const here = facts.filter((f) => !f.sent).map((f) => f.id);
    if (here.length) await ctx.runMutation(internal.memory.forgotten, { ids: here });
    const there = Map.groupBy(facts.filter((f) => f.sent), (f) => f.key);
    try {
      for (const [key, some] of there) {
        const space = await spaceFor(key), ids = some.map((f) => f.id);
        const got = (await supermemory(`${space}/document`, "DELETE", { ids }, 10_000)) as { errors?: { error?: string }[] } | null;
        if (got?.errors?.some((e) => !/not found/i.test(e.error ?? ""))) throw new Error("Supermemory kept some");
        // The last of them takes the whole space with it. That's done first, so if it fails we'll be back.
        if (await ctx.runQuery(internal.memory.areLast, { key, ids })) await supermemory(space, "DELETE", null, 10_000);
        await ctx.runMutation(internal.memory.forgotten, { ids });
      }
    } catch (error) {
      await trouble(ctx, error);
      return null;
    }
    if (facts.length === 50) await ctx.scheduler.runAfter(0, internal.memory.forget, {});
    return null;
  },
});

export const areLast = internalQuery({
  args: { key: v.string(), ids: v.array(v.id("gossip")) },
  returns: v.boolean(),
  handler: async (ctx, { key, ids }) => (await ctx.db.query("gossip").withIndex("by_key", (q) => q.eq("key", key)).take(ids.length + 1)).every((r) => ids.includes(r._id)),
});

export const forgotten = internalMutation({
  args: { ids: v.array(v.id("gossip")) },
  returns: v.null(),
  handler: async (ctx, { ids }) => { for (const id of ids) if (await ctx.db.get("gossip", id)) await ctx.db.delete("gossip", id); return null; },
});
