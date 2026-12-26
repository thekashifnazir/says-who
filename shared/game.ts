/** The words every part of the game agrees on: the server, the screen, the doorstep and the AI. */

import type { Twist } from "./arrival.ts";
import type { Guest } from "./guest.ts";

/** How they look and sound right now. The face, the voice and the words all follow this. */
export const MOODS = ["warm", "chatty", "proud", "puzzled", "suspicious", "hurt", "delighted"] as const;
export type Mood = (typeof MOODS)[number];

export type PersonId = "neighbour" | "gym" | "boss";
/** Whoever's at the door: one of the three, or somebody you've made up. */
export type Who = PersonId | "guest";
/** All a phone's ever told about somebody made up. Never what they might be called, or where it's written. */
export type GuestSeen = Pick<Guest, "title" | "line" | "they" | "look">;
/** Anybody with a voice. Your partner's only ever on their way, till they aren't. */
export type Speaker = PersonId | "partner";
export type Line = { who: "you" | "them"; text: string; mood?: Mood };

/** waiting: a friend hasn't joined yet. door: talking. introduce: your partner's here, so say the name. over: it's done. */
export type Phase = "waiting" | "door" | "introduce" | "over";
export type Ending = "right" | "wrong" | "caught" | "silent";

/** Till your partner reaches the door, give or take (see arrival.ts). It's your own time: it stops while they're thinking or talking. */
export const SECONDS = 120;
export const FIRST_SECONDS = 150; // your first game ever
export const FRIEND_SECONDS = 150; // a friend's typing their answers, so the clock can't tell when they're talking
export const NAME_SECONDS = 30; // to say "this is...", or whatever time you had left if that's more
export const LAST = 10; // and for the last ten of those, everybody's staring at you
/** What the phone calls your partner's line, when it says they've finished. */
export const PARTNER = -1;
export const MID_WORD = 5; // once, if you're halfway through saying it
/** To save it, once his face has fallen: "I mean..." */
export const SAVE_SECONDS = 8;
export const CAUGHT = 3; // three clumsy questions and they've worked it out
export const MAX_WORDS = 240; // letters in one go

/** About how long it takes them to say something, in seconds. */
export const saying = (text: string) => Math.min(8, Math.max(1.5, (text.match(/[\p{L}\p{N}]+(['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0) / 2.6 + 0.5));

/**
 * How long the clock waits for that, if the phone never says they've finished. It does, nearly always, and then the clock starts
 * there and then. The extra's for a recording that's slow to arrive.
 */
export const waitFor = (text: string) => saying(text) + 4.5;

/** What one phone is sent. The name isn't in it until it's over, unless you're the one hiding it. */
export type GameView = {
  code: string;
  mode: "solo" | "friend";
  /** you: finding out the name. them: a friend playing the neighbour. watcher: anybody else with the link. */
  role: "you" | "them" | "watcher";
  phase: Phase;
  person: Who;
  /** Only when it's somebody made up. */
  guest?: GuestSeen | null;
  /** When this part runs out, in milliseconds, or null if no clock's running. */
  endsAt: number | null;
  /** The clock's stopped till then, because they're thinking or talking. */
  resumes?: number | null;
  /** When the server last set the clock, which tells a phone how wrong its own is. */
  setAt?: number | null;
  /** What your partner's just said: 0 is the question, and 1 is what they say when it's over. */
  aside?: { line: number; text: string; coming: boolean; clips: (string | null)[] } | null;
  /** How long this chat was given, in seconds. */
  total?: number;
  /** The time ran out while they were halfway through the name, so this is their last few seconds. */
  grace?: boolean;
  /** What they're up to tonight: an id from tonight.ts. Null in a game with a friend. */
  tonight?: string | null;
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
  /** `first`: the name they started with, if they changed it when his face fell. */
  ending: { how: Ending; called: string | null; /** The same, if it's fit for a card. */ shown: string | null; first?: string } | null;
  /** They've said a name, but it isn't final. warm: he's lit up. cold: his face has fallen, and there's one go at saving it. */
  fell?: "warm" | "cold" | null;
  /** What you've worked out so far, for the notepad: "Starts with M", "6 letters". Only sent to you and to watchers. */
  clues?: string[];
  /** They've noticed you only ever ask about their things. A proper chat puts it right. */
  wondering?: boolean;
  /** They could have raised an eyebrow at your last one, and let it go. */
  spared?: boolean;
  /** What you said each time their eyebrow went up. Only once it's over, for playing back. */
  tells?: string[];
  /** A true story from today's news. Chatting about it brings an eyebrow back down. */
  paper?: { text: string; site: string; /** The real page. */ url?: string; /** A photo of it, if there is one. */ picture?: string } | null;
  /** The friend's here. */
  joined: boolean;
};

/** A Christmas card for your mantelpiece. `called` is what you said, right or wrong. */
export type CardView = { code: string; person: Who; guest?: GuestSeen; name: string; called: string | null; how: Ending; message: string; goes: number; at: number; /** Which of their cards it is: see fronts.ts. */ front?: number; /** How many seconds were left when you said you'd got it, if you got it right. */ spare?: number; /** What you called them to begin with, if you changed your mind when their face fell. */ first?: string; /** How many seconds you stood there before you said a name, if it was long enough to notice. */ pause?: number; /** How much longer than usual they were given: a first game, or a friend's. Best times leave it out, so they can be beaten. */ extra?: number; /** Something they really asked. Only on their own results, never saved with the card or sent with its link. */ asked?: string };
