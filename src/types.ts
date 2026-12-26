import { TooSlow } from "./patience";
import { ConvexError } from "convex/values";
import type { Ending, GameView, Mood, PersonId } from "../shared/game";

export type Go = (path: string) => void;

/** What the doorstep behind the page should be doing. "none" is a page with no door in it. */
export type Scene = {
  look: "home" | "game" | "result" | "none";
  person: PersonId; open: boolean; mood: Mood; talking: boolean; listening: boolean; suspicion: number; partner: number; ending: Ending | null;
  /** They've got today's paper up in front of them. */
  reading: boolean;
  /** What they've turned up with tonight. */
  tonight?: string | null;
  /** Only a guess, while we ask. A page that's come straight here shows nothing rather than the wrong thing. */
  guess?: true;
};
export const CLOSED: Scene = { look: "home", person: "neighbour", open: false, mood: "warm", talking: false, listening: false, suspicion: 0, partner: 0, ending: null, reading: false };

/** How the screens talk about each person. The names they could have stay on the server. */
export const WHO: Record<PersonId, { title: string; the: string; about: string; /** On the front page: a short name, what they're like, and how it stands between you. */ short: string; line: string; pitch: string; he: "he" | "she"; his: "his" | "her"; His: "His" | "Her" }> = {
  neighbour: { title: "Your neighbour", the: "your neighbour", about: "Chatty. Lets things slip.", short: "Neighbour", line: "Chatty. Start here.", pitch: "You forgot his name. Act normal.", he: "he", his: "his", His: "His" },
  gym: { title: "The gym regular", the: "the gym regular", about: "Enormous. Sincere. Took up reading this week.", short: "Gym regular", line: "Enormous. Sincere.", pitch: "You forgot his name. Act normal.", he: "he", his: "his", His: "His" },
  boss: { title: "Your partner’s boss", the: "your partner’s boss", about: "Notices when you’re fishing.", short: "Partner’s boss", line: "Hard. Notices everything.", pitch: "You forgot her name. Act normal.", he: "she", his: "her", His: "Her" },
};
export const PEOPLE_IDS = ["neighbour", "gym", "boss"] as const satisfies readonly PersonId[];
export const nextUp = (person: PersonId): PersonId => PEOPLE_IDS[(PEOPLE_IDS.indexOf(person) + 1) % PEOPLE_IDS.length]!;

export function sayError(error: unknown): string {
  if (error instanceof ConvexError && typeof error.data === "string") return error.data;
  if (error instanceof TooSlow) return "Nobody’s come to the door. That’s us, not you. Try again.";
  return "That didn’t work. Try again.";
}

/** Chat apps get a preview from our own server first, then people land on the game. */
export const shareUrl = (code: string) => `${location.origin}/${location.hostname.endsWith(".convex.site") ? "open/door" : "d"}/${code}`;

const DULL = new Set("about after again their there these thing think would could should where which while being other today really never under still first people".split(" "));
/** Are they chatting about today's story? It only needs one of its longer words, or the paper itself. */
export function aboutPaper(said: string, story: string): boolean {
  const words = (s: string) => s.toLowerCase().match(/\p{L}{5,}/gu) ?? [], theirs = new Set(words(story).filter((w) => !DULL.has(w)));
  return /\b(news|newspaper|the paper|headline)\b/i.test(said) || words(said).some((w) => theirs.has(w));
}

/** Has this line got the name in it, said or spelt out? Only used once it's over, to point at the slip. */
export function hasName(text: string, name: string): boolean {
  const flat = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const letters = flat(name).replace(/[^a-z]/g, "");
  if (!letters) return false;
  return new RegExp(`(^|[^a-z])${letters.split("").join("[\\s.,-]*")}([^a-z]|$)`).test(flat(text));
}

/** The line that gave the name away, or the question that gave you away. */
export function tellingLine(game: GameView & { /** Your questions that raised an eyebrow. */ tells?: string[] }): { title: string; text: string; more?: string[] } | null {
  if (game.ending?.how === "caught") {
    const asked = game.tells ?? [];
    if (asked.length) return { title: "What gave you away", text: asked[0]!, more: asked.slice(1) };
    const yours = game.lines.findLast((l) => l.who === "you");
    return yours ? { title: "What gave you away", text: yours.text } : null;
  }
  const slip = game.name ? game.lines.find((l) => l.who === "them" && hasName(l.text, game.name!)) : undefined;
  if (!slip) return null;
  return { title: game.ending?.how === "right" ? `Where ${game.mode === "friend" ? "they" : WHO[game.person].he} slipped` : "You missed it", text: slip.text };
}
