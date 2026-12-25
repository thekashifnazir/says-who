import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

export function trimTo(text: string, max: number): string {
  return text.replace(/\s+/g, " ").trim().slice(0, max).toWellFormed(); // never half an emoji
}

/** There are no accounts. A long random key in the browser is the proof of who you are. */
export function checkKey(key: string) {
  if (key.length < 16 || key.length > 80) throw new ConvexError("Something's off with this browser. Refresh and try again.");
}

export async function roomByCode(ctx: QueryCtx, code: string) {
  return await ctx.db.query("rooms").withIndex("by_code", (q) => q.eq("code", code.toUpperCase())).unique();
}

export async function currentRound(ctx: QueryCtx, code: string) {
  const room = await roomByCode(ctx, code);
  const round = room?.roundId ? await ctx.db.get("rounds", room.roundId) : null;
  return room && round ? { room, round } : null;
}

export async function asPlayer(ctx: QueryCtx, roomId: Id<"rooms">, key: string): Promise<Doc<"players"> | null> {
  return await ctx.db.query("players").withIndex("by_room_and_key", (q) => q.eq("roomId", roomId).eq("key", key)).unique();
}

export async function newRound(ctx: MutationCtx, roomId: Id<"rooms">, number: number, says: Pick<Doc<"rounds">, "question" | "a" | "b" | "aName" | "bName">) {
  const roundId = await ctx.db.insert("rounds", { roomId, number, phase: "vote", ...says, votes: { a: 0, b: 0 } });
  await ctx.db.patch("rooms", roomId, { roundId });
  return roundId;
}
