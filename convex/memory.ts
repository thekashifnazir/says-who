import { v } from "convex/values";
import { CAUGHT, type Ending, type PersonId } from "../shared/game.ts";
import { says } from "../shared/names.ts";
import { PEOPLE } from "../shared/people.ts";
import { dayOf } from "../shared/smalltalk.ts";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { env, internalAction, internalMutation, internalQuery, type ActionCtx, type MutationCtx } from "./_generated/server";
import { ordinary } from "./lib/street.ts";
import { limits } from "./limits";
import { person } from "./schema";

/**
 * They remember you. Supermemory keeps a small memory for each player and person: what each
 * visit was like, in our words. Convex could tell us the last wrong name by itself. What it
 * can't do is hear "How's the decking coming on?" and think of the day you asked about the shed,
 * so that's what this is for: the memory that fits what you've just said.
 *
 * It's a bonus. With no key, or a slow day, or a bad one, the game doesn't notice.
 */
const WEEK = 7 * 24 * 60 * 60 * 1000;
const MOST = 3;
const PROFILE_WAIT = 1000, FIT_WAIT = 400; // the first is behind the scenes. The second holds up an answer

const THEM: Record<PersonId, string> = { neighbour: "the neighbour", gym: "the gym regular", boss: "the boss" };
const ENDED: Record<Ending, string> = {
  right: "The visitor got the name right in the end.",
  wrong: "The visitor got the name wrong.",
  caught: `The visitor asked for the name ${CAUGHT} times and was found out.`,
  silent: "The visitor said nothing at all when it came to the name.",
};
const ASKED: Record<string, string> = {
  label: "a parcel label", phone: "how to save a phone number", call: "what people shout", mug: "a mug", tag: "a name badge", form: "filling in a form", email: "an email address",
  nickname: "a nickname", others: "what other people say", card: "signing a card", song: "a birthday song", namesake: "somebody with the same name", order: "a coffee order", story: "a book about them",
};

/** Things from their life that came up. Always our own word for it, never what the player typed. */
function cameUp(person: PersonId, lines: string[]): string[] {
  const { themes, bits } = PEOPLE[person];
  return themes.filter((t) => lines.some((l) => new RegExp(`\\b(?:${t})`, "i").test(l)))
    .flatMap((t) => bits.map((b) => new RegExp(`\\b(?:${t})\\w*`, "i").exec(b)?.[0].toLowerCase()).find(Boolean) ?? []);
}

/** One visit, as they'd remember it. No real name, since they've a new one every time. */
export function visitOf(door: Doc<"doors">, how: Ending, called: string | null): string {
  const them = THEM[door.person], said = (who: "you" | "them") => door.lines.filter((l) => l.who === who).map((l) => l.text);
  const yours = cameUp(door.person, said("you")), theirs = cameUp(door.person, said("them")).filter((t) => !yours.includes(t));
  const wrong = how === "wrong" ? ordinary(called) : null, trick = ASKED[door.tricks.at(-1) ?? ""];
  return [
    wrong ? `The visitor introduced ${them} as ${wrong}.` : ENDED[how],
    trick && `The visitor got somewhere by asking about ${trick}.`,
    ...yours.slice(0, 4).map((t) => `The visitor asked about ${them}'s ${t}.`),
    ...theirs.slice(0, 4).map((t) => `The visitor heard about ${them}'s ${t}.`),
  ].filter(Boolean).join(" ");
}

/** A place of its own for each player and person. It's made from their key, and can't be turned back into it. */
export async function spaceFor(key: string, person: PersonId): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`have-you-two-met|${key}`));
  return `${[...new Uint8Array(hash)].slice(0, 20).map((b) => b.toString(16).padStart(2, "0")).join("")}_${person}`;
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

/** As a solo game ends. The row's written first, so nothing's ever kept that we don't know to delete. */
export async function keep(ctx: MutationCtx, door: Doc<"doors">, how: Ending, called: string | null) {
  if (!env.SUPERMEMORY_API_KEY || !door.goes) return;
  if (!(await limits.limit(ctx, "playerMemory", { key: door.you })).ok || !(await limits.limit(ctx, "dayMemory")).ok) return;
  await ctx.db.insert("visits", { key: door.you, person: door.person, code: door.code });
  await ctx.scheduler.runAfter(0, internal.memory.store, { key: door.you, person: door.person, code: door.code, text: visitOf(door, how, called), day: dayOf(Date.now()) });
}

export const store = internalAction({
  args: { key: v.string(), person, code: v.string(), text: v.string(), day: v.string() },
  returns: v.null(),
  handler: async (ctx, { key, person, code, text, day }) => {
    try {
      // "instant", because they might knock again in a minute.
      await supermemory(`${await spaceFor(key, person)}/document`, "POST", { id: code, content: text, date: day, taskType: "memory", dreaming: "instant", supportingContext: `Short facts in the past tense, one thing in each. Always say "the visitor" and "${THEM[person]}".` }, 10_000);
    } catch (error) { await trouble(ctx, error); }
    return null;
  },
});

/** Has this player been to see them lately? If not, there's nobody to ask. */
export async function beenBefore(ctx: MutationCtx, key: string, person: PersonId): Promise<boolean> {
  return Boolean(env.SUPERMEMORY_API_KEY) && (await ctx.db.query("visits").withIndex("by_key_and_person", (q) => q.eq("key", key).eq("person", person)).first()) !== null;
}

