/** What code can truthfully say about a name without saying it, and the notes that go on the player's notepad. */
import type { Clue, Form } from "./ready.ts";
import { personOf, type Caller } from "./who.ts";

const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const plain = (name: string) => name.normalize("NFD").replace(/[^a-z]/gi, "");
const some = (n: number, thing: string) => `${NUMBERS[n] ?? n} ${thing}${n === 1 ? "" : "s"}`;
const capital = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** The first two or three letters, if they can be said out loud. "Cl" can't, so it's "Cli". There's no way to half say Rhys, or Siobhan. */
export function startOf(name: string): string | null {
  const letters = plain(name), most = letters.length >> 1, n = Math.max(2, Math.min(3, most));
  if (/^(rh|sio|sha?u|ts)/i.test(letters)) return null;
  const start = [n, 2, n + 1].map((k) => letters.slice(0, k)).find((l) => l.length <= n + 1 && (/[aeiou]/i.test(l) || /^[^aeiou]y$/i.test(l)));
  return start && start.length < letters.length - 1 ? capital(start.toLowerCase()) : null;
}

/** The missing word for each clue, or null if it isn't a safe one for this name. */
export function factOf(clue: Clue, name: string, person: Caller): string | null {
  const letters = plain(name), { sounds, beats } = personOf(person);
  switch (clue) {
    case "letter": return letters[0]!.toUpperCase();
    case "start": return startOf(name);
    case "count": return NUMBERS[letters.length] ?? String(letters.length);
    case "beats": return beats[name] ? some(beats[name], "syllable") : null;
    case "last": return letters.at(-1)!.toUpperCase();
    case "rhyme": return sounds[name] ?? null;
    case "vowels": return /y/i.test(letters) ? null : some(letters.match(/[aeiou]/gi)?.length ?? 0, "vowel"); // nobody agrees about Y
  }
}

/** The note for the notepad: "Starts with M", "6 letters". */
export function noteOf(clue: Clue, name: string, person: Caller): string | null {
  const fact = factOf(clue, name, person);
  if (!fact) return null;
  switch (clue) {
    case "letter": case "start": return `Starts with ${fact}`;
    case "count": return `${plain(name).length} letters`;
    case "beats": case "vowels": return capital(fact);
    case "last": return `Ends with ${fact}`;
    case "rhyme": return `Sounds a bit like ${fact}`;
  }
}

/** The clues that come out naturally, in the order for today. You can't shout a number of letters, or see a rhyme on a mug. */
const ORDERS: Record<Form, Clue[]> = {
  read: ["letter", "last", "count"], sign: ["letter", "last", "count"], say: ["letter", "rhyme"], spell: ["letter", "last", "count", "vowels"],
  put: ["letter", "rhyme", "count"], introduce: ["letter", "rhyme", "count"], others: ["letter", "rhyme", "last", "count"],
};

export function nextClue(name: string, person: Caller, given: (c: Clue) => boolean, form: Form, first?: Clue, habit: Clue[] = []): Clue | undefined {
  const place = (c: Clue) => habit.indexOf(c), today = [...ORDERS[form]].sort((a, b) => place(a) - place(b));
  // Nobody can do anything with "two vowels" or "seven letters" on its own, so the first clue's always one you can start from.
  const USEFUL: Clue[] = ["letter", "rhyme", "last"], none = !(["letter", "rhyme", "last", "count", "vowels", "beats", "start"] as Clue[]).some(given);
  return [...(first ? [first, "letter", "count", "last", "rhyme"] as Clue[] : none ? [...today.filter((c) => USEFUL.includes(c)), ...USEFUL, ...today] : today)].find((c) => !given(c) && factOf(c, name, person));
}

/** A letter on its own, in quotes or not, but not the end of "it's" or the start of "T-shirt". */
const alone = (letter: string) => `(?<!\\p{L})(?<!\\p{L}['’])${letter}(?!['’-]?\\p{L})`;

/** Does this line hand over that clue, and the right one? */
export function gives(clue: Clue, text: string, name: string, person: Caller): boolean {
  const fact = factOf(clue, name, person);
  if (!fact) return false;
  if (clue === "letter") return new RegExp(alone(fact), "u").test(text) && !/\bends?\b/i.test(text);
  if (clue === "start") return new RegExp(`(?<!\\p{L})${fact}\\.\\.\\.`, "u").test(text);
  if (clue === "last") return new RegExp(`\\bend(s|ing)? (with|in) (an? |a (\\w+ )+)?['‘]?${fact}(?!['’-]?\\p{L})`, "u").test(text);
  if (clue === "count") return new RegExp(`\\b(${fact}|${plain(name).length})[- ]letters?\\b`, "i").test(text);
  if (clue === "rhyme" && !/\bsounds?\b.{0,16}\blike\b|\brhymes with\b/i.test(text)) return false; // on its own it's only an odd word
  return new RegExp(`\\b${fact.replace(" ", "[- ]")}\\b`, "i").test(text);
}

/** A hint nobody asked for, or a wrong one. */
export function wrongHint(text: string, allowed: Clue | null, name: string, person: Caller): boolean {
  const right = allowed && factOf(allowed, name, person);
  const lone = [...text.matchAll(new RegExp(alone("([B-HJ-Z])"), "gu"))].map((m) => m[1]!);
  // A and I are words too, so those only count as letters after "an".
  lone.push(...[...text.matchAll(/\ban ['‘]?([AI])(?![\p{L}'’]*\p{L})/gu)].map((m) => m[1]!));
  if (lone.some((l) => (allowed !== "letter" && allowed !== "last") || l !== right)) return true;
  const sizes = [...text.matchAll(/\b(\w+)[- ](letters?|syllables?|vowels?)\b/gi)];
  if (sizes.some((m) => allowed === "count" ? !gives("count", m[0], name, person) : NUMBERS.includes(m[1]!.toLowerCase()) && m[0].toLowerCase() !== right)) return true;
  return allowed !== "rhyme" && /\brhymes with\b/i.test(text);
}

