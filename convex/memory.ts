import { v, type Infer } from "convex/values";
import type { Ending, Who } from "../shared/game.ts";
import { clashes, factsOf, noteFor, onFile, safe, type Fact, type Gossip } from "../shared/gossip.ts";
import { disagree, isKnown, KNOWN, slipsFrom } from "../shared/known.ts";
import { says } from "../shared/names.ts";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { env, internalAction, internalMutation, internalQuery, mutation, query, type ActionCtx, type MutationCtx } from "./_generated/server";
import { checkKey } from "./lib/host.ts";
import { ordinary } from "./lib/street.ts";
import { limits } from "./limits";
import { noticed, who } from "./schema";

/**
 * Gossip: they talk about you behind your back, anybody you've made up included. How your games went, and what you've let slip:
 * an excuse, a cat, a trip to Leeds. shared/known.ts decides what may be kept, and it's always our word for it, never yours.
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
const KEPT = 6 * 24 * 60 * 60 * 1000; // we say a week, and this leaves a day for a delete that has to be tried again
const WAIT = 1500; // it holds up an answer
/** How alike it has to be. In our thirty tries nothing right was under 0.605, and at 0.5 it always found something, whether it fitted or not. See eval/remember.ts. */
export const BAR = 0.6;

/** One space for each player. It's made from their key, and can't be turned back into it. */
export async function spaceFor(key: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`have-you-two-met|${key}`));
  return `player_${[...new Uint8Array(hash)].slice(0, 20).map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

export async function supermemory(path: string, method: "POST" | "DELETE", body: object | null, waitMs: number): Promise<unknown> {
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

const vNote = v.object({ id: v.id("gossip"), text: v.string(), from: who });

/** As a solo game ends. Convex has the facts first, so nothing's ever sent that we don't know to delete. */
export async function keep(ctx: MutationCtx, door: Doc<"doors">, how: Ending, called: string | null, first?: string): Promise<{ fact: Fact<Who>; id: Id<"gossip"> } | undefined> {
  const { person, guest } = door, caller = person === "guest" ? guest! : person, from = person === "guest" ? { from: person, guest: { title: guest!.title, they: guest!.they } } : { from: person };
  const facts = factsOf({ person: caller, lines: door.lines, story: door.paper?.text ?? null, how, called: ordinary(called), first: first && (ordinary(first) ?? "somebody else") });
  const slips: Fact<Who>[] = slipsFrom(door.lines.filter((l) => l.who === "you").map((l) => l.text)).map((s) => ({ ...from, ...s }));
  if (!facts.length && !slips.length) return undefined;
  const sent = Boolean(env.SUPERMEMORY_API_KEY) && (await limits.limit(ctx, "playerMemory", { key: door.you })).ok && (await limits.limit(ctx, "dayMemory")).ok;
  const notes: Infer<typeof vNote>[] = []; // the best one goes in last, because the newest is told first
  for (const f of [...facts.slice(1).toReversed(), ...slips, ...facts.slice(0, 1)]) notes.push({ id: await ctx.db.insert("gossip", { key: door.you, fact: f, sent, told: false }), text: noteFor({ ...f, guest: undefined }), from: f.from }); // Supermemory isn't told who you made up
  if (sent) await ctx.scheduler.runAfter(0, internal.memory.store, { key: door.you, notes });
  return facts[0] && { fact: facts[0], id: notes.at(-1)!.id };
}

export const store = internalAction({
  args: { key: v.string(), notes: v.array(vNote) },
  returns: v.null(),
  handler: async (ctx, { key, notes }) => {
    const kept = async () => new Set(await ctx.runQuery(internal.memory.still, { ids: notes.map((n) => n.id) }));
    const before = await kept();
    if (before.size < notes.length) return null; // they asked us to forget while this was on its way
    try {
      const documents = notes.map(({ id, text, from }) => ({ id, content: text, metadata: { fact: id, from } }));
      await supermemory(`${await spaceFor(key)}/document/batch`, "POST", { documents, taskType: "superrag" }, 10_000);
    } catch (error) { await trouble(ctx, error); }
    if ((await kept()).size < notes.length) await ctx.runMutation(internal.memory.owe, { space: await spaceFor(key) }); // or while it was being sent
    return null;
  },
});
export const still = internalQuery({
  args: { ids: v.array(v.id("gossip")) },
  returns: v.array(v.id("gossip")),
  handler: async (ctx, { ids }) => (await Promise.all(ids.map((id) => ctx.db.get("gossip", id)))).flatMap((g) => (g ? [g._id] : [])),
});
/** The whole space is to go, now. */
export const owe = internalMutation({
  args: { space: v.string() },
  returns: v.null(),
  handler: async (ctx, { space }) => {
    await ctx.db.insert("owed", { space, note: ALL, last: true });
    await ctx.scheduler.runAfter(0, internal.memory.forget, {});
    return null;
  },
});

const same = (a: Fact<Who>, b: Fact<Who>) => a.from === b.from && a.guest?.title === b.guest?.title;
/** What this person could have heard: from anybody else, not told yet, and no help with today's name. Newest first, but if your stories don't match, that comes before anything. */
export async function heardBy(ctx: MutationCtx, door: Pick<Doc<"doors">, "_id" | "you" | "person" | "guest">, name: string, said: string[] = []) {
  const them = { from: door.person, guest: door.guest, kind: "right", what: "" } as const;
  const rows = await ctx.db.query("gossip").withIndex("by_key", (q) => q.eq("key", door.you)).order("desc").take(40);
  const all = rows.filter((r) => !same(r.fact, them) && safe(r.fact, name)).map((r) => ({ id: r._id, sent: r.sent, old: Date.now() - r._creationTime > 20 * 60 * 60 * 1000, row: r, ...r.fact }));
  const old = new Set(rows.filter((r) => r.told && r.fact.what).map((r) => r.fact.what)); // two people saying you like parcels is the same joke
  type Told = (typeof all)[number] & Pick<Gossip<Who>, "clash">;
  const fresh = all.filter((g) => !g.row.told && !old.has(g.what));
  // An excuse that's been passed on already still catches you out with somebody new.
  const caught = clashes(all.filter((g) => g.row.to?.door !== door._id), said, same).filter((g) => !g.clash?.from && safe(g, name)), two: Told[] = caught.length ? caught : clashes(fresh, [], same).filter((g) => safe(g, name));
  const rest: Told[] = fresh.filter((g) => !two.some((t) => t.id === g.id));
  return [...two, ...rest].slice(0, 8).map(({ row: _, ...g }) => g);
}
export const vHeard = v.object({ id: v.id("gossip"), sent: v.boolean(), old: v.boolean(), clash: v.optional(v.object({ from: v.optional(who), guest: noticed.fields.guest, kind: v.union(...KNOWN.map((k) => v.literal(k))), what: v.string() })), ...noticed.fields });

/** Nobody hears the same thing twice. If it's been set against what you told somebody else, that's been heard too. */
export async function tellOnce(ctx: MutationCtx, id: Id<"gossip">, door: Doc<"doors">) {
  const row = await ctx.db.get("gossip", id);
  if (!row) return;
  const others = isKnown(row.fact.kind) ? (await ctx.db.query("gossip").withIndex("by_key", (q) => q.eq("key", row.key)).order("desc").take(40)).filter((r) => !r.told && disagree(r.fact, row.fact)) : [];
  for (const r of [row, ...others]) await ctx.db.patch("gossip", r._id, { told: true, to: { door: door._id, person: door.person, ...(door.guest ? { title: door.guest.title } : {}) } });
}

/** Which facts fit what they've just said, best first, by meaning. Null if there's no telling, and the plain match has to do. */
export async function fitting(ctx: ActionCtx, key: string, who: Who, said: string): Promise<string[] | null> {
  if (!env.SUPERMEMORY_API_KEY || !(await limits.check(ctx, "memoryBusy")).ok || !(await limits.limit(ctx, "dayRecall")).ok) return null;
  const from = Date.now();
  try {
    const body = { query: said, searchMode: "chunks", limit: 8, threshold: BAR, ...(who === "guest" ? {} : { filter: { field: "from", operator: "neq", value: who } }) }; // one person you made up can hear about you from another
    const got = (await supermemory(`${await spaceFor(key)}/search`, "POST", body, WAIT)) as { results?: { metadata?: { fact?: unknown } }[] } | null;
    console.info(`Supermemory took ${Date.now() - from}ms and found ${got?.results?.length ?? 0}`);
    return (got?.results ?? []).map((r) => r.metadata?.fact).filter((id) => typeof id === "string");
  } catch (error) {
    if (/answered 429/.test(String(error))) await limits.limit(ctx, "memoryBusy"); // too many at once, so nobody asks for a minute, and the plain match does
    await trouble(ctx, error);
    return null;
  }
}

/** The wrong name from last time, for when it's the same person at the door again. They don't need to be told. */
export function grudge(last: Doc<"doors"> | undefined, name: string): string[] {
  const wrong = !last?.forgotten && last?.ending?.how === "wrong" ? ordinary(last.ending.called) : null;
  return wrong && !says(name, wrong) ? [`They introduced you as ${wrong} last time`] : [];
}

const vOwed = v.object({ id: v.id("owed"), space: v.string(), note: v.string(), last: v.boolean() });
const SOME = 50;
const ALL = ""; // instead of one note's id

/** Our copy goes on time, whatever Supermemory's up to. What it still has to delete is written down first. True if there's more. */
export const drop = internalMutation({
  args: {},
  returns: v.boolean(),
  handler: async (ctx) => {
    const facts = await ctx.db.query("gossip").withIndex("by_creation_time", (q) => q.lt("_creationTime", Date.now() - KEPT)).take(SOME);
    for (const { _id, key, sent } of facts) {
      await ctx.db.delete("gossip", _id);
      if (!sent) continue;
      const last = (await ctx.db.query("gossip").withIndex("by_key", (q) => q.eq("key", key)).first()) === null;
      await ctx.db.insert("owed", { space: await spaceFor(key), note: _id, last });
    }
    return facts.length === SOME;
  },
});

export const owing = internalQuery({
  args: {},
  returns: v.array(vOwed),
  handler: async (ctx) => (await ctx.db.query("owed").take(SOME)).map(({ _id, space, note, last }) => ({ id: _id, space, note, last })),
});

/** Done, or back to the end of the queue so it can't hold up the others. */
export const settle = internalMutation({
  args: { owed: v.array(vOwed), done: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { owed, done }) => {
    for (const { id, ...rest } of owed) {
      if (!(await ctx.db.get("owed", id))) continue;
      await ctx.db.delete("owed", id);
      if (!done) await ctx.db.insert("owed", rest);
    }
    return null;
  },
});

/** Every hour. A fact's deleted after a week: here straight away, then at Supermemory. Whatever it won't delete is tried again next hour. */
export const forget = internalAction({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    let more: boolean = await ctx.runMutation(internal.memory.drop, {});
    const owed = await ctx.runQuery(internal.memory.owing, {});
    if (owed.length && !env.SUPERMEMORY_API_KEY) await trouble(ctx, "No key to delete with");
    else {
      let failed = false;
      for (const [space, some] of Map.groupBy(owed, (o) => o.space)) {
        try {
          const ids = some.map((o) => o.note).filter((n) => n !== ALL);
          const got = ids.length === 0 ? null : (await supermemory(`${space}/document`, "DELETE", { ids }, 5000)) as { errors?: { error?: string }[] } | null;
          if (got?.errors?.some((e) => !/not found/i.test(e.error ?? ""))) throw new Error("Supermemory kept some");
          if (some.some((o) => o.last)) await supermemory(space, "DELETE", null, 5000); // nothing left in it, so the space goes too
          await ctx.runMutation(internal.memory.settle, { owed: some, done: true });
        } catch (error) {
          failed = true;
          await trouble(ctx, error);
          await ctx.runMutation(internal.memory.settle, { owed: some, done: false });
        }
      }
      more ||= owed.length === SOME && !failed;
    }
    if (more) await ctx.scheduler.runAfter(0, internal.memory.forget, {});
    return null;
  },
});

/* ---------- What the street knows about you ---------- */

/** Their file on you. Only your own key gets it, and there's nothing in it that isn't in our words. */
export const file = query({
  args: { key: v.string() },
  returns: v.object({
    notes: v.array(v.object({ id: v.id("gossip"), at: v.number(), from: who, title: v.optional(v.string()), says: v.string(), to: v.optional(v.object({ person: who, title: v.optional(v.string()) })) })),
    /** Two of them, comparing excuses. */ muddle: v.optional(v.array(v.string())),
    /** Supermemory's still deleting. */ going: v.boolean(),
  }),
  handler: async (ctx, { key }) => {
    checkKey(key);
    const space = await spaceFor(key);
    const rows = await ctx.db.query("gossip").withIndex("by_key", (q) => q.eq("key", key)).order("desc").take(60), seen = new Set<string>();
    const kept = rows.filter((r) => { const once = `${r.fact.from} ${r.fact.guest?.title} ${r.fact.kind} ${r.fact.what}`; return safe(r.fact, "") && !seen.has(once) && seen.add(once); });
    const said = new Set<string>(), excuses = [...new Set(kept.filter((r) => r.fact.kind === "excuse").map((r) => r.fact.what))].slice(0, 3);
    return {
      notes: kept.map((r) => ({ id: r._id, at: r._creationTime, from: r.fact.from, ...(r.fact.guest ? { title: r.fact.guest.title } : {}), says: onFile(r.fact, Math.floor(r._creationTime), said), ...(r.to ? { to: { person: r.to.person, ...(r.to.title ? { title: r.to.title } : {}) } } : {}) })),
      ...(excuses.length > 1 ? { muddle: excuses } : {}),
      going: (await ctx.db.query("owed").withIndex("by_space", (q) => q.eq("space", space)).first()) !== null,
    };
  },
});

/** All of it, now. Ours goes in this one go, and Supermemory's is asked for straight after, and again every hour till it's done. */
export const forgetMe = mutation({
  args: { key: v.string() },
  returns: v.null(),
  handler: async (ctx, { key }) => {
    checkKey(key);
    for await (const { _id } of ctx.db.query("gossip").withIndex("by_key", (q) => q.eq("key", key))) await ctx.db.delete("gossip", _id);
    for (const d of await ctx.db.query("doors").withIndex("by_you", (q) => q.eq("you", key)).order("desc").take(300)) if (!d.forgotten) await ctx.db.patch("doors", d._id, { forgotten: true, rang: undefined, memories: undefined });
    if (env.SUPERMEMORY_API_KEY) await ctx.runMutation(internal.memory.owe, { space: await spaceFor(key) });
    return null;
  },
});
