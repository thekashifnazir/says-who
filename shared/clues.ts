/** What code can truthfully say about a name without saying it, and the notes that go on the player's notepad. */
import type { PersonId } from "./game.ts";
import { PEOPLE } from "./people.ts";
import type { Clue, Trick } from "./ready.ts";

const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const plain = (name: string) => name.normalize("NFD").replace(/[^a-z]/gi, "");
const some = (n: number, thing: string) => `${NUMBERS[n] ?? n} ${thing}${n === 1 ? "" : "s"}`;
const capital = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** The missing word for each clue, or null if it isn't a safe one for this name. */
export function factOf(clue: Clue, name: string, person: PersonId): string | null {
  const letters = plain(name), { sounds, beats } = PEOPLE[person];
  switch (clue) {
    case "letter": return letters[0]!.toUpperCase();
    case "count": return NUMBERS[letters.length] ?? String(letters.length);
    case "beats": return beats[name] ? some(beats[name], "syllable") : null;
    case "last": return letters.at(-1)!.toUpperCase();
    case "rhyme": return sounds[name] ?? null;
    case "vowels": return /y/i.test(letters) ? null : some(letters.match(/[aeiou]/gi)?.length ?? 0, "vowel"); // nobody agrees about Y
  }
}

/** The note for the notepad: "Starts with M", "6 letters". */
export function noteOf(clue: Clue, name: string, person: PersonId): string | null {
  const fact = factOf(clue, name, person);
  if (!fact) return null;
  switch (clue) {
    case "letter": return `Starts with ${fact}`;
    case "count": return `${plain(name).length} letters`;
    case "beats": case "vowels": return capital(fact);
    case "last": return `Ends with ${fact}`;
    case "rhyme": return `Sounds a bit like ${fact}`;
  }
}

/** Which clue suits which question, so two games don't go the same way. */
const ORDERS: Clue[][] = [
  ["letter", "count", "last", "beats", "rhyme", "vowels"],
  ["beats", "letter", "rhyme", "count", "last", "vowels"],
  ["last", "letter", "beats", "count", "rhyme", "vowels"],
  ["count", "letter", "beats", "last", "rhyme", "vowels"],
];
const SUITS: Partial<Record<Trick, number>> = { label: 0, phone: 0, call: 1, song: 1, others: 1, mug: 2, tag: 0, form: 3, order: 1 };

export function nextClue(name: string, person: PersonId, given: (c: Clue) => boolean, trick: Trick | undefined, seed: number, first?: Clue): Clue | undefined {
  const order = ORDERS[(trick && SUITS[trick]) ?? seed % ORDERS.length]!;
  return [...(first ? [first] : []), ...order].find((c) => !given(c) && factOf(c, name, person));
}

/** A letter on its own, in quotes or not, but not the end of "it's" or the start of "T-shirt". */
const alone = (letter: string) => `(?<!\\p{L})(?<!\\p{L}['’])${letter}(?!['’-]?\\p{L})`;

/** Does this line hand over that clue, and the right one? */
export function gives(clue: Clue, text: string, name: string, person: PersonId): boolean {
  const fact = factOf(clue, name, person);
  if (!fact) return false;
  if (clue === "letter") return new RegExp(alone(fact), "u").test(text) && !/\bends?\b/i.test(text);
  if (clue === "last") return new RegExp(`\\bend(s|ing)? (with|in) (an? )?['‘]?${fact}(?!['’-]?\\p{L})`, "u").test(text);
  if (clue === "count") return new RegExp(`\\b(${fact}|${plain(name).length})[- ]letters?\\b`, "i").test(text);
  return new RegExp(`\\b${fact.replace(" ", "[- ]")}\\b`, "i").test(text);
}

/** A hint nobody asked for, or a wrong one. */
export function wrongHint(text: string, allowed: Clue | null, name: string, person: PersonId): boolean {
  const right = allowed && factOf(allowed, name, person);
  const lone = [...text.matchAll(new RegExp(alone("([B-HJ-Z])"), "gu"))].map((m) => m[1]!);
  // A and I are words too, so those only count as letters after "an".
  lone.push(...[...text.matchAll(/\ban ['‘]?([AI])(?![\p{L}'’]*\p{L})/gu)].map((m) => m[1]!));
  if (lone.some((l) => (allowed !== "letter" && allowed !== "last") || l !== right)) return true;
  const sizes = [...text.matchAll(/\b(\w+)[- ](letters?|syllables?|vowels?)\b/gi)];
  if (sizes.some((m) => allowed === "count" ? !gives("count", m[0], name, person) : NUMBERS.includes(m[1]!.toLowerCase()) && m[0].toLowerCase() !== right)) return true;
  return allowed !== "rhyme" && /\brhymes with\b/i.test(text);
}

