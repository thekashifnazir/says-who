/** One way to look anybody up: the three we've always had, and anybody who's been made up. */
import { ANY_GRUDGES, ANY_LEADS } from "./anybody.ts";
import type { PersonId, Who } from "./game.ts";
import type { Guest } from "./guest.ts";
import { GUEST_NAMES } from "./guestnames.ts";
import { PEOPLE, type Person } from "./people.ts";
import { shares, type Prop } from "./tricks.ts";

/** One of the three by id, or a guest, whole. */
export type Caller = PersonId | Guest;
/** Which lines are theirs. Every table has a fourth row, that fits anybody. */
export const idOf = (who: Caller): Who => (typeof who === "string" ? who : "guest");

type Somebody = Omit<Person, "id" | "they" | "cards"> & { they: Guest["they"] };
const known = new WeakMap<Guest, Somebody>();
/** Everything the brain wants to know about them. */
export function personOf(who: Caller): Somebody {
  if (typeof who === "string") return PEOPLE[who];
  const had = known.get(who);
  if (had) return had;
  const names = GUEST_NAMES[who.they], love = loveOf(who);
  const made: Somebody = {
    title: who.title, line: who.line, look: "", they: who.they, sounds: names.sounds, beats: names.beats, names: Object.keys(names.sounds), leads: ANY_LEADS, hellos: who.hellos, grudges: ANY_GRUDGES, openers: who.openers, bits: who.bits,
    voice: `${who.manner} You're ${toThem(who.title)}. That's how you know each other, so never deny it. What you love is ${love}. Your own name is on ${who.places.map((p) => p.place.replace(/\byour\b/g, "your own")).join(", on ")}.
Every answer you give has one odd, exact thing in it that only you would say: a number, an object, a place, somebody's reaction. A clear answer with nothing odd in it is a wasted one. What you love comes up in about one answer in three. The rest of the time it's the job, your coat, your kitchen, the walk here, or something small you're proud of.
True things about you. Use them when they fit, one at a time, in your own words, and never the same one twice: ${who.bits.join(" / ")}`,
    // One word for each odd thing about them, so there's never two at once. What they love doesn't count, or they could never mention it.
    themes: [...new Set(who.bits.map((b) => (b.toLowerCase().match(/[a-z]{5,}/g) ?? []).filter((w) => !shares(w, love) && !PLAIN.has(w)).sort((x, y) => y.length - x.length)[0]).filter((w) => w !== undefined))],
  };
  known.set(who, made);
  return made;
}
const PLAIN = new Set("about after again always another because before behind being between could every everybody everyone front might never nobody other people person really should since somebody something still their there these thing things think those thought through under until usually where which while without would years".split(" "));
/** "Your dentist", to them, is the player's dentist. */
const toThem = (title: string) => title.replace(/^Your /, "the player's ").replace(/^The one /, "the one ").replace(/^The /, "the ").replace(/^Somebody /, "somebody the player knows ").replace(/\byour\b/g, "the player's");

/** "Really into ferrets." is ferrets. */
export const loveOf = (g: Guest) => g.look.love ?? (/\b(?:into|about|loves|likes|collects|plays|with|on)\b (.+?)\.?$/i.exec(g.line)?.[1] ?? "all sorts");

