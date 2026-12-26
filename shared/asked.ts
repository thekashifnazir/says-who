/** What goes round your own words when they come back to you. The words are picked in convex/lib/quote.ts. */
import type { PersonId, Who } from "./game.ts";
import type { Fact } from "./gossip.ts";
import { callFor } from "./ringing.ts";

/** Written on the card, under your question. About the question, never about how you said it, and true if you typed it. */
const UNDER: Record<Who, string[]> = {
  neighbour: ["You asked me that. To my face.", "You really did ask me that.", "I’ve told the gnome you said that."],
  gym: ["You asked me that. I need a sit down.", "Your words. I’m having them on a towel.", "You really said that. Respect."],
  guest: ["You asked me that. To my face.", "You really did ask me that.", "Your words, not mine."],
  boss: ["Your words. I made a note.", "You asked me that. It’s on file.", "I’ve had that minuted."],
};
export const underIt = (person: Who, quote: string) => UNDER[person][quote.length % UNDER[person].length]!;

/** And down the phone, after what they were going to say anyway. */
export const QUOTING: Record<PersonId, string> = { neighbour: "And I quote,", gym: "Word for word,", boss: "Verbatim," };
/** On a small phone there's room for this many letters before the buttons go off the bottom. */
const ROOM = 80;
/** The call, with something you really said in it if there's a short enough one and a short enough line to go with it. */
export function callWith(fact: Fact, seed: number, asked: string[]): { says: string; quote: string | null } {
  for (const quote of asked) for (const n of [0, 1, 2]) {
    const says = callFor(fact, seed + n);
    if (`${says} ${QUOTING[fact.from]} ‘${quote}’`.length <= ROOM) return { says, quote };
  }
  return { says: callFor(fact, seed), quote: null };
}
