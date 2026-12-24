/**
 * What an answer is worth. A guess is free, so guessing is honest. Being surer
 * pays more and costs more, enough that swearing on a coin toss is a bad bet:
 * it only pays off if you're right more than two times in three.
 */
export const STAKES = {
  1: { label: "Just a guess", win: 100, lose: 0 },
  2: { label: "Pretty sure", win: 200, lose: 100 },
  3: { label: "Swear on it", win: 300, lose: 300 },
} as const;
export type Stake = keyof typeof STAKES;

/** Solo only: up to 100 more for being right, draining away until the internet has found the proof. */
export const speedBonus = (ms: number, internetMs: number) => Math.max(0, Math.round((1 - ms / internetMs) * 100));

/** First to this in a group game wins the night. */
export const TARGET = 1000;