/** Which of a guest's own places they've asked about, if any: "What does it say on the ferret's collar?" It's as good as a parcel. */
export type Spot = `place${number}`;
const AFTER_IT: Record<Guest["places"][number]["trick"], RegExp> = {
  label: /\b(says?|said|written|read|reads|whose|name|painted|printed|engraved|embroidered|stitched|sewn|label\w*)\b|\bwhat('?s| is| was)\b.{0,12}\bon\b/i, call: /\b(shout|call|yell|chant|cheer|announce|say|scream|name)(s|ed|ing)?\b/i, sign: /\b(sign|write|put|name|end)(s|ed|ing)?\b/i,
};
export function placeIn(said: string, who: Caller): Spot | undefined {
  if (typeof who === "string" || /\bmy (name|badge|parcel|mug)\b/i.test(said) || !/\?|\b(read|what|who|whose|how|sign)\b/i.test(said)) return undefined;
  // Only the bit that's asking. A label mentioned on the way isn't a question about one.
  said = said.split(/(?<=[.?!])\s+/).filter((l) => /\?|\b(read|what|whose|how do|sign)\b/i.test(l)).at(-1) ?? said;
  // "Who do I ring if I find one?" The first place is always to do with whatever's gone wrong.
  if (who.mess && LOST_ONE.test(said)) return "place0";
  said = said.replace(/\b(did|do) (you|they|i) (say|mean)\b/gi, ""); // "did you say you're coming in?" isn't after what it says
  const love = loveOf(who), fits = who.places.map((p, i) => {
    if (!AFTER_IT[p.trick].test(said)) return { i, n: 0 };
    // Word for word, and what they love counts for less, because it's in most of them.
    const words = [...new Set(`${p.place} ${p.hint}`.toLowerCase().match(/[a-z]{4,}/g) ?? [])].filter((w) => !SAYING.test(w));
    return { i, n: words.reduce((n, w) => n + (shares(w, said) ? (shares(w, love) ? 1 : 2) : 0), 0) };
  }).sort((a, b) => b.n - a.n);
  return fits[0]?.n ? `place${fits[0].i}` : undefined;
}
/** The neighbour's gentle rules are for anybody you made up as well: it's your own person, and you've only just met them. */
export const isEasy = (who: Caller) => who === "neighbour" || typeof who !== "string";
/** They've just been told where to look: "Ask me what it says on my ferret's collar." Then nearly anything short about it is them asking. */
export function pointedAt(said: string, who: Caller, before: string): Spot | undefined {
  if (typeof who === "string" || !/\b(says?|said|read|look|see|what|shouts?|sign|writing|written|on it|go on|tell)\b/i.test(said)) return undefined;
  const i = who.places.findIndex((p) => before.includes(p.hint));
  return i >= 0 && (said.split(/\s+/).length < 15 || shares(who.places[i]!.hint, said)) ? `place${i}` : undefined;
}
const LOST_ONE = /\bwho (do|should|shall|can|would|am) i (ring|call|phone|tell|contact|shout|give|return|say|hand)\b|\bif (i|we) (find|see|catch|spot|get)\b.*\b(who|whose|name)\b|\b(who|whose)\b.*\bif (i|we) (find|see|catch|spot|get)\b|\bwho (does|do) (it|they|that|this|these|those) belong to\b|\bwhose (is|are) (it|that|this|these|those|they)\b/i;
const SAYING = /^(what|says?|said|shout\w*|call\w*|sign\w*|your|when|they|them|with|from|people|name|written|write|read|yell\w*|coming|start|front|back|bottom|side|biggest|best|line)$/;
export const spotOf = (who: Caller, prop: Prop | Spot | undefined) => (typeof who === "string" || !prop?.startsWith("place") ? undefined : who.places[Number(prop.slice(5))]);
/** "The collar on your biggest ferret" is the collar. */
export const nounOf = (place: string) => place.replace(/^(the|a|an|your)\s+/i, "").split(/,| (?:on|of|in|at|for|by|when|where|with|to|you|round|under|inside|behind)\b/)[0]!.trim() || "that";

/** Is what they love in there? "The smallest ferret" will do for ferrets. */
export function mentions(love: string, text: string): boolean {
  const stems = (love.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter((w) => !/^(the|and|for|with|really|old|new|going|doing|making|watching|all|sorts)$/.test(w)).map((w) => w.replace(/(?<=.{3})(ies|ing|ers|es|s|e|y)$/, ""));
  return !stems.length || stems.some((s) => new RegExp(`\\b${s}`, "i").test(text));
}
