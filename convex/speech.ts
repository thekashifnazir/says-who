import { v, type Infer } from "convex/values";
import { isCast } from "../shared/cast.ts";
import type { Mood, Speaker } from "../shared/game.ts";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { env, internalAction, internalMutation, internalQuery, type MutationCtx, type QueryCtx } from "./_generated/server";
import { vTrace } from "./alerts";
import { filed, LIVE_MODEL, MODEL, pieces, plan, SETTINGS, spoken, toneOf, type Voiced, voiceOf, wanted } from "./lib/speech.ts";
import { allowed, limits } from "./limits";
import { mood, voiced as person } from "./schema";

/**
 * Their voices. Ready-written lines are recorded ahead (eval/record.ts) and kept for good.
 * Whatever Claude's just made up is said there and then, a sentence at a time and all at once,
 * so he can start on the first while the rest are made, and it's kept for a week in case it's
 * said again. Often it's half and half: his answer's a recording, and the remark after it's new.
 * Only a line that's just been said in a real game is ever looked up or made: there's nothing
 * here a phone can ask for. The words are already on the screen, so a late or missing voice
 * holds nothing up, and the phone mumbles it instead.
 */
const DAY = 24 * 60 * 60 * 1000, WEEK = 7 * DAY;
const TOO_LATE = 4000; // for each of two tries. The phone waits a bit longer than that

const clipFor = async (ctx: QueryCtx, hash: string) => await ctx.db.query("clips").withIndex("by_hash", (q) => q.eq("hash", hash)).unique();

/** Call it when a line's just been said. What's recorded goes out with it. The rest is made while they're reading. */
export async function voice(ctx: MutationCtx, said: { doorId: Id<"doors">; person: Speaker | "guest"; /** Whose voice it is, if it's somebody you made up. */ voiceId?: string; line: number; text: string; mood: Mood; whose: string | null; /** For timing it alongside the rest of the reply. */ trace?: Infer<typeof vTrace> }) {
  const { doorId, line, text, mood, whose, trace } = said, person = said.person === "guest" ? (isCast(said.voiceId) ? said.voiceId : null) : said.person;
  // A voice we've since dropped. They're mumbled, like anybody else with nothing to say it in.
  if (!person) return void (await ctx.db.patch("doors", doorId, { voice: { line, files: [null], coming: false } }));
  const had = new Map(await Promise.all(wanted(text).map(async (w) => [w, (await clipFor(ctx, await filed(person, w))) ?? undefined] as const)));
  const parts = plan(text, (w) => had.get(w)), files = parts.map((p) => ("got" in p ? p.got.file : null));
  for (const p of parts) if ("got" in p && !p.got.keep && Date.now() - p.got.used > DAY) await ctx.db.patch("clips", p.got._id, { used: Date.now() });
  const missing = parts.flatMap((p, at) => ("text" in p ? [{ at, text: p.text, tone: toneOf(person, mood)[at ? 1 : 0] }] : [])), coming = missing.length > 0 && Boolean(env.ELEVENLABS_API_KEY) && Boolean(voiceOf(person));
  await ctx.db.patch("doors", doorId, person === "partner" ? { aside: { line, text, files, coming } } : { voice: { line, files, coming } });
  if (coming) await ctx.scheduler.runAfter(0, internal.speech.make, { doorId, person, line, missing, whose, trace });
}

