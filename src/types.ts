import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import type { api } from "../convex/_generated/api";

export type Game = NonNullable<FunctionReturnType<typeof api.rooms.view>>;

/** Some answers are already a quote. */
export const quoted = (claim: string) => (/^[“"]/.test(claim) ? claim : `“${claim}”`);

export function sayError(error: unknown): string {
  if (error instanceof ConvexError && typeof error.data === "string") return error.data;
  return "That didn’t work. Try again.";
}

/** "...a berry.21" has a footnote number stuck to it. It's on the page, but it isn't part of what they said. */
export const unmarked = (quote: string) => quote.replace(/^[•·▪*]\s+/, "").replace(/([\p{Ll})”"][.!?])\d{1,3}$/u, "$1").replace(/(\p{Ll}{2}[.!?])(?=\p{Lu}\p{Ll})/gu, "$1 "); // some pages lose the gap between sentences

export function site(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "the page"; }
}
