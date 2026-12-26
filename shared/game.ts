/** The words every part of the game agrees on: the server, the screen, the doorstep and the AI. */

import type { Twist } from "./arrival.ts";

/** How they look and sound right now. The face, the voice and the words all follow this. */
export const MOODS = ["warm", "chatty", "proud", "puzzled", "suspicious", "hurt", "delighted"] as const;
export type Mood = (typeof MOODS)[number];

export type PersonId = "neighbour" | "gym" | "boss";
export type Line = { who: "you" | "them"; text: string; mood?: Mood };

/** waiting: a friend hasn't joined yet. door: talking. introduce: your partner's here, so say the name. over: it's done. */
export type Phase = "waiting" | "door" | "introduce" | "over";
export type Ending = "right" | "wrong" | "caught" | "silent";

export const SECONDS = 90; // till your partner reaches the door, give or take. See arrival.ts
export const NAME_SECONDS = 15; // to say "this is..."
export const CAUGHT = 3; // three clumsy questions and they've worked it out
export const MAX_WORDS = 240; // letters in one go

/** What one phone is sent. The name isn't in it until it's over, unless you're the one hiding it. */
export type GameView = {
  code: string;
  mode: "solo" | "friend";
  /** you: finding out the name. them: a friend playing the neighbour. watcher: anybody else with the link. */
  role: "you" | "them" | "watcher";
  phase: Phase;
  person: PersonId;
  /** When this part runs out, in milliseconds, or null if no clock's running. */
  endsAt: number | null;
  /** What moved the clock, if anything has. */
  twist?: Twist | null;
  /** 0 to CAUGHT. */
  suspicion: number;
  lines: Line[];
  /** They're working out what to say. */
  thinking: boolean;
  /** How many things you've said. */
  goes: number;
  /** Only sent to a friend playing the neighbour, and to everybody once it's over. */
  name: string | null;
  ending: { how: Ending; called: string | null } | null;
  /** What you've worked out so far, for the notepad: "Starts with M", "6 letters". Only sent to you and to watchers. */
  clues?: string[];
  /** They've noticed you only ever ask about their things. A proper chat puts it right. */
  wondering?: boolean;
  /** What you said each time their eyebrow went up. Only once it's over, for playing back. */
  tells?: string[];
  /** A true story from today's news. Chatting about it brings an eyebrow back down. */
  paper?: { text: string; site: string; /** The real page. */ url?: string; /** A photo of it, if there is one. */ picture?: string } | null;
  /** The friend's here. */
  joined: boolean;
};

/** A Christmas card for your mantelpiece. `called` is what you said, right or wrong. */
export type CardView = { code: string; person: PersonId; name: string; called: string | null; how: Ending; message: string; goes: number; at: number; /** How many seconds were left when you said you'd got it, if you got it right. */ spare?: number };
