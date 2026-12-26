/** Every ready-written thing they can say, cut into the pieces that get recorded. Read from the game's own files, so a new line only has to be written once. */
import { lastWords, LOST, pieces, toneOf, type Voiced } from "../convex/lib/speech.ts";
import { type CastId, isCast } from "../shared/cast.ts";
import { ON_IT } from "../shared/brain.ts";
import { factOf } from "../shared/clues.ts";
import { FEELS_LEFT_OUT, FISHY, WHY_CHAT } from "../shared/fishing.ts";
import type { Mood, PersonId } from "../shared/game.ts";
import { greeting, tell, warned, type Fact } from "../shared/gossip.ts";
import { FIXED, lovely } from "../shared/met.ts";
import { ORDER, PEOPLE } from "../shared/people.ts";
import { READY_GUESTS } from "../shared/readyguests.ts";
import { CLUES, FORMS, PROP, READY } from "../shared/ready.ts";
import { TONIGHT } from "../shared/tonight.ts";
import { pointsAt, ROUND_THE_BACK, stopsShort, SUGGESTED, TIPS, waysToSay } from "../shared/suggested.ts";

/** `rank`: how soon it's worth recording. Lines without a blank come first, then the ones with a name, or a bit of one, in them. */
export type Piece = { person: Voiced; text: string; tag: string; blank: boolean; rank: number };

const HOW: Record<PersonId, { plain: string; warm: string; wary: string; gossip: string; proud: string; pleased: string; sorry: string; startled: string }> = {
  neighbour: { plain: "deadpan", warm: "warmly", wary: "suspicious", gossip: "confiding", proud: "proudly", pleased: "delighted", sorry: "hurt", startled: "distracted" },
  gym: { plain: "sincerely, cheeky", warm: "cheerful", wary: "suspicious, half laughing", gossip: "gossipy", proud: "proud of himself", pleased: "overjoyed", sorry: "hurt", startled: "suddenly distracted" },
  boss: { plain: "dry, amused", warm: "brisk, pleased with herself", wary: "amused, dangerous", gossip: "scandalised, enjoying it", proud: "proudly", pleased: "delighted, trying to hide it", sorry: "indignant", startled: "breaking off, appalled" },
};
type Feel = keyof (typeof HOW)["neighbour"];
/** How each kind of line's said, and how often it comes up. */
const KINDS: Record<string, [feel: Feel, rank: number]> = {
  slip: ["plain", 3], say: ["plain", 4], spell: ["plain", 5], any: ["plain", 4], shout: ["proud", 4], clue: ["plain", 3], hint: ["plain", 3], after: ["plain", 1], habit: ["plain", 3], brand: ["proud", 5], rest: ["plain", 4],
  more: ["wary", 2], ramble: ["plain", 2], guess: ["plain", 2], size: ["plain", 3], nearly: ["warm", 1], closers: ["warm", 1], kinCall: ["plain", 2], tip: ["warm", 1], reason: ["plain", 2], noRhyme: ["plain", 3], rhymeAgain: ["plain", 3], enough: ["warm", 1],
  worn: ["wary", 2], clumsy: ["wary", 1], wary: ["wary", 1], nudge: ["plain", 0], near: ["warm", 1], same: ["wary", 2], told: ["wary", 2], miss: ["warm", 1], news: ["pleased", 1], spelling: ["plain", 1], chat: ["warm", 1],
  kinClue: ["plain", 3], ask: ["plain", 1], nod: ["warm", 1], kin: ["warm", 1], rude: ["sorry", 2], nonsense: ["plain", 1], right: ["pleased", 2], caught: ["wary", 0], again: ["plain", 4],
};

const strings = (x: unknown): string[] => (typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(strings) : []);

/** Every way of filling the blanks, the same way the game does it. Null when this name hasn't got one. */
function filled(line: string, person: PersonId): string[] {
  const some = [line].flatMap((l) => (l.includes("{prop}") ? [...new Set(Object.values(PROP))].map((p) => l.replaceAll("{prop}", p)) : [l]))
    .flatMap((l) => (l.includes("{tip}") ? Object.values(TIPS).map((t) => l.replace("{tip}", t)) : [l]))
    .flatMap((l) => (l.includes("{n}") ? ["two", "three", "four", "five"].map((n) => l.replace("{n}", n)) : [l]));
  return some.flatMap((l) => (!/\{\w+\}/.test(l) ? [l] : PEOPLE[person].names.flatMap((name) => {
    let out = l.replaceAll("{name}", name).replaceAll("{spelt}", [...name.toUpperCase()].join(", "));
    for (const clue of CLUES) {
      if (!out.includes(`{${clue}}`)) continue;
      const fact = factOf(clue, name, person);
      if (!fact) return [];
      if (clue === "letter" || clue === "last") out = out.replaceAll(`a {${clue}}`, `${/[AEFHILMNORSX]/.test(fact) ? "an" : "a"} {${clue}}`);
      out = out.replaceAll(`{${clue}}`, fact);
    }
    return [out];
  })));
}

/** Gossip that doesn't have a wrong name or a story in it. Those are different every time. */
const facts = (about: PersonId): Fact[] => [
  ...(["right", "caught", "silent"] as const).map((kind) => ({ from: about, kind, what: "" })),
  ...(["label", "phone", "call", "mug", "tag", "form", "email", "nickname", "others", "card", "song", "namesake", "order", "story"] as const).flatMap((what) => (["trick", "keen"] as const).map((kind) => ({ from: about, kind, what }))),
];

