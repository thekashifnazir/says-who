import { SECONDS, type PersonId } from "../shared/game";
import { read, save } from "./keys";

/** Your quickest go with each of them, kept in this browser. More seconds to spare is quicker. */
type Best = { spare: number; /** The game it was, so looking at it again doesn't count as beating it. */ code: string; /** The one it beat. */ was?: number };

/** What to say about this go, and what to remember. */
export function judge(had: Best | null, code: string, spare: number): { best: Best; says: string } {
  if (had?.code === code) return { best: had, says: had.was === undefined ? "" : "Your quickest yet!" };
  if (!had) return { best: { spare, code }, says: "" };
  if (spare > had.spare) return { best: { spare, code, was: had.spare }, says: "Your quickest yet!" };
  return { best: had, says: spare === had.spare ? "That’s your best again." : `Your best is ${had.spare}.` };
}

export function against(person: PersonId, code: string, spare: number): string {
  let had: Best | null = null;
  try { const kept = JSON.parse(read(`best ${person}`) ?? "null") as Best | null; if (typeof kept?.spare === "number") had = kept; } catch { /* somebody's been fiddling. Start again */ }
  const { best, says } = judge(had, code, spare);
  save(`best ${person}`, JSON.stringify(best));
  return says;
}
/** How long it took: what they were given, less what was left. Both ends of a dare are counted like this, here and in guests.ts. */
export const took = (spare = 0, total = SECONDS) => Math.max(1, total - spare);
export const secs = (n: number) => `${n} second${n === 1 ? "" : "s"}`;
/** Against whoever sent them round. */
export const beaten = (mine: number | null, beat: number | null | undefined) => (!beat ? "" : mine === null ? `${secs(beat)} is still the time to beat.` : mine < beat ? `That beats ${beat}!` : mine === beat ? "So did they. Rematch." : `${secs(beat)} was the time to beat.`);
export const toSpare = (spare: number) => `${spare} second${spare === 1 ? "" : "s"} to spare`;
