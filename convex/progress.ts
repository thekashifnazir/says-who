import { cancel, cleanup, vWorkflowId } from "@convex-dev/workflow";
import { vResultValidator } from "@convex-dev/workpool";
import { v, type Infer } from "convex/values";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, internalQuery, type MutationCtx } from "./_generated/server";
import { DEMO } from "../shared/demo.ts";
import { domainOf } from "../shared/proof.ts";
import { remember } from "./checked";
import { MAX_PLAYERS } from "./rooms";
import { live, took, verdict } from "./schema";

/** What the search writes down as it goes. Every screen in the room is watching this. */

const page = v.object({ url: v.string(), title: v.string(), text: v.string() });

/** Only a round that's still being searched can change. Late news is ignored. */
async function searching(ctx: MutationCtx, roundId: Id<"rounds">) {
  const round = await ctx.db.get("rounds", roundId);
  return round?.search && round.search.step !== "done" && round.search.step !== "failed" ? { round, search: round.search } : null;
}

/** The time since the search began, filed under the step that just ended. */
const timed = (round: Doc<"rounds">, step: keyof Infer<typeof took>) => (round.searchedAt ? { took: { ...round.took, [step]: Date.now() - round.searchedAt } } : {});

async function dropPages(ctx: MutationCtx, roundId: Id<"rounds">) {
  for (const old of await ctx.db.query("pages").withIndex("by_round", (q) => q.eq("roundId", roundId)).take(10)) {
    await ctx.db.delete("pages", old._id);
  }
}

export const keepPages = internalMutation({
  args: { roundId: v.id("rounds"), pages: v.array(page), again: v.optional(v.boolean()), taste: v.optional(v.boolean()) },
  returns: v.null(),
  handler: async (ctx, { roundId, pages, again, taste }) => {
    const now = await searching(ctx, roundId);
    if (!now) return null;
    await dropPages(ctx, roundId); // a repeated step starts clean
    for (const p of pages.slice(0, 5)) await ctx.db.insert("pages", { roundId, ...p });
    const sites = [...new Set(pages.map((p) => domainOf(p.url)))].slice(0, 5);
    await ctx.db.patch("rounds", roundId, { search: { ...now.search, step: "reading", sites, ...(again ? { again, lines: 0 } : {}), ...(taste ? { taste, lines: 0 } : {}) }, ...timed(now.round, "read") });
    return null;
  },
});

export const pagesFor = internalQuery({
  args: { roundId: v.id("rounds") },
  returns: v.array(page),
  handler: async (ctx, { roundId }) => {
    const pages = await ctx.db.query("pages").withIndex("by_round", (q) => q.eq("roundId", roundId)).take(5);
    return pages.map(({ url, title, text }) => ({ url, title, text }));
  },
});

export const show = internalMutation({
  args: {
    roundId: v.id("rounds"),
    step: v.union(v.literal("reading"), v.literal("checking"), v.literal("done")),
    lines: v.number(),
    thrownOut: v.number(),
    verdict: v.optional(verdict),
  },
  returns: v.null(),
  handler: async (ctx, { roundId, step, lines, thrownOut, verdict: ruling }) => {
    const now = await searching(ctx, roundId);
    if (!now) return null;
    await ctx.db.patch("rounds", roundId, {
      search: { ...now.search, step, lines, thrownOut },
      ...(ruling ? { verdict: ruling } : {}),
      ...(step === "reading" ? {} : timed(now.round, step === "done" ? "check" : "pick")),
    });
    return null;
  },
});

export const soFar = internalQuery({
  args: { roundId: v.id("rounds") },
  returns: v.union(verdict.fields.outcome, v.null()),
  handler: async (ctx, { roundId }) => (await ctx.db.get("rounds", roundId))?.verdict?.outcome ?? null,
});

/** The second go added nothing, so the first ruling is the ruling. Gives back its lines, to be photographed. */
export const asBefore = internalMutation({
  args: { roundId: v.id("rounds") },
  returns: v.array(v.object({ url: v.string(), quote: v.string() })),
  handler: async (ctx, { roundId }) => {
    const now = await searching(ctx, roundId);
    if (now) await ctx.db.patch("rounds", roundId, { search: { ...now.search, step: "done", lines: now.round.verdict?.proofs.length ?? 0 }, ...timed(now.round, "check") });
    const said = now?.round.verdict;
    return said && said.outcome !== "cant_settle" ? said.proofs.map(({ url, quote }) => ({ url, quote })) : [];
  },
});

export const keepPicture = internalMutation({
  args: { roundId: v.id("rounds"), url: v.string(), picture: v.id("_storage") },
  returns: v.null(),
  handler: async (ctx, { roundId, url, picture }) => {
    const round = await ctx.db.get("rounds", roundId);
    // The host may have moved on to the pitches, or already revealed the line. The picture can still join in.
    const proofs = round?.verdict?.proofs ?? [];
    const shown = proofs.find((p) => p.url === url);
    // The line on screen and the page in the picture have to match, so the pictured one goes first.
    // Once the line's up, blacked out, it can't change under them.
    const playing = round && (await ctx.db.get("rooms", round.roomId))?.dare?.playing;
    const fits = shown && (!playing || proofs[0] === shown) && (round?.phase === "vote" || round?.phase === "will" || (round?.phase === "proof" && proofs[0] === shown));
    if (round?.verdict && fits && !round.picture) {
      await ctx.db.patch("rounds", roundId, { picture, live: "found", ...timed(round, "photo"), verdict: { ...round.verdict, proofs: [shown, ...proofs.filter((p) => p !== shown)] } });
    } else await ctx.storage.delete(picture);
    return null;
  },
});

