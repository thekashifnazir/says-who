import type { PersonId } from "../shared/game";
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
export const toSpare = (spare: number) => `${spare} second${spare === 1 ? "" : "s"} to spare`;
