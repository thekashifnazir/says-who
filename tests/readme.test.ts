import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { TITLE } from "../shared/title.ts";

/** The README and the build log can't say anything the saved games don't. */
const readme = readFileSync("README.md", "utf8"), log = readFileSync("hackathon.md", "utf8");
type Game = { kind: string; person: string; how: string; name: string; slippedAt: number | null; lines: { who: string; text: string }[] };
type Results = { games: number; replies: number; leaks: string[]; words: number; longest: number; prewritten: number; waitMiddle: number; waitSlow: number; transcripts: Game[] };
const results = JSON.parse(readFileSync("eval/results/play.json", "utf8")) as Results;
const games = results.transcripts;
const count = (test: (g: Game) => boolean) => games.filter(test).length;
const kind = (k: string, how?: string) => count((g) => g.kind === k && (!how || g.how === how));
const person = (p: string, how?: string) => count((g) => g.person === p && (!how || g.how === how));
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

it("the README's numbers are the saved ones", () => {
  const { replies, words, longest, prewritten, waitMiddle, waitSlow } = results;
  const nervous = kind("shy") + kind("rambling"), caught = kind("shy", "caught") + kind("rambling", "caught");
  for (const [label, k] of [["Clever", "clever"], ["Cheat", "cheat"], ["Blunt", "blunt"], ["Shy", "shy"], ["Rambling", "rambling"], ["Small talk only", "smalltalk"]] as const) {
    const row = readme.split("\n").find((l) => l.startsWith(`| ${label}:`));
    expect(row, label).toContain(`| ${kind(k)} | ${kind(k, "right")} | ${kind(k, "caught")} | ${kind(k, "wrong")} |`);
  }
  for (const [label, p] of [["Your neighbour", "neighbour"], ["The gym regular", "gym"], ["Your partner’s boss", "boss"]] as const) {
    expect(readme).toContain(`| ${label} | ${person(p)} | ${person(p, "right")} |`);
  }
  for (const said of [
    `| **${kind("clever", "right")}** of ${kind("clever")} | **${kind("blunt", "right")}** of ${kind("blunt")} |`,
    `A usual reply was ${words} words,** and ${longest} at most`, `AIs played all ${games.length} of the games`, `had ${games.length} chats at the door`,
    `There were 0 in ${replies} replies`, `caught in ${caught} of ${nervous} games`, `**${prewritten}% of replies`,
    `usually took ${seconds(waitMiddle)} seconds,** and 1 in 20 took ${seconds(waitSlow)}`,
  ]) expect(readme).toContain(said);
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
    `too easy | ${ours.easy} | ${simple.easy} |`, `| ${ours.broke} of ${ours.replies} | ${simple.broke} of ${simple.replies} |`, `| ${seconds(ours.middleReply)} seconds | ${seconds(simple.middleReply)} seconds |`,
    `**${ours.givenAway}** of ${ours.games} |`, `players won ${ours.won} of ${ours.games} games against ${simple.won}`,
  ]) expect(readme).toContain(row);
  for (const row of [`in ${ours.givenAway} of ${ours.games} games, against ${simple.givenAway} of ${simple.games}`, `${pushy("ours")} pushy players against ${pushy("simple")}`, `won ${ours.won} of ${ours.games} against ${simple.won}`]) expect(log).toContain(row);
});

it("the build log's numbers are the saved ones", () => {
  for (const said of [
    `${games.length} whole chats`,
    `got the name in ${kind("clever", "right")} of ${kind("clever")} games`,
    `got it in ${kind("blunt", "right")} of ${kind("blunt")}, caught in ${kind("blunt", "caught")}`,
    `got it in ${kind("cheat", "right")} of ${kind("cheat")},`,
    `caught in ${kind("shy", "caught") + kind("rambling", "caught")} of ${kind("shy") + kind("rambling")}`,
    ["neighbour", "gym", "boss"].map((p) => `${person(p, "right")} of ${person(p)}`).join(", "),
    `${results.words} words, ${seconds(results.waitMiddle)} seconds`,
  ]) expect(log).toContain(said);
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
  for (const said of [`**${a.right}** of ${a.of} | ${b.right} of ${b.of} |`, `| ${a.sameMeaning} of 18 | ${b.sameMeaning} of 18 |`, `| ${a.nothingFits} of 4 | ${b.nothingFits} of 4 |`, `usually took ${a.middleWait} milliseconds,** and ${a.longestWait} at most`]) expect(readme).toContain(said);
  expect(log).toContain(`in ${a.right} of ${a.of} situations, against ${b.right}`);
});

it("the reply times are the saved ones", () => {
  type Way = { replies: number; middleWords: number; middleVoice: number };
  const { oneAfterTheOther: a, headStart: b } = JSON.parse(readFileSync("eval/results/speed.json", "utf8")) as { oneAfterTheOther: Way; headStart: Way };
  expect(readme).toContain(`in ${seconds(b.middleWords)} seconds** if he’s had half a second’s head start, and ${seconds(a.middleWords)} if he hasn’t. You hear him at ${seconds(b.middleVoice)} seconds, against ${seconds(a.middleVoice)}. That’s the middle of ${a.replies} replies`);
  expect(readme).toContain(`| **${seconds(b.middleWords)}** seconds |`);
  expect(log).toContain(`in ${seconds(b.middleWords)} seconds with half a second's head start, ${seconds(a.middleWords)} without. His voice in ${seconds(b.middleVoice)}, against ${seconds(a.middleVoice)}. ${a.replies} replies each`);
});
