import { CARDS } from "./cards.ts";

/**
 * Ready-made arguments that a published survey shows people get wrong. Each has
 * a line that proves it, checked word for word against the page.
 */
export type Card = {
  id: string;
  question: string;
  a: string;
  b: string;
  right: "a" | "b";
  proof: { url: string; site: string; quote: string };
  survey: { wrong: number; who: string; year: string; country: string; sample: string; url: string };
  /** How long our search really took to find and read the pages, on 24 December 2026. Null if we haven't timed it. */
  internetMs: number | null;
};

export const BANK: Card[] = CARDS;
const byId = new Map(BANK.map((c) => [c.id, c]));
export const cardById = (id: string) => byId.get(id);
const timed = BANK.flatMap((c) => c.internetMs ?? []).sort((x, y) => x - y);
/** Our middle time stands in for the ones we haven't timed, and the small print says so. */
const TYPICAL = timed[Math.floor(timed.length / 2)];
export const internetMs = (card: Card) => card.internetMs ?? TYPICAL;
