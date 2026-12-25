import { start, WorkflowManager } from "@convex-dev/workflow";
import { v, type Infer } from "convex/values";
import { components, internal } from "./_generated/api";
import { env, internalAction, type MutationCtx } from "./_generated/server";
import { trimTo } from "./lib/host.ts";
import { modelFromSettings, pictureOf } from "./lib/outside.ts";
import { findPages } from "./lib/search.ts";
import { spare } from "./limits";
import { canBeProof, ownerOf, standing } from "../shared/proof.ts";
import { pickLines, secondLook, type Lines, type Source } from "../shared/settle.ts";
import { proof } from "./schema";

/**
 * The proof search, run while the room votes. Each step is saved, so a hiccup
 * repeats one step and not the whole search, and every screen can watch it move.
 */
export const workflow = new WorkflowManager(components.workflow, {
  workpoolOptions: { maxParallelism: 10, retryActionsByDefault: true, defaultRetryBehavior: { maxAttempts: 2, initialBackoffMs: 500, base: 2 } },
});

const argument = { roundId: v.id("rounds"), question: v.string(), a: v.string(), b: v.string(), via: v.optional(v.union(v.literal("firecrawl"), v.literal("tavily"))) };
const vArgument = v.object(argument);
const vShot = v.object({ url: v.string(), quote: v.string() });
const vLines = v.object({
  lines: v.array(proof.extend({ around: v.string() })),
  pairs: v.array(proof.extend({ around: v.string() })),
  rejected: v.array(v.object({ quote: v.string(), url: v.string(), why: v.string() })),
  stop: v.union(v.string(), v.null()),
});

export const findProof = workflow.define({ args: argument, returns: v.null() }).handler(async (step, args): Promise<null> => {
  await step.runAction(internal.find.readPages, args);
  const picked: Lines = await step.runAction(internal.find.pick, args);
  const shots = await step.runAction(internal.find.checkAgain, { ...args, picked });
  // The ruling is in. The picture is a bonus, so if it fails nobody needs to know.
  if (shots.length) await step.runAction(internal.find.takePicture, { roundId: args.roundId, shots }, { retry: false }).catch(() => null);
  return null;
});

export async function startSearch(ctx: MutationCtx, args: Infer<typeof vArgument>) {
  const workflowId = await start(ctx, internal.find.findProof, args, {
    onComplete: internal.progress.finished,
    context: { roundId: args.roundId },
  });
  // Whatever happens, nobody waits more than 90 seconds.
  await ctx.scheduler.runAfter(90_000, internal.progress.giveUp, { roundId: args.roundId, workflowId });
}

/** Five to read: the two that fit the question best, then museums, universities and big names ahead of the rest. No site gets in twice. */
export function best(pages: Source[]): Source[] {
  const seen = new Set<string>();
  const [first, second, ...rest] = pages.filter((p) => { const who = ownerOf(p.url); return !seen.has(who) && Boolean(seen.add(who)); });
  const trusted = rest.map((p, i) => ({ p, i })).sort((x, y) => standing(y.p.url) - standing(x.p.url) || x.i - y.i).map(({ p }) => p);
  return [first, second, ...trusted].filter((p) => p !== undefined).slice(0, 5);
}

function model() {
  const ask = modelFromSettings();
  if (!ask) throw new Error("No AI model is set");
  return ask;
}

/** Step 1: Tavily finds pages and returns their full text. Firecrawl steps in if it can't. */
export const readPages = internalAction({
  args: argument,
  returns: v.null(),
  handler: async (ctx, { roundId, question, a, b, via }) => {
    const found = await findPages(via ?? "firecrawl", (p) => spare(ctx, p === "tavily" ? "Tavily" : "Firecrawl"), question, a, b);
    if (found.trouble) {
      const status = Number(/answered (\d{3})/.exec(found.trouble)?.[1] ?? 0);
      await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "search-fell-back", status });
    }
    const pages = best(found.pages.filter((p) => canBeProof(p.url)));
    await ctx.runMutation(internal.progress.keepPages, { roundId, pages });
    return null;
  },
});

/** Step 2: the AI offers lines, and code keeps only those really on a page. */
export const pick = internalAction({
  args: argument,
  returns: vLines,
  handler: async (ctx, { roundId, via: _via, ...arg }): Promise<Lines> => {
    const picked = await pickLines(arg, await ctx.runQuery(internal.progress.pagesFor, { roundId }), model());
    await ctx.runMutation(internal.progress.show, {
      roundId, step: "checking", lines: picked.lines.length, thrownOut: picked.rejected.length,
    });
    return picked;
  },
});

/** Step 3: a second look at each line on its own, then code makes the ruling. */
export const checkAgain = internalAction({
  args: { ...argument, picked: vLines },
  returns: v.array(vShot),
  handler: async (ctx, { roundId, picked, via: _via, ...arg }) => {
    const ruling = await secondLook(arg, picked, model());
    // When pages disagree, everyone gets to see the best line for each side.
    const shown = ruling.outcome === "cant_settle" ? (["a", "b", "neither"] as const).flatMap((s) => ruling.proofs.find((p) => p.supports === s) ?? []) : ruling.proofs;
    await ctx.runMutation(internal.progress.show, {
      roundId, step: "done", lines: ruling.proofs.length, thrownOut: ruling.rejected.length,
      verdict: {
        outcome: ruling.outcome, reason: ruling.reason, thrownOut: ruling.rejected.length,
        proofs: shown.slice(0, 3).map((p) => ({ ...p, title: trimTo(p.title, 160) })),
      },
    });
    // The best sources get their picture taken first. Three goes at most, as each one costs.
    const [top] = ruling.proofs;
    return ruling.outcome === "cant_settle" ? [] : ruling.proofs.filter((p) => standing(p.url) === standing(top.url)).concat(ruling.proofs.filter((p) => standing(p.url) !== standing(top.url))).slice(0, 3).map(({ url, quote }) => ({ url, quote }));
  },
});

/** Step 4: Firecrawl opens the real page and photographs it with the line lit up, saved so every screen loads one copy. */
export const takePicture = internalAction({
  args: { roundId: v.id("rounds"), shots: v.array(vShot) },
  returns: v.null(),
  handler: async (ctx, { roundId, shots }) => {
    // Some sites won't show us the line. The next one that proved it might.
    if (env.SPARE_FIRECRAWL) return null;
    let tried = false;
    for (const { url, quote } of shots) {
      if (!(await spare(ctx, "Picture"))) break;
      if (!tried) await ctx.runMutation(internal.progress.looked, { roundId, live: "looking" });
      tried = true;
      const picture = await pictureOf(url, quote).catch(async () => {
        await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "picture-failed" });
        return null;
      });
      if (!picture) continue;
      await ctx.runMutation(internal.progress.keepPicture, { roundId, url, picture: await ctx.storage.store(picture) });
      return null;
    }
    if (tried) await ctx.runMutation(internal.progress.looked, { roundId, live: "hidden" });
    return null;
  },
});
