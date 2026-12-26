import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { presence } from "./lib/here.ts";
import { doorByCode, roleOf } from "./lib/host.ts";

// The three functions the presence component's React hook expects.
export const heartbeat = mutation({
  args: { roomId: v.string(), userId: v.string(), sessionId: v.string(), interval: v.number() },
  returns: v.object({ roomToken: v.string(), sessionToken: v.string() }),
  handler: async (ctx, { roomId, userId, sessionId, interval }) => {
    const door = await doorByCode(ctx, roomId);
    if (!door) throw new ConvexError("That link has run out.");
    // "you" or "them", then the key that proves it. Only the first half is passed on for the other phone to see.
    const [who = "", key = ""] = userId.split("|"), role = roleOf(door, key);
    if (role === "watcher" || role !== who) throw new ConvexError("You're not in this game.");
    return await presence.heartbeat(ctx, door.code, role, sessionId, Math.max(2000, Math.min(interval, 60_000)));
  },
});

export const list = query({
  args: { roomToken: v.string() },
  returns: v.array(v.object({ userId: v.string(), online: v.boolean(), lastDisconnected: v.number(), data: v.optional(v.any()) })),
  handler: async (ctx, { roomToken }) => await presence.list(ctx, roomToken),
});

export const disconnect = mutation({
  args: { sessionToken: v.string() },
  returns: v.null(),
  handler: async (ctx, { sessionToken }) => { await presence.disconnect(ctx, sessionToken); return null; },
});
