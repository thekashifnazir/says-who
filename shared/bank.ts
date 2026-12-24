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
  /** What Claude Haiku answered from memory, with no searching. Asked twice on 24 December 2026, and it agreed with itself. */
  ai: { pick: "a" | "b"; sure: 1 | 2 | 3 };
  /** How long our search really took to find and read the pages, on 24 December 2026. */
  internetMs: number;
};

export const BANK: Card[] = CARDS;
const byId = new Map(BANK.map((c) => [c.id, c]));
export const cardById = (id: string) => byId.get(id);
export const internetMs = (card: Card) => card.internetMs;
