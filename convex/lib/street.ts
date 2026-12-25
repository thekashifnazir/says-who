import type { Ending, PersonId } from "../../shared/game.ts";
import { ORDER, PEOPLE } from "../../shared/people.ts";
import { dayOf, FIRST_NAMES } from "../../shared/smalltalk.ts";
import type { MutationCtx, QueryCtx } from "../_generated/server";

/**
 * "Today he's been called Kevin 14 times." Everybody watching sees it move.
 *
 * With one row for each person each day, games finishing together would all want
 * the same row, and Convex would make each one start again until it got a turn.
 * So the day is split into PARTS rows. A finished game adds to one picked at
 * random, and reading adds them all up. That's how Convex's sharded counter
 * component works too. It's done by hand because there's a small count for every
 * name, all read together: here that's one row written and eight read, not eight
 * for every name. It's in the same mutation that ends the game, so no game is
 * counted twice or missed.
 */
const PARTS = 8;
const SHOWN = 8;

/** Everybody can see it, so only ordinary first names get in. Never what somebody actually typed. */
const ORDINARY = new Set([...FIRST_NAMES, ...ORDER.flatMap((id) => PEOPLE[id].names.map((n) => n.toLowerCase()))]);
export function ordinary(called: string | null): string | null {
  const name = (called ?? "").trim().toLowerCase();
  return ORDINARY.has(name) ? name[0]!.toUpperCase() + name.slice(1) : null;
}

/** Call it once, as a solo game ends. */
export async function count(ctx: MutationCtx, person: PersonId, how: Ending, called: string | null) {
  const day = dayOf(Date.now()), part = Math.floor(Math.random() * PARTS), right = how === "right" ? 1 : 0;
  const name = how === "wrong" ? ordinary(called) : null;
  const row = await ctx.db.query("street").withIndex("by_person_day_part", (q) => q.eq("person", person).eq("day", day).eq("part", part)).unique();
  if (!row) {
    await ctx.db.insert("street", { day, person, part, played: 1, right, names: name ? { [name]: 1 } : {} });
    return;
  }
  const names = name ? { ...row.names, [name]: (row.names[name] ?? 0) + 1 } : row.names;
  await ctx.db.patch("street", row._id, { played: row.played + 1, right: row.right + right, names });
}

/** The last day anybody played them, which is today once somebody has. A live query can't look at the clock. */
export async function called(ctx: QueryCtx, person: PersonId) {
  const last = await ctx.db.query("street").withIndex("by_person_day_part", (q) => q.eq("person", person)).order("desc").first();
  if (!last) return { day: "", played: 0, right: 0, names: [] };
  const rows = await ctx.db.query("street").withIndex("by_person_day_part", (q) => q.eq("person", person).eq("day", last.day)).take(PARTS);
  const all = new Map<string, number>();
  for (const row of rows) for (const [name, n] of Object.entries(row.names)) all.set(name, (all.get(name) ?? 0) + n);
  return {
    day: last.day,
    played: rows.reduce((sum, r) => sum + r.played, 0),
    right: rows.reduce((sum, r) => sum + r.right, 0),
    names: [...all].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : 1)).slice(0, SHOWN),
  };
}
