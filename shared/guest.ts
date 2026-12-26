/**
 * "Who have you forgotten?" You say who it is and one thing about them, and there's a knock: somebody made up for you.
 * This is the shape everybody builds to. Claude fills it in, and code checks every bit before anybody's let near the door.
 */
export type GuestVoice = string; // an id from VOICES in convex/lib/speech.ts, chosen by code from a short list. Never made up by the AI

/** What the 3D figure's built from. Only things we can draw: the AI picks from these lists, and code checks. */
export const HEADS = ["round", "tall", "square", "pear"] as const;
export const HAIRS = ["none", "short", "curly", "bun", "long", "quiff", "fringe", "wisps", "rollers"] as const;
export const HATS = ["none", "crown", "bobble", "cap", "beret", "chef", "hardhat", "trilby", "headband", "goggles"] as const;
export const FACES = ["none", "moustache", "beard", "stubble", "glasses", "bigglasses", "monocle"] as const;
export const TOPS = ["cardigan", "apron", "whitecoat", "uniform", "jumper", "suit", "overalls", "hivis", "waistcoat"] as const;
export const HOLDS = ["parcel", "mug", "clipboard", "toolbox", "tray", "instrument", "ball", "book", "plant", "bag", "umbrella", "basket"] as const;
export const PETS = ["none", "dog", "cat", "ferret", "bird", "rabbit", "fish"] as const;
export type GuestLook = {
  head: (typeof HEADS)[number]; hair: (typeof HAIRS)[number]; hat: (typeof HATS)[number]; face: (typeof FACES)[number];
  top: (typeof TOPS)[number]; holds: (typeof HOLDS)[number]; pet: (typeof PETS)[number];
  skin: 0 | 1 | 2 | 3 | 4 | 5; hairColour: 0 | 1 | 2 | 3 | 4 | 5; topColour: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  /** What they're into, in a word: "ferrets", "opera", "drones". It's printed after "I ♥" on what they're holding and on a badge, so anybody's hobby shows, whatever it is. */
  love?: string;
};

/**
 * Some hats with some hair and a beard could be taken for a faith or a people, and nobody's look here is a joke about either. Those
 * get a bobble hat instead. It's the same whatever their skin, and it only ever changes the hat. Call it on every look that's made.
 */
export function kind(look: GuestLook): GuestLook {
  const { hair, hat, face } = look, bearded = face === "beard" || face === "stubble", loose = hair === "long" || hair === "wisps";
  const mistaken = (hat === "trilby" && (bearded || loose || hair === "curly")) // locks at the sides under a brim, beard or not
    || (hat === "headband" && (bearded || hair === "long")) || (hat === "beret" && (bearded || face === "moustache"))
    || (bearded && (loose || hair === "bun") && hat !== "bobble" && hat !== "chef" && !(hat === "crown" && hair !== "long")); // and that's no hat as well
  return mistaken ? { ...look, hat: "bobble" } : look;
}

export type Guest = {
  /** "Your dentist". Ours, tidied from what they said: a role, never anybody's real name. */
  title: string;
  /** "Really into ferrets." */
  line: string;
  they: "he" | "she" | "they";
  look: GuestLook;
  voice: GuestVoice;
  /** From our own list of names, picked by code. Kept on the server like everybody else's, and never sent to the AI. */
  name: string;
  /** Told to the AI: how they talk. */
  manner: string;
  /** Odd, kind, specific details, one at a time. */
  bits: string[];
  hellos: string[]; openers: string[];
  /** Where their name would be written or shouted, in their world: "the name badge on your white coat". The tricks that work on them. */
  places: { place: string; trick: "label" | "call" | "sign"; hint: string }[];
  cards: { right: string[]; wrong: string[]; caught: string[]; silent: string[] };
  /** A small, silly disaster, already under way on your doorstep. It gets worse in two more goes, and the card has the last of it. */
  mess?: { /** What's going on when they knock, told to the AI. */ tell: string; hello: string; worse: string; worst: string; /** The last line of every card. */ after: string };
  /** A true, cheerful thing about what they love, that Firecrawl found, with where it's from. */
  fact?: { text: string; site: string; url: string };
};

/** What the screen can show while they're being made. Each is set only when it's really happened. */
export const STEPS = ["heard", "looked", "written", "dressed", "voiced", "knocking"] as const;
export type GuestStep = (typeof STEPS)[number];
