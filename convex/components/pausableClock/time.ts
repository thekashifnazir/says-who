/** All a browser needs to count down by itself. Nothing in it changes until somebody changes the clock. Times are in milliseconds. */
export type Clock = { left: number; from: number | null; endsAt: number | null; setAt: number };

/** What's left at a moment, and whether it's going down. The server and the browser both use this, so they can't disagree. */
export function reading({ left, from }: Pick<Clock, "left" | "from">, now: number): { left: number; running: boolean } {
  const gone = from === null ? 0 : Math.max(0, now - from);
  return { left: Math.max(0, left - gone), running: from !== null && now >= from && gone < left };
}
