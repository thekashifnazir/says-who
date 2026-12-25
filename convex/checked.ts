import { EXAMPLES } from "../shared/chat.ts";
import { TOPICS } from "../shared/topics.ts";
import type { Doc } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";

/** Ready-made questions only. Anybody's own argument is looked up fresh, and never kept. */
const OURS = new Set<string>([...TOPICS.map((t) => t.question), ...EXAMPLES.map((e) => e.row.question)]);
const WEEK = 7 * 24 * 60 * 60 * 1000;
const swap = { a: "b", b: "a", neither: "neither", both_wrong: "both_wrong", cant_settle: "cant_settle" } as const;

/** A check from the last week, the right way round for whoever's asking. */
export async function earlier(ctx: MutationCtx, question: string, a: string, b: string) {
  if (!OURS.has(question)) return null;
  const last = await ctx.db.query("checked").withIndex("by_question", (q) => q.eq("question", question)).order("desc").first();
  if (!last || Date.now() - last.at > WEEK) return null;
  const same = last.a === a && last.b === b;
  if (!same && !(last.a === b && last.b === a)) return null;
  const verdict = same ? last.verdict : { ...last.verdict, outcome: swap[last.verdict.outcome], proofs: last.verdict.proofs.map((p) => ({ ...p, supports: swap[p.supports] })) };
  return { verdict, clues: last.clues, picture: last.picture, at: last.at };
}

/** Keep it for next time, picture and all. A newer check takes over from an older one. */
export async function remember(ctx: MutationCtx, round: Doc<"rounds">) {
  const { question, a, b, verdict, clues, picture } = round;
  if (!OURS.has(question) || round.checkedAt || !verdict || verdict.outcome === "cant_settle") return;
  for (const old of await ctx.db.query("checked").withIndex("by_question", (q) => q.eq("question", question)).take(5)) await ctx.db.delete("checked", old._id); // its picture may still be on somebody's screen
  await ctx.db.insert("checked", { question, a, b, verdict, ...(clues ? { clues } : {}), ...(picture ? { picture } : {}), at: Date.now() });
  await ctx.db.patch("rounds", round._id, { checkedAt: Date.now() }); // so tidying up leaves the picture alone
}
