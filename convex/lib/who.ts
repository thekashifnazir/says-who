/** Stand-ins for the two that come from shared/brain.ts (branch guest-brain). Swap them for the real ones and nothing else changes. */
import type { AskModel } from "../../shared/ai.ts";
import { answer as brain, type Answer, type Asked } from "../../shared/brain.ts";
import type { Guest } from "../../shared/guest.ts";
import { PEOPLE } from "../../shared/people.ts";

/** The neighbour's brain in somebody else's coat. */
export const answerAs = (asked: Omit<Asked, "person"> & { person: "guest"; guest: Guest }, ask: AskModel): Promise<Answer> => brain({ ...asked, person: PEOPLE.boss.names.includes(asked.name) ? "boss" : "neighbour" }, ask);
export const openerFor = (guest: Guest, seed: string): string => guest.openers[seed.charCodeAt(0) % guest.openers.length]!;