/** The commonest first names in Britain, near enough. Your partner gets introduced to these, or to one of ours. Anybody else is said there and then. */
export const COMMON = "David John Paul Mark James Andrew Michael Peter Robert Richard Stephen Christopher Simon Daniel Matthew Thomas Kevin Steven Ian William Brian Anthony Gary Alan Philip Susan Sarah Karen Elizabeth Emma Julie Jane Patricia Christine Claire Laura Rebecca Linda Nicola Mary".split(" ");
const PARTNER: Partial<Record<Mood, string>> = { warm: "delighted, warmly", delighted: "delighted", puzzled: "puzzled, brightly" };
/** Your partner only has a few, so they're recorded whole. It's one breath: "Oh, hello! Have you two met?" */
function partners(): Piece[] {
  const names = new Set([...COMMON, ...ORDER.flatMap((p) => PEOPLE[p].names)]), piece = (text: string, mood: Mood): Piece => ({ person: "partner", text, tag: PARTNER[mood] ?? "warmly", blank: false, rank: 0 });
  const all = [...FIXED.map((l) => piece(l.text, l.mood)), ...[...names].map((n) => piece(lovely(n), "delighted"))];
  return [...new Map(all.map((p) => [p.text, p])).values()];
}

/** What the five who are always ready say first. The rest they make up, like anybody else. Each has a voice of their own, so the voice is who they are. */
export const READY_VOICES = READY_GUESTS.map((g) => g.voice).filter(isCast);
function guests(voice: CastId): Piece[] {
  const all = READY_GUESTS.filter((g) => g.voice === voice).flatMap((g) => [...g.openers, ...g.hellos]).flatMap((l) => pieces(l).map((text, i): Piece => ({ person: voice, text, tag: toneOf(voice, "warm")[i ? 1 : 0], blank: false, rank: 0 })));
  return [...new Map(all.reverse().map((p) => [p.text, p])).values()].reverse();
}

export function library(person: Voiced): Piece[] {
  if (isCast(person)) return guests(person);
  if (person === "partner") return partners();
  const who = PEOPLE[person], all = new Map<string, Piece>();
  const add = (lines: string[], feel: Feel, rank: number) => {
    for (const line of lines) for (const whole of filled(line, person)) for (const text of pieces(whole)) {
      // Only the sentence with the blank in it is different for each name.
      const blank = /\{(name|spelt|letter|start|count|beats|last|rhyme|vowels)\}/.test(line) && !pieces(line.replace(/\{\w+\}/g, "Zz")).includes(text);
      const had = all.get(text), now = { person, text, tag: HOW[person][feel], blank, rank };
      if (!had || had.rank > rank) all.set(text, now);
    }
  };
  add(who.openers, "plain", 0); add([...who.hellos, ...who.leads], "warm", 0); add(who.grudges, "wary", 1);
  add(LOST, "startled", 1);
  add(["Here, look.", "You're the second person to ask me that today."], "plain", 1);
  for (const [kind, lines] of Object.entries(READY[person])) { const [feel, rank] = KINDS[kind] ?? ["plain", 3]; add(strings(lines), feel, rank); }
  for (const ask of SUGGESTED) for (const clue of ["letter", "count", "last", "rhyme", "vowels"] as const) add(waysToSay(person, ask, clue), "plain", 1);
  for (const form of FORMS) add(stopsShort(person, form), "startled", 2);
  add(FISHY[person].flatMap((l) => [l, l.replace(" about my things", "")]), "wary", 1);
  add(strings(FEELS_LEFT_OUT[person]), "warm", 1);
  if (person === "neighbour") { add(WHY_CHAT, "warm", 0); add([ROUND_THE_BACK], "plain", 0); }
  add(SUGGESTED.map(pointsAt), "plain", 1);
  for (const t of TONIGHT) if (t.person === person) { add(t.opens, "warm", 0); add([t.brief, t.tip], "warm", 1); add([...t.look, ...t.asides], "proud", 1); add(t.doing, "warm", 1); }
  add(Object.values(ON_IT), "plain", 1);
  // The clue after a fair wrong guess, with a different ending.
  add(Object.values(READY[person].guess.help).map((l) => l.replace(", if that helps.", ".")), "plain", 3);
  add(["It starts with a {letter}.", "It's got {count} letters.", "It ends with a {last}.", "It sounds a bit like '{rhyme}'."], "plain", 4);
  for (const from of ORDER) {
    if (from === person) continue;
    for (const f of facts(from)) for (let seed = 0; seed < 48; seed++) add([tell(person, f, seed, []), warned(person, f, seed), greeting(person, f, seed), greeting(person, f, seed, true)], "gossip", f.what ? 2 : 1);
  }
  for (const how of ["right", "wrong", "silent"] as const) add([lastWords(how, "{name}")], ({ right: "pleased", wrong: "sorry", silent: "plain" } as const)[how], 0);
  return [...all.values()].filter((p) => /\p{L}/u.test(p.text)).sort((a, b) => Number(a.blank) - Number(b.blank) || a.rank - b.rank);
}

/** What ElevenLabs charges for: the words and the delivery. */
export const letters = (p: Piece) => p.text.length + p.tag.length + 3;