/** Whether the live page would show us the line. Said out loud either way. */
export const looked = internalMutation({
  args: { roundId: v.id("rounds"), live },
  returns: v.null(),
  handler: async (ctx, { roundId, live }) => {
    const round = await ctx.db.get("rounds", roundId);
    if (!round?.verdict || round.live === "found" || (live === "looking" && round.live)) return null;
    await ctx.db.patch("rounds", roundId, { live });
    // Nobody should stare at "opening the page" for a minute. If the photo does turn up later, it still joins in.
    if (live === "looking") await ctx.scheduler.runAfter(13_000, internal.progress.looked, { roundId, live: "hidden" });
    return null;
  },
});

async function fail(ctx: MutationCtx, roundId: Id<"rounds">, status?: number) {
  const now = await searching(ctx, roundId);
  if (now) {
    await ctx.db.patch("rounds", roundId, { search: { ...now.search, step: "failed" } });
    await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "search-failed", ...(status ? { status } : {}) });
  }
  await dropPages(ctx, roundId);
}

/** The workflow always ends here, whether it worked or not. Its notes and the page text are deleted. */
export const finished = internalMutation({
  args: { workflowId: vWorkflowId, result: vResultValidator, context: v.object({ roundId: v.id("rounds") }) },
  returns: v.null(),
  handler: async (ctx, { workflowId, result, context }) => {
    if (result.kind === "failed") console.error("Proof search failed:", result.error.slice(0, 300));
    const status = result.kind === "failed" ? /answered (\d{3})/.exec(result.error)?.[1] : undefined;
    await fail(ctx, context.roundId, status ? Number(status) : undefined); // does nothing to a round that's already done
    const round = await ctx.db.get("rounds", context.roundId);
    if (round && result.kind === "success") await remember(ctx, round);
    if (round?.searchedAt && round.took) await ctx.scheduler.runAfter(0, internal.alerts.timing, { began: round.searchedAt, took: round.took, settled: round.verdict ? round.verdict.outcome !== "cant_settle" : false, ok: result.kind === "success" && round.search?.step === "done", ...(round.live ? { live: round.live } : {}) });
    await ctx.scheduler.runAfter(1000, internal.progress.forget, { workflowId });
    return null;
  },
});

export const forget = internalMutation({
  args: { workflowId: vWorkflowId },
  returns: v.null(),
  handler: async (ctx, { workflowId }) => {
    await cleanup(ctx, components.workflow, workflowId);
    return null;
  },
});

/** Too slow. Stop the search too, so it doesn't carry on spending. */
export const giveUp = internalMutation({
  args: { roundId: v.id("rounds"), workflowId: vWorkflowId },
  returns: v.null(),
  handler: async (ctx, { roundId, workflowId }) => {
    if (await searching(ctx, roundId)) await cancel(ctx, components.workflow, workflowId);
    await fail(ctx, roundId);
    return null;
  },
});

/** The demo's pretend players pick a side while the search plays, so the room isn't empty. */
async function pretendVote(ctx: MutationCtx, roundId: Id<"rounds">, n: number) {
  const round = await ctx.db.get("rounds", roundId);
  const script = DEMO.crowd[n];
  if (!round || !script) return;
  const players = await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", round.roomId)).take(MAX_PLAYERS);
  const player = players.find((p) => p.scripted && p.name === script.name);
  if (!player || player.votedRound === roundId) return;
  await ctx.db.insert("votes", { roundId, playerId: player._id, side: script.side, stake: script.stake });
  await ctx.db.patch("players", player._id, { votedRound: roundId });
  await ctx.db.patch("rounds", roundId, { votes: { ...round.votes, [script.side]: round.votes[script.side] + 1 } });
}

/** The demo replays a real saved check, and the screen says so. */
export const replayDemo = internalMutation({
  args: { roundId: v.id("rounds") },
  returns: v.null(),
  handler: async (ctx, { roundId }) => {
    const now = await searching(ctx, roundId);
    const saved = now?.round.verdict;
    if (!now || !saved) return null;
    const { step } = now.search;
    const sites = [...new Set(saved.proofs.map((p) => domainOf(p.url)))];
    const lines = saved.proofs.length;
    const thrownOut = saved.thrownOut;
    const next =
      step === "searching" ? { step: "reading" as const, sites, lines: 0, thrownOut: 0 }
      : step === "reading" ? { step: "checking" as const, sites, lines, thrownOut }
      : { step: "done" as const, sites, lines, thrownOut };
    await ctx.db.patch("rounds", roundId, { search: next });
    if (step !== "checking") await pretendVote(ctx, roundId, step === "searching" ? 0 : 1);
    if (next.step !== "done") await ctx.scheduler.runAfter(2000, internal.progress.replayDemo, { roundId });
    return null;
  },
});
