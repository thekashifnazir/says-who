import type { Id } from "./_generated/dataModel";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { presence } from "./lib/here.ts";

/**
 * Left behind by the game that was here before, which said it'd be gone in about a week. So it is.
 * Its last timer ran out 90 seconds after the switch, and its hourly job went with its code.
 * Once these tables are empty, this file and the tables in schema.ts can go too.
 */
const WEEK = 7 * 24 * 60 * 60 * 1000;
const TABLES = ["votes", "pages", "players", "rooms", "rounds", "checked", "games", "tallies", "heckles"] as const;

/** Games shared a photo if they asked the same thing. It goes with the last one. */
async function dropPicture(ctx: MutationCtx, picture: unknown) {
  if (typeof picture !== "string") return;
  for (const table of ["rounds", "checked"] as const) if (await ctx.db.query(table).withIndex("by_picture", (q) => q.eq("picture", picture)).first()) return;
  const id = ctx.db.system.normalizeId("_storage", picture);
  if (id && (await ctx.db.system.get("_storage", id))) await ctx.storage.delete(id as Id<"_storage">);
}

/** A few at a time, and never anything younger than a week. The hourly clean-up starts it. */
export const tidy = internalMutation({
  args: { all: v.optional(v.boolean()) }, // everything now, however new. It's been backed up
  returns: v.null(),
  handler: async (ctx, { all }) => {
    const cutoff = all ? Date.now() + 1 : Date.now() - WEEK;
    let more = false;
    for (const table of TABLES) {
      const some = table === "pages" ? 10 : 25; // those can be big
      const rows = await ctx.db.query(table).withIndex("by_creation_time", (q) => q.lt("_creationTime", cutoff)).take(some);
      for (const row of rows) {
        await ctx.db.delete(table, row._id);
        if (table === "rooms" && typeof row.code === "string") await presence.removeRoom(ctx, row.code);
        if (table === "rounds" || table === "checked") await dropPicture(ctx, row.picture);
      }
      more ||= rows.length === some;
    }
    if (more) await ctx.scheduler.runAfter(0, internal.legacy.tidy, { all });
    return null;
  },
});
