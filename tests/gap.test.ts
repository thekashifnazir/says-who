import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { answer, says, type Answer, type Asked } from "../shared/brain";
import type { Line, PersonId } from "../shared/game";
import { jo, sam, start } from "./helpers";

// "He never knew it either." Whatever it shows has to be what really happened.
beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const TRIES = ["What does it say on your parcel?", "What's printed on your mug?", "What does your coach shout at you?", "What shall I save your number under?", "What's on your gym locker?", "How do you sign your Christmas cards?", "What do they call out at the coffee shop?", "What's written in your coat?"];
const WROTE = "It just has {name} on it, in green pen.";
const good = () => JSON.stringify({ kind: "trick", trick: "label", quality: 3, form: "read", mine: "yes", where: "{name}", whose: "mine", text: WROTE, plain: WROTE });

/** Keeps asking till the name's out. */
async function round(person: PersonId, name: string, ai: () => string): Promise<Answer[]> {
  const lines: Line[] = [{ who: "them", mood: "warm", text: "Only me!" }], all: Answer[] = [], clues: string[] = [];
  for (const said of TRIES) {
    const got = await answer({ person, name, said, lines: [...lines], suspicion: 0, clues, worn: [], memories: [], smalltalk: [] }, async () => ai(), [500, 500]);
    all.push(got);
    if (got.clue) clues.push(got.clue);
    lines.push({ who: "you", text: said }, { who: "them", mood: got.mood, text: got.text });
    if (got.slipped) break;
  }
  return all;
}

it("only says the AI wrote it when it did, word for word, and otherwise says it's ours", async () => {
  const by = { ai: 0, us: 0, you: 0 };
  for (const person of ["neighbour", "gym", "boss"] as const) for (const name of ["Keith", "Desmond", "Priya", "Bridget"]) for (const ai of [good, () => "{}"]) for (const got of await round(person, name, ai)) {
    if (!got.slipped) { expect(got.gap).toBeUndefined(); continue; }
    by[got.gap!.by]++;
    if (got.gap!.by === "ai") { expect(got.gap!.line).toBe(WROTE); expect(got.text).toContain(WROTE.replace("{name}", name)); expect(ai).toBe(good); }
    else expect(got.gap).toEqual({ by: "us" });
  }
  expect(by.ai).toBeGreaterThan(0);
  expect(by.us).toBeGreaterThan(0);
});

it("knows when they said it first, and counts what our checks threw out", async () => {
  const base = { person: "neighbour", name: "Keith", lines: [{ who: "them", mood: "warm", text: "Only me!" }], suspicion: 0, worn: [], smalltalk: [] } satisfies Omit<Asked, "said">;
  expect((await answer({ ...base, said: "Is it Keith?" }, async () => "{}")).gap).toEqual({ by: "you" });
  const blab = JSON.stringify({ kind: "chat", text: "I'm {name}, by the way, and I'm well.", other: "Everybody calls me {name} round here.", plain: "I'm very well, thanks." });
  const got = await answer({ ...base, said: "How's your day been?" }, async () => blab);
  expect(says("Keith", got.text)).toBe(false);
  expect(got.thrown).toBe(2);
  expect((await answer({ ...base, said: "How's your day been?" }, async () => JSON.stringify({ kind: "chat", text: "I'm very well, thanks." }))).thrown).toBeUndefined();
});

it("keeps it on the server till the round's over, and off other people's phones", async () => {
  const t = start(), { code } = await t.mutation(api.games.start, { key: sam, person: "neighbour" });
  const view = async (key = sam) => (await t.query(api.games.view, { code, key }))!;
  await t.run(async (ctx) => { const door = (await ctx.db.query("doors").withIndex("by_code", (q) => q.eq("code", code)).unique())!; await ctx.db.patch("doors", door._id, { gap: { by: "ai", line: WROTE }, thrown: 2 }); });
  expect((await view()).gap).toBeNull();
  expect(JSON.stringify(await view())).not.toContain("green pen");
  await t.mutation(api.games.leave, { code, key: sam, tell: true });
  expect((await view()).gap).toEqual({ by: "ai", line: WROTE, thrown: 2 });
  expect((await view(jo)).gap).toBeNull();
});

it("saves it from a real round", async () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "x");
  vi.stubGlobal("fetch", async () => Response.json({ content: [{ type: "text", text: good() }], stop_reason: "end_turn" }));
  // His name and the round's code decide whether it's the AI's line or one of ours that lets it out, about half and half. Left to
  // chance, six rounds were all ours now and then. So these are the same rounds every time, and enough of them.
  let seed = 7, ai = 0;
  vi.spyOn(Math, "random").mockImplementation(() => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; });
  for (let i = 0; i < 12; i++) {
    const t = start(), { code } = await t.mutation(api.games.start, { key: sam, person: "neighbour" }), door = () => t.run(async (ctx) => (await ctx.db.query("doors").withIndex("by_code", (q) => q.eq("code", code)).unique())!);
    for (const words of TRIES) { if ((await door()).gap || (await door()).phase !== "door") break; await t.action(api.games.say, { code, key: sam, words }); }
    const { gap, name = "", lines, phase } = await door();
    if (gap?.by !== "ai") continue;
    ai++;
    expect(gap.line).toBe(WROTE);
    expect(lines.at(-1)!.text).toContain(WROTE.replace("{name}", name));
    if (phase === "door") expect((await t.query(api.games.view, { code, key: sam }))!.gap).toBeNull();
  }
  expect(ai).toBeGreaterThan(2);
});
