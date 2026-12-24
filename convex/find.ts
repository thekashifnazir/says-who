import { start, WorkflowManager } from "@convex-dev/workflow";
import { v, type Infer } from "convex/values";
import { components, internal } from "./_generated/api";
import { internalAction, type MutationCtx } from "./_generated/server";
import { trimTo } from "./lib/host.ts";
import { modelFromSettings, pictureOf, searchPages } from "./lib/outside.ts";
import { canBeProof } from "../shared/proof.ts";
import { pickLines, secondLook, type Lines } from "../shared/settle.ts";
import { proof } from "./schema";

/**
 * The proof search, run while the room votes. Each step is saved, so a hiccup
 * repeats one step and not the whole search, and every screen can watch it move.
 */
export const workflow = new WorkflowManager(components.workflow, {
  workpoolOptions: { maxParallelism: 5, retryActionsByDefault: true, defaultRetryBehavior: { maxAttempts: 2, initialBackoffMs: 500, base: 2 } },
});

const argument = { roundId: v.id("rounds"), question: v.string(), a: v.string(), b: v.string() };
const vArgument = v.object(argument);
const vLines = v.object({
  lines: v.array(proof.extend({ around: v.string() })),
  pairs: v.array(proof.extend({ around: v.string() })),
  rejected: v.array(v.object({ quote: v.string(), url: v.string(), why: v.string() })),
  stop: v.union(v.string(), v.null()),
});

export const findProof = workflow.define({ args: argument, returns: v.null() }).handler(async (step, args): Promise<null> => {
  await step.runAction(internal.find.readPages, args);
  const picked: Lines = await step.runAction(internal.find.pick, args);
  const best = await step.runAction(internal.find.checkAgain, { ...args, picked });
  // The ruling is in. The picture is a bonus, so if it fails nobody needs to know.
  if (best) await step.runAction(internal.find.takePicture, { roundId: args.roundId, ...best }, { retry: false }).catch(() => null);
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

function model() {
  const ask = modelFromSettings();
  if (!ask) throw new Error("No AI model is set");
  return ask;
}

/** Step 1: Firecrawl finds pages and returns their full text. */
export const readPages = internalAction({
  args: argument,
  returns: v.null(),
  handler: async (ctx, { roundId, question }) => {
    const pages = (await searchPages(question)).filter((p) => canBeProof(p.url));
    await ctx.runMutation(internal.progress.keepPages, { roundId, pages });
    return null;
  },
});

/** Step 2: the AI offers lines, and code keeps only those really on a page. */
export const pick = internalAction({
  args: argument,
  returns: vLines,
  handler: async (ctx, { roundId, ...arg }): Promise<Lines> => {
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
  returns: v.union(v.object({ url: v.string(), quote: v.string() }), v.null()),
  handler: async (ctx, { roundId, picked, ...arg }) => {
    const ruling = await secondLook(arg, picked, model());
    await ctx.runMutation(internal.progress.show, {
      roundId, step: "done", lines: ruling.proofs.length, thrownOut: ruling.rejected.length,
      verdict: {
        outcome: ruling.outcome, reason: ruling.reason, thrownOut: ruling.rejected.length,
        proofs: ruling.proofs.slice(0, 3).map((p) => ({ ...p, title: trimTo(p.title, 160) })),
      },
    });
    const [best] = ruling.outcome === "cant_settle" ? [] : ruling.proofs;
    return best ? { url: best.url, quote: best.quote } : null;
  },
});

/** Step 4: a picture of the real page with the line lit up, saved so every screen loads one copy. */
export const takePicture = internalAction({
  args: { roundId: v.id("rounds"), url: v.string(), quote: v.string() },
  returns: v.null(),
  handler: async (ctx, { roundId, url, quote }) => {
    const picture = await pictureOf(url, quote).catch(async () => {
      await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "picture-failed" });
      return null;
    });
    if (picture) await ctx.runMutation(internal.progress.keepPicture, { roundId, picture: await ctx.storage.store(picture) });
    return null;
  },
});
