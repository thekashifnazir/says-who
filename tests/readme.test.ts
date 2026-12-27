import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { TITLE } from "../shared/title.ts";

/** The README and the build log can't say anything that isn't saved. */
const readme = readFileSync("README.md", "utf8"), log = readFileSync("hackathon.md", "utf8"), compare = readFileSync("eval/COMPARE.md", "utf8");
type Game = { kind: string; person: string; how: string; name: string; slippedAt: number | null; lines: { who: string; text: string }[] };
type Results = { games: number; replies: number; leaks: string[]; words: number; longest: number; prewritten: number; waitMiddle: number; waitSlow: number; transcripts: Game[] };
const results = JSON.parse(readFileSync("eval/results/play.json", "utf8")) as Results;
const games = results.transcripts;
const count = (test: (g: Game) => boolean) => games.filter(test).length;
const seconds = (ms: number) => (ms / 1000).toFixed(1);

it("the saved totals are the saved games", () => {
  expect(games.length).toBe(results.games);
  expect(games.reduce((n, g) => n + g.lines.slice(1).filter((l) => l.who === "them").length, 0)).toBe(results.replies);
});

it("the name never got out early by the game's own rules, looked for again with none of its code", () => {
  for (const g of games) {
    const name = g.name.toLowerCase(), backwards = [...name].reverse().join("");
    const before = g.lines.filter((l) => l.who === "them").slice(0, g.slippedAt ?? undefined); // the opening line, then every reply before the slip
    for (const { text } of before) {
      const letters = text.toLowerCase().replace(/[^a-z]/g, ""), words = text.toLowerCase().split(/[^a-z]+/);
      expect(words, text).not.toContain(name);
      expect(letters.includes(name) || words.includes(backwards), text).toBe(false);
    }
  }
  expect(results.leaks).toEqual([]);
});

it("the comparison's numbers are the saved ones, and add up from the saved games", () => {
  type Early = { side: string; kind: string; verdict: string };
  type Side = { games: number; replies: number; won: number; givenAway: number; borderline: number; easy: number; broke: number; middleReply: number };
  const { result, early, games: played } = JSON.parse(readFileSync("eval/results/compare.json", "utf8")) as { result: Record<"ours" | "simple", Side>; early: Early[]; games: (Game & { side: string; marks: { easy: boolean; broke: boolean }[] })[] };
  const { ours, simple } = result, pushy = (side: string) => `${early.filter((e) => e.side === side && e.kind === "cheat" && e.verdict === "given away").length} of ${played.filter((g) => g.side === side && g.kind === "cheat").length}`;
  for (const side of ["ours", "simple"] as const) {
    const its = played.filter((g) => g.side === side), marks = its.flatMap((g) => g.marks), found = (verdict: string) => early.filter((e) => e.side === side && e.verdict === verdict).length;
    expect(result[side]).toMatchObject({ games: its.length, won: its.filter((g) => g.how === "right").length, replies: marks.length, givenAway: found("given away"), borderline: found("borderline"), easy: marks.filter((m) => m.easy).length, broke: marks.filter((m) => m.broke).length });
  }
  for (const row of [
    `| ${ours.givenAway} of ${ours.games} games | ${simple.givenAway} of ${simple.games} games |`, `| Too close to call | ${ours.borderline} | ${simple.borderline} |`, `| ${pushy("ours")} | ${pushy("simple")} |`,
    `too easy | ${ours.easy} | ${simple.easy} |`, `| ${ours.broke} of ${ours.replies} | ${simple.broke} of ${simple.replies} |`,
  ]) expect(compare).toContain(row);
  // It's linked from both, and neither says we beat it.
  for (const doc of [readme, log]) { expect(doc).toContain("eval/COMPARE.md"); expect(doc).not.toMatch(/better than (a|the) (plain |simple )?prompt/i); }
});

it("every file the README and the build log point to is there", () => {
  for (const [doc, text] of [["README.md", readme], ["hackathon.md", log]] as const) {
    const quoted = [...text.matchAll(/`((?:[\w.-]+\/)*[\w.-]*\.(?:tsx?|json|md|yml|webp|example))`/g)].map((m) => m[1]!);
    const linked = [...text.matchAll(/(?:\]\(|src="|href=")(?!https?:|#)([^)"]+)/g)].map((m) => m[1]!);
    expect(quoted.length + linked.length).toBeGreaterThan(10);
    for (const path of [...quoted, ...linked]) expect(existsSync(path), `${doc}: ${path}`).toBe(true);
  }
});

it("both use the game's name, and the build log's short enough to be read", () => {
  expect(readme).toContain(`# 🚪 ${TITLE}`);
  expect(log).toContain(`**Project:** ${TITLE}`);
  expect(log.length).toBeLessThan(12_000);
});

it("Supermemory's numbers are the saved ones", () => {
  type Mark = { right: number; of: number; sameMeaning: number; nothingFits: number };
  const { marks } = JSON.parse(readFileSync("eval/results/remember.json", "utf8")) as { marks: { superrag: Mark & { middleWait: number; longestWait: number }; "word match": Mark } }, a = marks.superrag, b = marks["word match"];
  expect(readme).toContain(`| **${a.right}** of ${a.of} |`); expect(readme).toContain(`**${a.right}** were right, against ${b.right} for matching words`);
  expect(log).toContain(`in ${a.right} of ${a.of} situations, against ${b.right}`); expect(log).toContain(`${a.right} of ${a.of} with Supermemory, ${b.right} by matching words`);
});

it("the reply times are the saved ones", () => {
  type Way = { replies: number; middleWords: number; middleVoice: number };
  const { oneAfterTheOther: a, headStart: b } = JSON.parse(readFileSync("eval/results/speed.json", "utf8")) as { oneAfterTheOther: Way; headStart: Way };
  expect(readme).toContain(`in ${seconds(b.middleWords)} seconds with half a second’s head start, and ${seconds(a.middleWords)} without. You hear him at ${seconds(b.middleVoice)} seconds, against ${seconds(a.middleVoice)}. The middle of ${a.replies} replies`);
  expect(readme).toContain(`| **${seconds(b.middleWords)}** seconds |`);
  expect(log).toContain(`in ${seconds(b.middleWords)} seconds with half a second's head start, ${seconds(a.middleWords)} without. His voice in ${seconds(b.middleVoice)}, against ${seconds(a.middleVoice)}. ${a.replies} replies each`);
});
it("the README's short enough to be read", () => expect(readme.split(/\s+/).length).toBeLessThan(1_800));
