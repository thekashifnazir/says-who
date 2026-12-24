import { v } from "convex/values";
import { cardById, type Card } from "../../shared/bank.ts";
import { RIVALS, type Rival } from "../../shared/rivals.ts";
import { points } from "../../shared/scoring.ts";

export const aiPoints = (ai: Rival, c: Card) => points(ai.picks[c.id].pick, ai.picks[c.id].sure, c.right);

/** What every AI would have scored on these questions, best first. */
export const standing = v.object({ name: v.string(), score: v.number() });
export const lineup = (cards: string[]) => RIVALS
  .map((ai) => ({ name: ai.name, score: cards.reduce((n, id) => n + aiPoints(ai, cardById(id)!), 0) }))
  .sort((x, y) => y.score - x.score);
