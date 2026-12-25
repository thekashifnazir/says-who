import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { presence } from "./lib/here.ts";
import { asPlayer, checkKey, roomByCode, trimTo } from "./lib/host.ts";
import { MAX_PLAYERS } from "./rooms";

/** For onlookers. The two playing are already in. Coming back keeps your place. */
export const join = mutation({
  args: { code: v.string(), key: v.string(), name: v.string() },
  returns: v.id("players"),
  handler: async (ctx, { code, key, name }) => {
    checkKey(key);
    const room = await roomByCode(ctx, code), called = trimTo(name, 14);
    if (!room) throw new ConvexError("That link has run out.");
    if (!called) throw new ConvexError("Pop a name in first.");
    const me = await asPlayer(ctx, room._id, key);
    if (me) return me._id;
    if (room.players >= MAX_PLAYERS) throw new ConvexError("There’s no room left.");
    await ctx.db.patch("rooms", room._id, { players: room.players + 1 });
    return await ctx.db.insert("players", { roomId: room._id, key, name: called });
  },
});

// The three functions the presence component's React hook expects.
export const heartbeat = mutation({
  args: { roomId: v.string(), userId: v.string(), sessionId: v.string(), interval: v.number() },
  handler: async (ctx, { roomId, userId, sessionId, interval }) => {
    const room = await roomByCode(ctx, roomId);
    if (!room) throw new ConvexError("That link has run out.");
    // "Who I am, and the key that proves it". Only the first half is passed on for others to see.
    const [who = "", secret = ""] = userId.split("|"), playerId = ctx.db.normalizeId("players", who);
    if (playerId === null || (await asPlayer(ctx, room._id, secret))?._id !== playerId) throw new ConvexError("You're not in this game.");
    return await presence.heartbeat(ctx, room.code, who, sessionId, Math.max(5000, Math.min(interval, 60_000)));
  },
});

export const list = query({
  args: { roomToken: v.string() },
  handler: async (ctx, { roomToken }) => await presence.list(ctx, roomToken),
});

export const disconnect = mutation({
  args: { sessionToken: v.string() },
  handler: async (ctx, { sessionToken }) => await presence.disconnect(ctx, sessionToken),
});
