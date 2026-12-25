import { start, WorkflowManager } from "@convex-dev/workflow";
import { v, type Infer } from "convex/values";
import { components, internal } from "./_generated/api";
import { env, internalAction, type MutationCtx } from "./_generated/server";
import { trimTo } from "./lib/host.ts";
import { modelFromSettings, pictureOf } from "./lib/outside.ts";
import { askPeople, askTrusted, findPages, searchReady } from "./lib/search.ts";
import { limits, spare } from "./limits";
import { findClues } from "../shared/clues.ts";
import { nextTo } from "../shared/nerve.ts";
import { canBeProof, ownerOf, standing } from "../shared/proof.ts";
import { onlyTaste, pickLines, popular, secondLook, TASTE, type Lines, type Source, type Verdict } from "../shared/settle.ts";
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
  const clues = step.runAction(internal.find.turnUpClues, args, { retry: false }).catch(() => null); // alongside, so nobody waits for it
  let picked: Lines = await step.runAction(internal.find.pick, args);
  let shots = await step.runAction(internal.find.checkAgain, { ...args, picked, canAsk: true });
  if (picked.stop === TASTE) shots = await step.runAction(internal.find.whatMostSay, args, { retry: false }).catch(() => []);
  else if (shots === "ask again") {
    // The first pages disagreed, or none of them said. Ask the ones with a name to lose, once.
    const more = await step.runAction(internal.find.readTrusted, args, { retry: false }).catch(() => false);
    if (more) {
      picked = await step.runAction(internal.find.pick, args);
      shots = await step.runAction(internal.find.checkAgain, { ...args, picked, canAsk: false });
    } else shots = await step.runMutation(internal.progress.asBefore, { roundId: args.roundId });
  }
  // The ruling is in. The picture is a bonus, so if it fails nobody needs to know.
  if (shots !== "ask again" && shots.length) await step.runAction(internal.find.takePicture, { roundId: args.roundId, shots }, { retry: false }).catch(() => null);
  await clues;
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
export function best(pages: Source[], sameSite = false): Source[] {
  if (sameSite) return pages.slice(0, 5); // a pollster can have several polls worth reading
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

/** Step 1: Tavily finds pages and returns their full text, unless `searchBudget` said it's used up. Then it's Firecrawl. */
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

/** Only when step 3 couldn't settle it. False if there's nothing new to read, and then the first ruling stands. */
export const readTrusted = internalAction({
  args: argument,
  returns: v.boolean(),
  handler: async (ctx, { roundId, question, a, b }) => {
    if (!(await spare(ctx, "Tavily"))) return false;
    const pages = best((await askTrusted(question, a, b)).filter((p) => canBeProof(p.url)));
    if (!pages.length) return false;
    await ctx.runMutation(internal.progress.keepPages, { roundId, pages, again: true });
    return true;
  },
});

/** No right answer? Then the most popular one wins, if somebody has really asked people. */
export const whatMostSay = internalAction({
  args: argument,
  returns: v.array(vShot),
  handler: async (ctx, { roundId, question, a, b }): Promise<Infer<typeof vShot>[]> => {
    let second: Verdict | null = null;
    const put = async (ruling: Verdict) => {
      await ctx.runMutation(internal.progress.show, { roundId, step: "done", lines: ruling.proofs.length, thrownOut: ruling.rejected.length, verdict: written(ruling) });
      return ruling.outcome === "cant_settle" ? [] : ruling.proofs.slice(0, 3).map(({ url, quote }) => ({ url, quote }));
    };
    try {
      for (const pollsters of [false, true]) { // anywhere first, then the people who do it for a living
        if (!(await spare(ctx, "Tavily"))) break;
        const pages = best((await askPeople(question, a, b, pollsters)).filter((p) => canBeProof(p.url)), pollsters);
        if (!pages.length) continue;
        await ctx.runMutation(internal.progress.keepPages, { roundId, pages, taste: true });
        const ruling = await popular({ question, a, b }, pages, model());
        if (ruling.outcome === "cant_settle" && !pollsters) continue;
        // A pizza shop telling you about somebody's poll will do, but only if nobody better has asked.
        if (!pollsters && ruling.proofs.every((p) => standing(p.url) < 2)) { second = ruling; continue; }
        if (ruling.outcome === "cant_settle" && second) break;
        return await put(ruling);
      }
    } catch (e) {
      console.error("The poll search failed:", e instanceof Error ? e.message : "unknown");
    }
    return second ? await put(second) : await ctx.runMutation(internal.progress.asBefore, { roundId });
  },
});

/** For the game only: real lines that point one way or the other. What it finds can't change who's right. */
export const turnUpClues = internalAction({
  args: argument,
  returns: v.null(),
  handler: async (ctx, { roundId, via: _via, ...arg }) => {
    const clues = await findClues(arg, await ctx.runQuery(internal.progress.pagesFor, { roundId }), model());
    if (clues.length) await ctx.runMutation(internal.progress.keepClues, { roundId, clues });
    return null;
  },
});

/** Step 2: the AI offers lines, and code keeps only those really on a page. */
export const pick = internalAction({
  args: argument,
  returns: vLines,
  handler: async (ctx, { roundId, via: _via, ...arg }): Promise<Lines> => {
    const [lines, taste] = await Promise.all([
      pickLines(arg, await ctx.runQuery(internal.progress.pagesFor, { roundId }), model()),
      onlyTaste(arg, model()).catch(() => false),
    ]);
    // Somebody's opinion on a tea shop's blog isn't proof. Ask what most people say instead.
    const picked = taste ? { ...lines, lines: [], pairs: [], stop: TASTE } : lines;
    await ctx.runMutation(internal.progress.show, {
      roundId, step: "checking", lines: picked.lines.length, thrownOut: picked.rejected.length,
    });
    return picked;
  },
});

/** What goes up on screen. When pages disagree, everyone gets to see the best line for each side. */
function written(ruling: Verdict, picked?: Lines) {
  const around = (p: { url: string; quote: string }) => picked?.lines.find((l) => l.url === p.url && l.quote === p.quote)?.around ?? "";
  const shown = ruling.outcome === "cant_settle" ? (["a", "b", "neither"] as const).flatMap((s) => ruling.proofs.find((p) => p.supports === s) ?? []) : ruling.proofs;
  return {
    ...(ruling.poll ? { poll: true } : {}), outcome: ruling.outcome, reason: ruling.reason, thrownOut: ruling.rejected.length,
    proofs: shown.slice(0, 3).map((p) => ({ ...p, title: trimTo(p.title, 160), ...(p.also ? {} : nextTo(p.quote, around(p))) })),
  };
}

/** Step 3: a second look at each line on its own, then code makes the ruling. */
export const checkAgain = internalAction({
  args: { ...argument, picked: vLines, canAsk: v.boolean() },
  returns: v.union(v.array(vShot), v.literal("ask again")),
  handler: async (ctx, { roundId, picked, canAsk, via, ...arg }): Promise<Infer<typeof vShot>[] | "ask again"> => {
    const ruling = await secondLook(arg, picked, model());
    // A matter of taste gets a poll instead, if there is one. This stays the answer if there isn't.
    if (canAsk && picked.stop === TASTE && searchReady("tavily")) {
      await ctx.runMutation(internal.progress.show, { roundId, step: "checking", lines: 0, thrownOut: ruling.rejected.length, verdict: written(ruling, picked) });
      return "ask again" as const;
    }
    // Settled, but only by sites nobody's heard of? See if a better one says the same.
    const unknown = ruling.outcome !== "cant_settle" && ruling.proofs.every((p) => standing(p.url) < 2);
    if (canAsk && (ruling.outcome === "cant_settle" || unknown) && !picked.stop && via === "tavily" && searchReady("tavily")) {
      await ctx.runMutation(internal.progress.show, { roundId, step: "checking", lines: ruling.proofs.length, thrownOut: ruling.rejected.length, verdict: written(ruling, picked) });
      return "ask again" as const;
    }
    // On a second go, one big name can back up the first lot, but it takes two to overrule them. Otherwise what the first pages said stands.
    if (!canAsk) {
      const before = await ctx.runQuery(internal.progress.soFar, { roundId });
      const agrees = before !== null && before === ruling.outcome && ruling.outcome !== "cant_settle";
      const spoiled = before !== null && before !== "cant_settle" && ruling.outcome === "cant_settle"; // it had an answer, and this lot can't say otherwise
      if (spoiled || (!agrees && new Set(ruling.proofs.map((p) => ownerOf(p.url))).size < 2)) return await ctx.runMutation(internal.progress.asBefore, { roundId });
    }
    await ctx.runMutation(internal.progress.show, { roundId, step: "done", lines: ruling.proofs.length, thrownOut: ruling.rejected.length, verdict: written(ruling, picked) });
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
      if (!(await spare(ctx, "Picture"))) {
        if ((await limits.limit(ctx, "photoAlert")).ok) await ctx.scheduler.runAfter(0, internal.alerts.report, { code: "photos-used-up" }); // or they'd quietly stop
        break;
      }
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
