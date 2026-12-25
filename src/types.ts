import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import type { api } from "../convex/_generated/api";

export type Room = NonNullable<FunctionReturnType<typeof api.rooms.view>>;
export type Player = Room["players"][number];
export type Mine = FunctionReturnType<typeof api.votes.mine> | undefined;

/** Short answers get shouted. Long ones get read. */
export function loud(...claims: string[]) {
  const longest = Math.max(...claims.map((c) => c.length)); // both sides get the same size, or it isn’t fair
  return longest <= 14 ? "huge" : longest <= 40 ? "big" : "long";
}

/** Some answers are already a quote. */
export const quoted = (claim: string) => (/^[“"]/.test(claim) ? claim : `“${claim}”`);

export function sayError(error: unknown): string {
  if (error instanceof ConvexError && typeof error.data === "string") return error.data;
  return "That didn’t work. Try again.";
}

/** "Mo says", but "You say". */
export const says = (name: string) => (name === "You" ? "You say" : name === "Them" ? "They say" : `${name} says`);
export const isRight = (name: string) => (name === "You" ? "You’re right." : name === "Them" ? "They’re right. Sorry." : `${name}, you’re right.`);

/** "...a berry.21" has a footnote number stuck to it. It's on the page, but it isn't part of what they said. */
export const unmarked = (quote: string) => quote.replace(/^[•·▪*]\s+/, "").replace(/([\p{Ll})”"][.!?])\d{1,3}$/u, "$1");
