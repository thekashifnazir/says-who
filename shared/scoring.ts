/**
 * What an answer is worth. There are only two sides, so even a coin toss is right
 * half the time. A guess is best until you're about 60% sure, and swearing on it
 * only pays off past 70%.
 */
export const STAKES = {
  1: { label: "Just a guess", win: 100, lose: 0 },
  2: { label: "Pretty sure", win: 200, lose: 150 },
  3: { label: "Swear on it", win: 300, lose: 400 },
} as const;
export type Stake = keyof typeof STAKES;

/** Solo only: up to 100 more for being right, draining away until the internet has found the proof. */
export const speedBonus = (ms: number, internetMs: number) => Math.max(0, Math.round((1 - ms / internetMs) * 100));

/** First to this in a group game wins the night. */
export const TARGET = 1000;

/** The quick quiz: how many questions, how long to answer, and how long the proof stays up. */
export const QUIZ = { questions: 10, seconds: 20, reading: 7.5, /* ms to change your mind once everybody's in */ grace: 900 } as const;

/** The outcome is a side, "both_wrong", or anything else, which scores nothing. */
export function points(pick: "a" | "b", sure: 1 | 2 | 3, outcome: string | undefined): number {
  if (outcome === "a" || outcome === "b") return pick === outcome ? STAKES[sure].win : 0 - STAKES[sure].lose;
  return outcome === "both_wrong" ? 0 - STAKES[sure].lose : 0;
}