/** What the wrong name was last time. Convex knows that by itself, at once, so it's in time for the first line. */
export function grudge(last: Doc<"doors"> | undefined, name: string): string[] {
  const wrong = last?.ending?.how === "wrong" ? ordinary(last.ending.called) : null;
  return wrong && !says(name, wrong) ? [`They introduced you as ${wrong} last time`] : [];
}

const toThem = (memory: string, person: PersonId) => memory
  .replace(new RegExp(`\\b${THEM[person]}(['’]s)?`, "gi"), (_, s) => (s ? "your" : "you"))
  .replace(/\bthe visitor(['’]s)?\b/gi, (_, s) => (s ? "their" : "they"))
  .replace(/(^(?:\[[\d-]+\]\s*)?)they\b/, "$1They");

/** What they wrote, said the way the brain wants it ("They asked about your shed"), and made safe: short, one line, no date in front. */
const tidy = (list: unknown, person: PersonId): string[] => (Array.isArray(list) ? list : []).flatMap((m) => {
  const memory = (m as { memory?: unknown } | null)?.memory;
  return typeof memory === "string" && memory.trim() ? [toThem(memory, person).replace(/^\[[\d-]+\]\s*/, "").replace(/[{}<>[\]]/g, "").replace(/\s+/g, " ").trim().slice(0, 160).toWellFormed()] : [];
});

/** As the door opens, behind the scenes: what they'd say about you in general. */
export const recall = internalAction({
  args: { doorId: v.id("doors"), key: v.string(), person },
  returns: v.null(),
  handler: async (ctx, { doorId, key, person }) => {
    if (!(await limits.limit(ctx, "dayRecall")).ok) return null;
    try {
      const got = (await supermemory(`${await spaceFor(key, person)}/profile`, "POST", {}, PROFILE_WAIT)) as { profile?: { static?: unknown; dynamic?: unknown } } | null;
      const memories = [...tidy(got?.profile?.dynamic, person), ...tidy(got?.profile?.static, person)].slice(0, MOST);
      if (memories.length) await ctx.runMutation(internal.memory.recalled, { doorId, memories });
    } catch (error) { await trouble(ctx, error); }
    return null;
  },
});

export const recalled = internalMutation({
  args: { doorId: v.id("doors"), memories: v.array(v.string()) },
  returns: v.null(),
  handler: async (ctx, { doorId, memories }) => {
    const door = await ctx.db.get("doors", doorId);
    if (door?.phase === "door") await ctx.db.patch("doors", doorId, { memories: [...(door.memories ?? []), ...memories] });
    return null;
  },
});

/** The memories that fit what they've just said, by meaning and not by word. Empty if nothing does. */
export async function fitting(ctx: ActionCtx, key: string, person: PersonId, said: string): Promise<string[]> {
  if (!(await limits.limit(ctx, "dayRecall")).ok) return [];
  try {
    const got = (await supermemory(`${await spaceFor(key, person)}/search`, "POST", { query: said, searchMode: "memories", limit: MOST, threshold: 0.5 }, FIT_WAIT)) as { results?: unknown } | null;
    return tidy(got?.results, person);
  } catch (error) {
    await trouble(ctx, error);
    return [];
  }
}

export const old = internalQuery({
  args: { before: v.number() },
  returns: v.array(v.object({ id: v.id("visits"), key: v.string(), person, code: v.string() })),
  handler: async (ctx, { before }) =>
    (await ctx.db.query("visits").withIndex("by_creation_time", (q) => q.lt("_creationTime", before)).take(50)).map(({ _id, key, person, code }) => ({ id: _id, key, person, code })),
});

/** Every hour. A visit's deleted after a week, with everything learnt from it. If that fails, it's tried again next hour. */
export const forget = internalAction({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    if (!env.SUPERMEMORY_API_KEY) return null;
    const visits = await ctx.runQuery(internal.memory.old, { before: Date.now() - WEEK });
    for (const { id, key, person, code } of visits) {
      try {
        const space = await spaceFor(key, person);
        const got = (await supermemory(`${space}/document`, "DELETE", { ids: [code] }, 10_000)) as { errors?: { error?: string }[] } | null;
        const failed = got?.errors?.find((e) => !/not found/i.test(e.error ?? ""));
        if (failed) throw new Error("Supermemory kept one");
        // The last one takes the whole space with it. That's done first, so a failure leaves the row to try again.
        if (await ctx.runQuery(internal.memory.isLast, { key, person })) await supermemory(space, "DELETE", null, 10_000);
        await ctx.runMutation(internal.memory.forgotten, { id });
      } catch (error) {
        await trouble(ctx, error);
        return null;
      }
    }
    if (visits.length === 50) await ctx.scheduler.runAfter(0, internal.memory.forget, {});
    return null;
  },
});

export const isLast = internalQuery({
  args: { key: v.string(), person },
  returns: v.boolean(),
  handler: async (ctx, { key, person }) => (await ctx.db.query("visits").withIndex("by_key_and_person", (q) => q.eq("key", key).eq("person", person)).take(2)).length < 2,
});

export const forgotten = internalMutation({
  args: { id: v.id("visits") },
  returns: v.null(),
  handler: async (ctx, { id }) => { if (await ctx.db.get("visits", id)) await ctx.db.delete("visits", id); return null; },
});
