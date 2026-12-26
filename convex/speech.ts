import { v } from "convex/values";
import type { PersonId } from "../shared/game.ts";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { env, internalAction, internalMutation, internalQuery, type ActionCtx, type MutationCtx, type QueryCtx } from "./_generated/server";
import { cover, filed, MODELS, SETTINGS, spoken, VOICES, wanted, type Made } from "./lib/speech.ts";
import { allowed, limits } from "./limits";
import { person } from "./schema";

/**
 * Their voices. Ready-written lines are recorded ahead (eval/record.ts) and kept for good.
 * Anything Claude's just made up is spoken there and then, and kept for a week in case it's
 * said again. Only a line that's just been said in a real game is ever looked up or made: there's
 * nothing here a phone can ask for. The words are already on the screen, so a late or missing
 * voice holds nothing up, and the phone mumbles it instead.
 */
const DAY = 24 * 60 * 60 * 1000, WEEK = 7 * DAY;
const TOO_LATE = 5000;

const clipFor = async (ctx: QueryCtx, person: PersonId, made: Made, text: string) => {
  const hash = await filed(person, made, text);
  return await ctx.db.query("clips").withIndex("by_hash", (q) => q.eq("hash", hash)).unique();
};

/** The recordings that make up this line, or null if there's one missing. */
async function recorded(ctx: MutationCtx, person: PersonId, line: string): Promise<Id<"_storage">[] | null> {
  const bits = new Map(await Promise.all(wanted(line).map(async (w) => [w, (await clipFor(ctx, person, "library", w))?.file] as const)));
  const all = cover(line, (w) => bits.get(w));
  if (all) return all;
  const fresh = await clipFor(ctx, person, "live", line);
  if (!fresh) return null;
  if (Date.now() - fresh.used > DAY) await ctx.db.patch("clips", fresh._id, { used: Date.now() });
  return [fresh.file];
}

/** Call it when a line's just been said. True if it's in the library. If not, somebody has to make it. */
export async function voice(ctx: MutationCtx, doorId: Id<"doors">, person: PersonId, line: number, text: string): Promise<boolean> {
  const files = await recorded(ctx, person, text), possible = Boolean(env.ELEVENLABS_API_KEY);
  await ctx.db.patch("doors", doorId, { voice: { line, files: files ?? [], coming: !files && possible } });
  return Boolean(files) || !possible;
}

/** For a line that wasn't an answer: the first one, and the last. Counted here, where we know whose connection it is. */
export async function voiceSoon(ctx: MutationCtx, doorId: Id<"doors">, person: PersonId, line: number, text: string) {
  if (await voice(ctx, doorId, person, line, text)) return;
  if (await allowed(ctx, "Speech", text.length)) await ctx.scheduler.runAfter(0, internal.speech.make, { doorId, person, line, text });
  else await ctx.db.patch("doors", doorId, { voice: { line, files: [], coming: false } });
}

async function elevenlabs(person: PersonId, made: Made, text: string, waitMs: number): Promise<Blob> {
  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICES[person]}?output_format=${made === "live" ? "mp3_44100_64" : "mp3_44100_128"}`, {
    method: "POST",
    headers: { "xi-api-key": env.ELEVENLABS_API_KEY ?? "", "Content-Type": "application/json" },
    signal: AbortSignal.timeout(waitMs),
    body: JSON.stringify({ text: spoken(text), model_id: MODELS[made], voice_settings: SETTINGS }),
  });
  if (!response.ok) throw new Error(`ElevenLabs answered ${response.status}`);
  return new Blob([await response.arrayBuffer()], { type: "audio/mpeg" });
}

/** Says it for the first time. If it can't, the phone's told straight away, so it can mumble. */
export async function sayIt(ctx: ActionCtx, said: { doorId: Id<"doors">; person: PersonId; line: number; text: string }) {
  const { doorId, person, line, text } = said;
  let file: Id<"_storage"> | null = null;
  try {
    file = await ctx.storage.store(await elevenlabs(person, "live", text, TOO_LATE));
  } catch (error) {
    if ((await limits.limit(ctx, "speechAlert")).ok) await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "voice-failed", status: Number(/answered (\d{3})/.exec(String(error))?.[1]) || undefined });
  }
  await ctx.runMutation(internal.speech.made, { doorId, person, line, hash: await filed(person, "live", text), file });
}

export const make = internalAction({
  args: { doorId: v.id("doors"), person, line: v.number(), text: v.string() },
  returns: v.null(),
  handler: async (ctx, said) => { await sayIt(ctx, said); return null; },
});

/** It's ready, or it isn't coming. If they've said something else since, it's kept but not played. */
export const made = internalMutation({
  args: { doorId: v.id("doors"), person, line: v.number(), hash: v.string(), file: v.union(v.id("_storage"), v.null()) },
  returns: v.null(),
  handler: async (ctx, { doorId, person, line, hash, file }) => {
    const mine = file ? await put(ctx, person, hash, file, false) : null, door = await ctx.db.get("doors", doorId);
    if (door?.voice?.line === line && door.voice.coming) await ctx.db.patch("doors", doorId, { voice: { line, files: mine ? [mine] : [], coming: false } });
    return null;
  },
});

/** Files a recording. If there's one already, that stays and the new one goes. */
async function put(ctx: MutationCtx, person: PersonId, hash: string, file: Id<"_storage">, keep: boolean): Promise<Id<"_storage">> {
  const had = await ctx.db.query("clips").withIndex("by_hash", (q) => q.eq("hash", hash)).unique();
  if (had) { await ctx.storage.delete(file); return had.file; }
  await ctx.db.insert("clips", { hash, person, file, keep, used: Date.now() });
  return file;
}

/** The addresses a phone needs, and only for a line that's been said. They're long and random, and say nothing about what's in them. */
export async function forPhone(ctx: QueryCtx, door: Doc<"doors">) {
  if (!door.voice) return null;
  const { line, coming, files } = door.voice, clips = await Promise.all(files.map((f) => ctx.storage.getUrl(f)));
  return { line, coming, clips: clips.every((c) => c !== null) ? clips : [] };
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
    const had = await Promise.all(hashes.map((hash) => ctx.db.query("clips").withIndex("by_hash", (q) => q.eq("hash", hash)).unique()));
    return hashes.filter((_, i) => !had[i]);
  },
});

/** Records a few lines, four at a time, and hands back the sound to be checked and levelled. */
export const record = internalAction({
  args: { lines: v.array(v.object({ person, text: v.string() })) },
  returns: v.array(v.union(v.string(), v.object({ error: v.string() }))),
  handler: async (_ctx, { lines }) => {
    const out: (string | { error: string })[] = [], one = async ({ person, text }: (typeof lines)[number]) => { try {
      const bytes = new Uint8Array(await (await elevenlabs(person, "library", text, 60_000)).arrayBuffer());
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
    for (const { person, hash, sound } of clips) {
      const file = await ctx.storage.store(new Blob([Uint8Array.from(atob(sound), (c) => c.charCodeAt(0))], { type: "audio/mpeg" }));
      await ctx.runMutation(internal.speech.keep, { person, hash, file });
    }
    return null;
  },
});

export const keep = internalMutation({
  args: { person, hash: v.string(), file: v.id("_storage") },
  returns: v.null(),
  handler: async (ctx, { person, hash, file }) => { await put(ctx, person, hash, file, true); return null; },
});
