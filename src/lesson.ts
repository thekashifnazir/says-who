import type { Mood } from "../shared/game";

/**
 * How to play, in five taps. It's all written down here: no server, no clock and no AI, so it can't go wrong.
 * He's always Keith. His lines are recorded in public/learn, by id, so change the words and that one needs recording again.
 */
export const LINES = {
  hello: { text: "Only me! Don't mind the parcel. I've grown attached to it.", mood: "warm", tag: "warmly" },
  blunt: { text: "Ha! Six years next door and you ask me that. You are funny.", mood: "suspicious", tag: "suspicious" },
  parcel: { text: "Just my initial, a big K. It saves on ink.", mood: "proud", tag: "proudly" },
  coach: { text: "My name! It sounds a bit like 'teeth' when it's loud.", mood: "suspicious", tag: "suspicious" },
  paper: { text: "A goose got on the number nine bus. It had the right change, and everything.", mood: "delighted", tag: "delighted" },
  keith: { text: "Keith! That's me! You remembered! I'm telling the gnome.", mood: "delighted", tag: "delighted" },
} as const satisfies Record<string, { text: string; mood: Mood; tag: string }>;
export type LineId = keyof typeof LINES;

export type Step = "hello" | "blunt" | "clue" | "second" | "calm" | "guess" | "right";
export type Name = "Kevin" | "Keith" | "Kenneth";
type Said = { /** What you say. */ say: string; to: Step };
export type Scene = {
  line: LineId; /** What you've got to know, over his head. */ tip: string; /** What there is to tap. */ taps: Said[]; clues: string[]; /** How far up the path your partner is. */ partner: number; reading?: true;
};
const K = "Starts with K", TEETH = "Sounds a bit like teeth";
const PARCEL: Said = { say: "What’s on that parcel?", to: "clue" };

export const STEPS: Record<Step, Scene> = {
  hello: { line: "hello", tip: "You’ve forgotten his name. Don’t ask for it. Ask about something it’s written on.", taps: [PARCEL, { say: "What’s your name?", to: "blunt" }], clues: [], partner: 0.12 },
  blunt: { line: "blunt", tip: "Asking straight out makes him suspicious. Three of these and you’re rumbled.", taps: [PARCEL], clues: [], partner: 0.2 },
  clue: { line: "parcel", tip: "A clue! You need two or three. Who shouts his name?", taps: [{ say: "What does your coach shout?", to: "second" }], clues: [K], partner: 0.36 },
  second: { line: "coach", tip: "Another clue! But that’s too many questions in a row. Chat for a second.", taps: [{ say: "What’s in the paper today?", to: "calm" }], clues: [K, TEETH], partner: 0.52 },
  calm: { line: "paper", tip: "He’s calmed down. Now put your clues together.", taps: [{ say: "So, who is he?", to: "guess" }], clues: [K, TEETH], partner: 0.7, reading: true },
  guess: { line: "paper", tip: "Starts with K. Sounds like teeth. So he’s…", taps: [], clues: [K, TEETH], partner: 0.8 },
  right: { line: "keith", tip: "That’s the whole game. Now do it for real, with about two minutes on the clock. It stops while he’s talking.", taps: [], clues: [K, TEETH], partner: 1 },
};
export const NAMES: Name[] = ["Kevin", "Keith", "Kenneth"];
/** Why it isn't that one. */
export const WRONG: Record<Exclude<Name, "Keith">, string> = { Kevin: "Kevin starts with K, but it doesn’t sound like teeth.", Kenneth: "Kenneth starts with K. Now say it next to “teeth”. Not quite." };

export type Lesson = { step: Step; eyebrows: number; /** Names you've tried. */ tried: Name[] };
export const BEGIN: Lesson = { step: "hello", eyebrows: 0, tried: [] };
/** On to the next bit. Eyebrows do what they'd do in the real game. */
export const next = (now: Lesson, to: Step): Lesson => ({ ...now, step: to, eyebrows: Math.max(0, now.eyebrows + (to === "blunt" || to === "second" ? 1 : to === "calm" ? -1 : 0)) });
export const guessName = (now: Lesson, name: Name): Lesson => (name === "Keith" ? next(now, "right") : { ...now, tried: [...now.tried.filter((n) => n !== name), name] });
