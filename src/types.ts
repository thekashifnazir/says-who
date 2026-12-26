import { TooSlow } from "./patience";
import { ConvexError } from "convex/values";
import type { Ending, GameView, GuestSeen, Mood, PersonId, Who } from "../shared/game";

export type Go = (path: string) => void;

/** What the doorstep behind the page should be doing. "none" is a page with no door in it. */
export type Scene = {
  look: "home" | "game" | "result" | "none";
  person: Who;
  /** Only for somebody made up. `made` is how many steps have really happened, while they're on their way. */
  guest?: { look?: GuestSeen["look"]; they?: GuestSeen["they"]; made?: number };
  open: boolean; mood: Mood; talking: boolean; listening: boolean; /** Working out what to say. */ thinking?: boolean; suspicion: number; partner: number; ending: Ending | null;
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
  neighbour: { title: "Your neighbour", the: "your neighbour", about: "Chatty. Lets things slip.", short: "Neighbour", line: "Easy. Start here.", pitch: "Find out his name without asking. Three strikes and you’re out.", he: "he", his: "his", His: "His" },
  gym: { title: "The gym regular", the: "the gym regular", about: "Enormous. Sincere. Took up reading this week.", short: "Gym regular", line: "Trickier. Enormous.", pitch: "Find out his name without asking. Three strikes and you’re out.", he: "he", his: "his", His: "His" },
  boss: { title: "Your partner’s boss", the: "your partner’s boss", about: "Notices when you’re fishing.", short: "Partner’s boss", line: "Hard. Notices everything.", pitch: "Find out her name without asking. Three strikes and you’re out.", he: "she", his: "her", His: "Her" },
};
/** The same for whoever it is, with the little words for them. Some people you make up are "they". */
export type Them = { title: string; the: string; he: "he" | "she" | "they"; his: "his" | "her" | "their"; him: "him" | "her" | "them"; hes: "he’s" | "she’s" | "they’re" };
const WORDS = { he: { he: "he", his: "his", him: "him", hes: "he’s" }, she: { he: "she", his: "her", him: "her", hes: "she’s" }, they: { he: "they", his: "their", him: "them", hes: "they’re" } } as const;
export function themOf({ person, guest }: { person: Who; guest?: Omit<GuestSeen, "look"> | null }): Them {
  if (person !== "guest") return { title: WHO[person].title, the: WHO[person].the, ...WORDS[WHO[person].he] };
  const title = guest?.title || "Somebody";
  return { title, the: title.charAt(0).toLowerCase() + title.slice(1), ...WORDS[guest?.they ?? "they"] };
}
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Whose cards a visitor borrows, till they've got their own. */
export const homeOf = (person: Who): PersonId => (person === "guest" ? "neighbour" : person);
/** For the picture behind the page. */
export const bodyOf = (guest?: GuestSeen | null) => (guest ? { guest: { look: guest.look, they: guest.they } } : {});
export const PEOPLE_IDS = ["neighbour", "gym", "boss"] as const satisfies readonly PersonId[];
export const nextUp = (person: PersonId): PersonId => PEOPLE_IDS[(PEOPLE_IDS.indexOf(person) + 1) % PEOPLE_IDS.length]!;

export function sayError(error: unknown): string {
  if (error instanceof ConvexError && typeof error.data === "string") return error.data;
  if (error instanceof TooSlow) return "Nobody’s come to the door. That’s us, not you. Try again.";
  return "That didn’t work. Try again.";
}

/** Somebody made up has a door of their own to send. */
export const guestUrl = (code: string) => `${location.origin}/${location.hostname.endsWith(".convex.site") ? "open/" : ""}who/${code}`;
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
  return { title: game.ending?.how === "right" ? `Where ${game.mode === "friend" ? "they" : themOf(game).he} slipped` : "You missed it", text: slip.text };
}
