/** Your partner's lines. They come up the path for two minutes, and this is what for. */
import type { Ending, Mood } from "./game.ts";

/** They always ask it. It's the name of the game. */
export const ASKS = ["Oh, hello! Have you two met?", "Ooh, company! Have you two met?", "Brr! Oh, hello! Have you two met?", "There you both are! Have you two met?", "Oh, lovely! Have you two met?"] as const;
/** And what they say once it's all gone wrong. The door's shut on them by the time you're rumbled, so that one's from outside. */
const AFTER = {
  caught: ["Um... I'm still out here.", "Was it something I said?", "Shall I... try the back door?"],
  silent: ["Shall I... come back in?", "I'll just... stand here, then.", "So! Mild for December."],
} as const;
export const LOVELY = "Lovely to meet you!";
/** Whatever you called him, right or wrong, they believe you. */
export const lovely = (name: string | null) => (name ? `Lovely to meet you, ${name}!` : LOVELY);

/** The same one for everybody watching. */
const from = (list: readonly string[], code: string) => list[[...code].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % list.length]!;
export const asking = (code: string) => from(ASKS, code);
export const afterwards = (how: Ending, code: string, name: string | null) => (how === "right" || how === "wrong" ? lovely(name) : from(AFTER[how], code));
export const feels = (how: Ending): Mood => (how === "right" ? "delighted" : how === "wrong" ? "warm" : "puzzled");

/** Everything they say that never changes, for recording. */
export const FIXED: { id: string; text: string; mood: Mood }[] = [
  ...ASKS.map((text, i) => ({ id: `ask-${i + 1}`, text, mood: "warm" as const })), { id: "lovely", text: LOVELY, mood: "delighted" },
  ...(["caught", "silent"] as const).flatMap((how) => AFTER[how].map((text, i) => ({ id: `${how}-${i + 1}`, text, mood: "puzzled" as const }))),
  { id: "learn-lovely", text: lovely("Keith"), mood: "delighted" },
];

/** Under this it's only thinking, and not worth a mention. Over the other one, nobody's counting. */
export const PAUSE_FROM = 3, PAUSE_TO = 60;
/** How long you stood there, for the card. It's a joke about the silence, never about how anybody talks. */
export function pauseNote(seconds: number | undefined): string {
  if (!seconds || seconds < PAUSE_FROM) return "";
  const n = Math.floor(seconds);
  return n > PAUSE_TO ? "After a very long pause." : `After ${n === 8 || n === 11 || n === 18 || (n >= 80 && n < 90) ? "an" : "a"} ${n} second pause.`;
}
