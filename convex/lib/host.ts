import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { DEMO } from "../../shared/demo.ts";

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

export async function asHost(ctx: QueryCtx, code: string, ownerKey: string) {
  const now = await currentRound(ctx, code);
  if (!now || now.room.ownerKey !== ownerKey) throw new ConvexError("Only the host can do that.");
  return now;
}

export async function asPlayer(ctx: QueryCtx, roomId: Id<"rooms">, key: string): Promise<Doc<"players"> | null> {
  return await ctx.db.query("players").withIndex("by_room_and_key", (q) => q.eq("roomId", roomId).eq("key", key)).unique();
}

/** Minds have been changed, but there's a right answer and it hasn't been shown yet. */
export const proofToCome = (round: Doc<"rounds">) => round.phase === "will" && !round.opinion && !round.results;

export async function newRound(ctx: MutationCtx, roomId: Id<"rooms">, number: number, demo: boolean) {
  const roundId = await ctx.db.insert("rounds", {
    roomId, number, demo, phase: "talk", question: "", a: "", b: "",
    aName: demo ? DEMO.aName : "", bName: demo ? DEMO.bName : "", votes: { a: 0, b: 0 },
  });
  await ctx.db.patch("rooms", roomId, { roundId });
}