type Try = { model?: string; stability?: number; style?: number; seed?: number };
async function elevenlabs(person: Voiced, text: string, format: string, waitMs: number, { model = MODEL, seed, ...how }: Try = {}): Promise<ArrayBuffer> {
  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceOf(person)}?output_format=${format}`, {
    method: "POST",
    headers: { "xi-api-key": env.ELEVENLABS_API_KEY ?? "", "Content-Type": "application/json" },
    signal: AbortSignal.timeout(waitMs),
    body: JSON.stringify({ text: spoken(text), model_id: model, voice_settings: { ...SETTINGS, ...how }, ...(seed === undefined ? {} : { seed }) }),
  });
  if (!response.ok) throw new Error(`ElevenLabs answered ${response.status}`);
  return await response.arrayBuffer();
}

/** They say no if too many are being made at once, and now and then for no reason. It's nearly always fine a moment later. */
async function twice<T>(work: () => Promise<T>): Promise<T> {
  try { return await work(); } catch (error) {
    if (/answered 4(?!29)/.test(String(error))) throw error;
    await new Promise((r) => setTimeout(r, 300));
    return await work();
  }
}

/**
 * Says the new bits, if there's enough of today's share left. If not, or one goes wrong, the phone's
 * told straight away, so it can mumble. `whose` is the scrambled number for their connection.
 */
export const make = internalAction({
  args: { doorId: v.id("doors"), person, line: v.number(), missing: v.array(v.object({ at: v.number(), text: v.string(), tone: v.string() })), whose: v.union(v.string(), v.null()), trace: v.optional(vTrace) },
  returns: v.null(),
  handler: async (ctx, { doorId, person, line, missing, whose, trace }) => {
    const from = Date.now();
    let ready = 0;
    const fine = await allowed(ctx, "Speech", missing.reduce((n, m) => n + m.text.length + m.tone.length + 3, 0), whose);
    if (!fine && (await limits.limit(ctx, "speechCapAlert")).ok) await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "voice-used-up" });
    await Promise.all(missing.map(async ({ at, text, tone }) => {
      let file: Id<"_storage"> | null = null;
      try {
        if (fine) file = await ctx.storage.store(new Blob([await twice(() => elevenlabs(person, `[${tone}] ${text}`, "mp3_24000_48", TOO_LATE, { model: LIVE_MODEL }))], { type: "audio/mpeg" }));
      } catch (error) {
        if ((await limits.limit(ctx, "speechAlert")).ok) await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "voice-failed", status: Number(/answered (\d{3})/.exec(String(error))?.[1]) || undefined });
      }
      await ctx.runMutation(internal.speech.made, { doorId, person, line, at, hash: await filed(person, text), file });
      if (file) ready ||= Date.now();
    }));
    if (trace && ready) await ctx.scheduler.runAfter(0, internal.alerts.spoke, { trace, from, to: ready });
    return null;
  },
});

/** Which of these nobody's got a recording of, made ahead or in a game. */
export const unheard = internalQuery({
  args: { hashes: v.array(v.string()) },
  returns: v.array(v.string()),
  handler: async (ctx, { hashes }) => {
    const had = await Promise.all(hashes.map((hash) => clipFor(ctx, hash)));
    return hashes.filter((_, i) => !had[i]);
  },
});

/**
 * Has somebody's first words ready before they knock, so they talk as the door opens. A sentence takes
 * about half a second to make, or two or three the first time a voice is ever used. True if it's all there. If not, `voice` has another go once
 * they're on the doorstep, so a no here never needs to hold anybody up.
 */
export const prepare = internalAction({
  args: { voiceId: v.string(), text: v.string(), mood: v.optional(mood), whose: v.union(v.string(), v.null()), doorId: v.optional(v.id("doors")) },
  returns: v.boolean(),
  handler: async (ctx, { voiceId, text, mood = "warm", whose, doorId }): Promise<boolean> => {
    if (!isCast(voiceId) || !env.ELEVENLABS_API_KEY) return false;
    const all = await Promise.all(pieces(text).map(async (text, i) => ({ text: `[${toneOf(voiceId, mood)[i ? 1 : 0]}] ${text}`, hash: await filed(voiceId, text) })));
    const gone = new Set<string>(await ctx.runQuery(internal.speech.unheard, { hashes: all.map((p) => p.hash) })), need = all.filter((p) => gone.has(p.hash));
    if (!need.length) return true;
    if (!(await allowed(ctx, "Speech", need.reduce((n, p) => n + p.text.length, 0), whose))) return false;
    const made = await Promise.all(need.map(async ({ text, hash }) => {
      try {
        const file = await ctx.storage.store(new Blob([await twice(() => elevenlabs(voiceId, text, "mp3_24000_48", 2 * TOO_LATE, { model: LIVE_MODEL }))], { type: "audio/mpeg" }));
        await ctx.runMutation(internal.speech.keep, { person: voiceId, hash, file, ours: false, doorId });
        return true;
      } catch { return false; } // the doorstep's second go is the one that tells us
    }));
    return made.every(Boolean);
  },
});

/** One bit's ready, or it isn't coming. If they've said something else since, it's kept but not played. */
export const made = internalMutation({
  args: { doorId: v.id("doors"), person, line: v.number(), at: v.number(), hash: v.string(), file: v.union(v.id("_storage"), v.null()) },
  returns: v.null(),
  handler: async (ctx, { doorId, person, line, at, hash, file }) => {
    const mine = file ? await put(ctx, person, hash, file, false) : null, door = await ctx.db.get("doors", doorId), aside = person === "partner" ? door?.aside : undefined, voice = person === "partner" ? aside : door?.voice;
    if (voice?.line !== line) return null;
    const files = voice.files.map((f, i) => (i === at ? mine : f)), now = { line, files, coming: voice.coming && mine !== null && files.includes(null) };
    await ctx.db.patch("doors", doorId, aside ? { aside: { ...now, text: aside.text } } : { voice: now });
    return null;
  },
});

/** Files a recording. One from the library always takes over. One made in a game only stays if there isn't one already. */
async function put(ctx: MutationCtx, person: Voiced, hash: string, file: Id<"_storage">, keep: boolean): Promise<Id<"_storage">> {
  const had = await clipFor(ctx, hash);
  if (had && !keep) { await ctx.storage.delete(file); return had.file; }
  if (had) { await ctx.storage.delete(had.file); await ctx.db.patch("clips", had._id, { file, keep }); return file; }
  await ctx.db.insert("clips", { hash, person, file, keep, used: Date.now() });
  return file;
}

/** The addresses a phone needs, in order, with a gap for any still being made, and only for a line that's been said. They're long and random, and say nothing about what's in them. */
export async function forPhone(ctx: QueryCtx, door: Doc<"doors">) {
  if (!door.voice) return null;
  const { line, coming, files } = door.voice;
  return { line, coming, clips: await Promise.all(files.map((f) => (f ? ctx.storage.getUrl(f) : null))) };
}

/** The same for whatever your partner's just said. */
export async function asideFor(ctx: QueryCtx, door: Doc<"doors">) {
  if (!door.aside) return null;
  const { line, text, coming, files } = door.aside;
  return { line, text, coming, clips: await Promise.all(files.map((f) => (f ? ctx.storage.getUrl(f) : null))) };
}

/** The hourly clean-up: whatever Claude made up and nobody's said for a week. True if there's more. */
export async function tidyClips(ctx: MutationCtx): Promise<boolean> {
  const old = await ctx.db.query("clips").withIndex("by_keep_and_used", (q) => q.eq("keep", false).lt("used", Date.now() - WEEK)).take(25);
  for (const { _id, file } of old) { await ctx.db.delete("clips", _id); await ctx.storage.delete(file); }
  return old.length === 25;
}

// The rest is for eval/record.ts, run by hand with `convex run`. The key stays on the server.

/** Which of these aren't in the library yet. */
export const missing = internalQuery({
  args: { hashes: v.array(v.string()) },
  returns: v.array(v.string()),
  handler: async (ctx, { hashes }) => {
    const had = await Promise.all(hashes.map((hash) => clipFor(ctx, hash)));
    return hashes.filter((_, i) => !had[i]?.keep);
  },
});

/** Records a few lines, four at a time, and hands back the sound to be checked and levelled. `as` is for trying out other ways of saying them. */
export const record = internalAction({
  args: { lines: v.array(v.object({ person, text: v.string() })), as: v.optional(v.object({ model: v.optional(v.string()), stability: v.optional(v.number()), style: v.optional(v.number()), seed: v.optional(v.number()) })) },
  returns: v.array(v.union(v.string(), v.object({ error: v.string() }))),
  handler: async (_ctx, { lines, as }) => {
    const out: (string | { error: string })[] = [], one = async ({ person, text }: (typeof lines)[number]) => { try {
      const bytes = new Uint8Array(await elevenlabs(person, text, "mp3_44100_128", 60_000, as));
      let s = "";
      for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
      return btoa(s);
    } catch (error) { return { error: error instanceof Error ? error.message : "unknown" }; } };
    let next = 0;
    await Promise.all(Array.from({ length: 4 }, async () => { for (let i = next++; i < lines.length; i = next++) out[i] = await one(lines[i]!); }));
    return out;
  },
});

/** Files finished recordings, sent as text because `convex run` only takes text. */
export const add = internalAction({
  args: { clips: v.array(v.object({ person, hash: v.string(), sound: v.string() })) },
  returns: v.null(),
  handler: async (ctx, { clips }) => {
    await Promise.all(clips.map(async ({ person, hash, sound }) => {
      const file = await ctx.storage.store(new Blob([Uint8Array.from(atob(sound), (c) => c.charCodeAt(0))], { type: "audio/mpeg" }));
      await ctx.runMutation(internal.speech.keep, { person, hash, file });
    }));
    return null;
  },
});

export const keep = internalMutation({
  args: { person, hash: v.string(), file: v.id("_storage"), /** Not if it was only made for today. */ ours: v.optional(v.boolean()), /** Made early, for this door. If he's already waiting to say it, he needn't wait for the second one. */ doorId: v.optional(v.id("doors")) },
  returns: v.null(),
  handler: async (ctx, { person, hash, file, ours = true, doorId }) => {
    const mine = await put(ctx, person, hash, file, ours), door = doorId && (await ctx.db.get("doors", doorId)), voice = door?.voice, text = voice && door.lines[voice.line]?.text;
    if (!door || !voice?.coming || !text) return null;
    const hashes = new Map(await Promise.all(wanted(text).map(async (w) => [w, await filed(person, w)] as const))), had = new Set<string>();
    for (const h of hashes.values()) if (h !== hash && (await clipFor(ctx, h))) had.add(h);
    const parts = plan(text, (w) => (had.has(hashes.get(w) ?? "") ? w : undefined)), at = parts.findIndex((p) => "text" in p && hashes.get(p.text) === hash);
    if (at < 0 || parts.length !== voice.files.length || voice.files[at]) return null;
    const files = voice.files.map((f, i) => (i === at ? mine : f));
    await ctx.db.patch("doors", door._id, { voice: { ...voice, files, coming: files.includes(null) } });
    return null;
  },
});
