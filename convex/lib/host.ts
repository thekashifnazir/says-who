import { ConvexError } from "convex/values";
import type { GameView } from "../../shared/game.ts";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

export function trimTo(text: string, max: number): string {
  return text.replace(/\s+/g, " ").trim().slice(0, max).toWellFormed(); // never half an emoji
}

/** There are no accounts. A long random key in the browser is the proof of who you are. */
export function checkKey(key: string) {
  if (key.length < 16 || key.length > 80) throw new ConvexError("Something's off with this browser. Refresh and try again.");
}

export async function doorByCode(ctx: QueryCtx, code: string) {
  return await ctx.db.query("doors").withIndex("by_code", (q) => q.eq("code", code.toUpperCase())).unique();
}

export function roleOf(door: Doc<"doors">, key: string): GameView["role"] {
  return key === door.you ? "you" : key === door.them ? "them" : "watcher";
}
