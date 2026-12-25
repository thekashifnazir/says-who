import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { presence } from "./lib/here.ts";
import { asHost, asPlayer, checkKey, roomByCode, trimTo } from "./lib/host.ts";
import { limits } from "./limits";
import { MAX_PLAYERS } from "./rooms";
import { advance } from "./will";
import { heckle as heckleKind } from "./schema";

const FACES = ["🦊", "🐙", "🦖", "🐝", "🦉", "🐸", "🦩", "🐢", "🦔", "🐳", "🦜", "🐌", "🦁", "🐧", "🦄", "🐻", "🦀", "🐨", "🐯", "🦋"];

/** Joining gives you a name and a face on the big screen. Coming back keeps both. */
export const join = mutation({
  args: { code: v.string(), key: v.string(), name: v.string() },
  returns: v.id("players"),
  handler: async (ctx, { code, key, name }) => {
    checkKey(key);
    const room = await roomByCode(ctx, code);
    if (!room) throw new ConvexError("That room has closed.");
    const called = trimTo(name, 14);
    if (!called) throw new ConvexError("Pop a name in first.");
    const me = await asPlayer(ctx, room._id, key);
    const everyone = await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", room._id)).take(MAX_PLAYERS);
    const others = everyone.filter((p) => p._id !== me?._id);
    const taken = (n: string) => others.some((p) => p.name.toLowerCase() === n.toLowerCase());
    let unique = called;
    for (let n = 2; taken(unique); n++) unique = `${trimTo(called, 11)} ${n}`; // two Sams is one too many
    if (me) {
      await ctx.db.patch("players", me._id, { name: unique });
      return me._id;
    }
    if (room.players >= MAX_PLAYERS) throw new ConvexError("This room is full.");
    await ctx.db.patch("rooms", room._id, { players: room.players + 1 });
    const face = FACES.find((f) => !others.some((p) => p.face === f)) ?? FACES[room.players % FACES.length];
    return await ctx.db.insert("players", { roomId: room._id, key, name: unique, face, score: 0 });
  },
});

/** The host can take somebody out, along with their pick. */
export const remove = mutation({
  args: { code: v.string(), ownerKey: v.string(), playerId: v.id("players") },
  returns: v.null(),
  handler: async (ctx, { code, ownerKey, playerId }) => {
    const { room, round } = await asHost(ctx, code, ownerKey);
    const player = await ctx.db.get("players", playerId);
    if (player?.roomId !== room._id) return null;
    const vote = await ctx.db
      .query("votes")
      .withIndex("by_round_and_player", (q) => q.eq("roundId", round._id).eq("playerId", playerId))
      .unique();
    if (vote && round.will?.turn !== "done") { // a result that's up stays as it was
      await ctx.db.delete("votes", vote._id);
      if (!vote.late) await ctx.db.patch("rounds", round._id, { votes: { ...round.votes, [vote.side]: round.votes[vote.side] - 1 } });
    }
    const noise = await ctx.db.query("heckles").withIndex("by_player", (q) => q.eq("playerId", playerId)).unique();
    if (noise) await ctx.db.delete("heckles", noise._id);
    await ctx.db.delete("players", playerId);
    const { will } = round;
    if (will && will.turn !== "done" && (will.speakers.a === playerId || will.speakers.b === playerId)) {
      const speakers = { a: will.speakers.a === playerId ? null : will.speakers.a, b: will.speakers.b === playerId ? null : will.speakers.b };
      await ctx.db.patch("rounds", round._id, { will: { ...will, speakers } });
      // They were mid-pitch, so there's nobody left to listen to.
      if (will.turn !== "vote" && will.speakers[will.turn] === playerId) await advance(ctx, (await ctx.db.get("rounds", round._id))!);
    }
    await ctx.db.patch("rooms", room._id, { players: room.players - 1 });
    return null;
  },
});

/** Something for idle thumbs. It bounces your face on the big screen. */
export const heckle = mutation({
  args: { code: v.string(), key: v.string(), kind: heckleKind },
  returns: v.null(),
  handler: async (ctx, { code, key, kind }) => {
    const room = await roomByCode(ctx, code);
    const me = room ? await asPlayer(ctx, room._id, key) : null;
    if (!me) return null;
    const { ok } = await limits.limit(ctx, "heckle", { key: me._id });
    if (!ok) return null;
    const last = await ctx.db.query("heckles").withIndex("by_player", (q) => q.eq("playerId", me._id)).unique();
    if (last) await ctx.db.patch("heckles", last._id, { kind, count: last.count + 1 });
    else await ctx.db.insert("heckles", { roomId: me.roomId, playerId: me._id, kind, count: 1 });
    return null;
  },
});

/** Only the big screen asks for these. */
export const heckles = query({
  args: { code: v.string() },
  returns: v.array(v.object({ playerId: v.id("players"), kind: heckleKind, count: v.number() })),
  handler: async (ctx, { code }) => {
    const room = await roomByCode(ctx, code);
    if (!room) return [];
    const all = await ctx.db.query("heckles").withIndex("by_room", (q) => q.eq("roomId", room._id)).take(MAX_PLAYERS);
    return all.map(({ playerId, kind, count }) => ({ playerId, kind, count }));
  },
});

// The three functions the presence component's React hook expects.
export const heartbeat = mutation({
  args: { roomId: v.string(), userId: v.string(), sessionId: v.string(), interval: v.number() },
  handler: async (ctx, { roomId, userId, sessionId, interval }) => {
    const room = await roomByCode(ctx, roomId);
    if (!room) throw new ConvexError("That room has closed.");
    // "Who I am, and the key that proves it". Only the first half is passed on for others to see.
    const [who = "", secret = ""] = userId.split("|");
    const playerId = ctx.db.normalizeId("players", who);
    const known = who === "host" ? room.ownerKey === secret : (await asPlayer(ctx, room._id, secret))?._id === playerId && playerId !== null;
    if (!known) throw new ConvexError("You're not in this room.");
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
