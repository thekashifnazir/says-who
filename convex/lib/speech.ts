/** Their voices, and how a line's found in the library. Shared by the server and eval/record.ts, so there's nothing from Convex in here. */
import type { Ending, Mood, Speaker } from "../../shared/game.ts";

/** Change how somebody sounds, and put their number up: their old recordings are left behind, and new ones made. Nobody else's change. */
export const VERSIONS: Record<Speaker, number> = { neighbour: 1, gym: 2, boss: 2, partner: 1 };
/** Your partner's was designed to be nobody in particular: light, warm and gently Welsh. */
export const VOICES: Record<Speaker, string> = { partner: "h6FVp9OrHb9k5y1C2V2z", neighbour: "HxjqnzQog6Noo5wmWIIu", gym: "fKLD2a1JhilAQ5jaDdZR", boss: "ge0XVwjxLeOBR6lRcoV6" };
/** Tried from 0.3 to 0.5 by 0.3 to 0.7, and it made no odds. It's the delivery in square brackets that does the acting. */
export const SETTINGS = { stability: 0.4, similarity_boost: 0.85, style: 0.5, use_speaker_boost: true };
/** ElevenLabs' most expressive one, for the recordings. */
export const MODEL = "eleven_v4";
/** The same one made for speed, for lines Claude's just come up with. In a third of the time it's the same voice: within a note, and the same pace. */
export const LIVE_MODEL = "eleven_v4_turbo";
/** How to say a line that's not been recorded, going by their mood: how it starts, then how it goes on. The recordings have their own, in eval/lines.ts. */
export const TONES: Record<Speaker, Record<Mood, [start: string, then: string]>> = {
  neighbour: {
    warm: ["warmly", "deadpan"], chatty: ["cheerful, chatty", "deadpan"], proud: ["proudly", "deadpan"], puzzled: ["puzzled", "amused"],
    suspicious: ["suspicious", "confiding"], hurt: ["hurt", "quietly dignified"], delighted: ["delighted", "warmly"],
  },
  gym: {
    warm: ["cheerful", "sincerely, cheeky"], chatty: ["excited", "matter of fact, cheeky"], proud: ["proud of himself", "sincerely, cheeky"], puzzled: ["puzzled", "half laughing"],
    suspicious: ["suspicious", "half laughing"], hurt: ["hurt", "sincerely"], delighted: ["overjoyed", "excited"],
  },
  partner: {
    warm: ["delighted, warmly", "warmly"], chatty: ["cheerful, chatty", "warmly"], proud: ["proudly", "cheerful"], puzzled: ["puzzled, brightly", "brightly"],
    suspicious: ["puzzled", "brightly"], hurt: ["a little hurt", "brightly"], delighted: ["delighted", "warmly"],
  },
  boss: {
    warm: ["brisk, pleased with herself", "dry, amused"], chatty: ["dry, amused", "deadpan"], proud: ["proudly", "dry, amused"], puzzled: ["puzzled, unimpressed", "dry, amused"],
    suspicious: ["amused, dangerous", "quietly menacing"], hurt: ["indignant", "coldly"], delighted: ["delighted, trying to hide it", "dry, amused"],
  },
};

/** Quotes and dots are typed two ways, and they sound the same. */
export const spoken = (text: string) => text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, "...").replace(/\s+/g, " ").trim();

/** What a clip's filed under. It's never sent to a phone: anybody could work it out from a guess at the line. */
export async function filed(person: Speaker, text: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode([VERSIONS[person], person, VOICES[person], MODEL, spoken(text)].join("|")));
  return [...new Uint8Array(hash)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * A line's nearly always a few ready-written bits put together: an answer, a remark, a tip. So
 * it's recorded sentence by sentence, and a few hundred recordings make many thousands of lines.
 * "It says Ke... sorry, van going past." is two, because he'd stop there anyway.
 */
export const sentences = (text: string) => spoken(text).split(/(?<=[.!?]['"]?)\s+(?=['"]?[A-Z0-9])|(?<=\.\.\.)\s+/).filter(Boolean);
const short = (s: string, before = "") => s.split(/\s+/).length < 3 && !s.endsWith("...") && !before.endsWith("...");
/** The bits worth recording from one ready-written line. "Mate!" by itself sounds cut off, so it stays with what comes next. */
export function pieces(text: string): string[] {
  const out: string[] = [];
  let held = "";
  sentences(text).forEach((s, i, all) => {
    held = held ? `${held} ${s}` : s;
    if (!short(s, all[i - 1])) { out.push(held); held = ""; }
  });
  if (held) { if (out.length) out.push(`${out.pop()} ${held}`); else out.push(held); }
  return out;
}

/** The line in order, as recordings we've got, using the longest we can, and bits that still need saying. */
export function plan<T>(line: string, has: (piece: string) => T | undefined): ({ got: T } | { text: string })[] {
  const all = sentences(line), out: ({ got: T } | { text: string })[] = [];
  let gap: string[] = [];
  const close = () => { if (gap.length) out.push(...pieces(gap.join(" ")).map((text) => ({ text }))); gap = []; };
  for (let i = 0; i < all.length;) {
    let got: T | undefined, n = Math.min(LONGEST, all.length - i);
    for (; n > 0; n--) if ((got = has(all.slice(i, i + n).join(" "))) !== undefined) break;
    if (got === undefined) { gap.push(all[i]!); i++; continue; }
    close();
    out.push({ got });
    i += n;
  }
  close();
  return out;
}
const LONGEST = 3;
/** Everything plan() might ask for. */
export function wanted(line: string): string[] {
  const all = sentences(line).slice(0, 12);
  return all.flatMap((_, i) => Array.from({ length: Math.min(LONGEST, all.length - i) }, (_, n) => all.slice(i, i + n + 1).join(" ")));
}

/** What they say on the doorstep once it's over. Being rumbled has its own line already. The screen says the same words. */
export const lastWords = (how: Exclude<Ending, "caught">, name: string) => ({ right: `${name}! That's me!`, wrong: `It's... ${name}.`, silent: `It's ${name}, by the way.` })[how];

/** Said when the AI can't answer. It gives nothing away, and doesn't hold anything against you. */
export const LOST = ["Sorry, I was miles away. What were you saying?", "Hang on, there's a bus going past. Say that again?", "Sorry, somebody waved at me. Go on."];
