import { type Answer, type Asked, fitsClues } from "./brain.ts";
import { factOf, noteOf } from "./clues.ts";
import { CAUGHT } from "./game.ts";
import { calledHim, guessed, sameName, says } from "./names.ts";
import { READY } from "./ready.ts";
import { BLUNT } from "./tricks.ts";

/** Calling him something, rather than asking: "Hi, Clive.", or just "Martin". */
const CALLED = /^\W*(?:(?:[Hh]i|[Hh]iya|[Hh]ello|[Hh]ey|[Ee]vening|[Aa]lright|[Tt]hanks|[Tt]hank you|[Cc]heers|[Bb]ye|[Mm]erry [Cc]hristmas|[Ii]s it|[Ii]t's|[Yy]ou're|[Yy]ou are)[, ]+)?(\p{Lu}\p{Ll}{2,})\W*$/u;
const NOT_ME = ["{wrong}? Who's {wrong}?", "{wrong}? No. Do I look like a {wrong}?", "I'm not {wrong}. Is there somebody behind me?"];
/** The wrong name they've just called him, if they have. `known` says whether a word's really somebody's first name. */
export function wrongName(said: string, name: string, known: (word: string) => boolean): string | null {
  const plain = said.replace(/’/g, "'").trim(), one = CALLED.exec(plain)?.[1] ?? calledHim(plain);
  return [...guessed(plain), ...(one ? [one] : [])].find((n) => known(n) && !says(name, n) && !sameName(n, name)) ?? null;
}

/**
 * Three strikes and the door shuts, by rules anybody can say back: asking his name straight out is one, and calling him the wrong
 * name's another. So is question after question with no chat, at every door: that's what the paper's for. Real players said there was no danger in it,
 * because the first ask was free, and so were most wrong names. Chatting about the paper still takes one away.
 */
export function strikes(asked: Asked, got: Answer, known: (word: string) => boolean): Answer {
  const { suspicion: was, person, name, lines } = asked;
  // You've said it, so it's won. Straight to the point: nobody wants to hear about the snow now.
  if (got.gap?.by === "you") { const all = got.text.split(/(?<=[.!?])\s+/), at = all.findIndex((l) => says(name, l)); return { ...got, text: all.slice(0, at + 1).join(" "), mood: "delighted", suspicion: Math.min(got.suspicion, was) }; }
  if (got.slipped || lines.some((l) => l.who === "them" && says(name, l.text))) return { ...got, suspicion: Math.min(got.suspicion, was) }; // it's out, so there's nothing left to catch you at
  if (got.eased) return got; // somebody's put in a good word
  const wrong = wrongName(asked.said, name, known);
  // "Pauline" for Parveen: right start, right length, and by ear it ends with an N too. That's playing it well, so it gets the opening letters, not a strike.
  const had = (["letter", "start", "count", "last"] as const).filter((c) => asked.clues?.includes(noteOf(c, name, person) ?? "?"));
  if (wrong && had.length > 1 && had.every((c) => fitsClues(wrong, [c], name) || (c === "last" && fitsClues(wrong.replace(/e$/, ""), [c], name)))) {
    const start = had.includes("start") ? null : factOf("start", name, person);
    if (got.clue || !start) return { ...got, free: undefined, suspicion: was, ...(got.clue ? {} : { text: `${wrong}? Good guess, I'll give you that. But it isn't me.` }) };
    return { ...got, free: undefined, suspicion: was, mood: "proud", text: `${wrong}? Good guess, I'll give you that. But no, it's ${start}...`, clue: noteOf("start", name, person)! };
  }
  const struck = wrong !== null || (BLUNT.test(asked.said) && !got.clue);
  const suspicion = struck ? Math.min(CAUGHT, Math.max(was + 1, got.suspicion)) : got.suspicion;
  if (!struck) return { ...got, suspicion };
  const lost = typeof person === "string" ? READY[person].caught : ["You don't know my name, do you? And I came all this way."];
  // If he took it for a hello, he hasn't noticed he's been called the wrong thing. He has now.
  const noticed = wrong && got.trick !== "guess" && !got.clue ? { text: NOT_ME[lines.length % NOT_ME.length]!.replaceAll("{wrong}", wrong) }
    : wrong && READY[typeof person === "string" ? person : "guest"].nudge.includes(got.text) ? { text: `${wrong}? No! ${got.text}` } : {}; // so it's plain he heard it, and then where to look
  return { ...got, ...noticed, free: undefined, suspicion, mood: "suspicious", ...(suspicion >= CAUGHT && got.suspicion < CAUGHT ? { text: lost[lines.length % lost.length]!, clue: undefined } : {}) };
}
