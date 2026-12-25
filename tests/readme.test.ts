import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { RIVALS } from "../shared/rivals.ts";

/** The numbers in the README have to be the ones in the saved results. */
const readme = readFileSync("README.md", "utf8");
type Row = { id: number; expected: string; got: string };
const rows = (file: string): Row[] => (JSON.parse(readFileSync(`eval/results/${file}.json`, "utf8")) as { rows: Row[] }).rows;
const count = (list: Row[]) => ({
  wrong: list.filter((r) => r.got !== r.expected && r.got !== "cant_settle").length,
  right: list.filter((r) => r.got === r.expected).length,
  all: list.length,
});

it("the live results are the saved ones", () => {
  const first = count(rows("live-14")), second = count(rows("live-tavily").filter((r) => r.id > 100));
  const third = count(rows("live-audit-30"));
  expect([first.wrong, second.wrong, third.wrong]).toEqual([0, 0, 0]);
  expect(readme).toContain(`| Right result | ${first.right} | ${second.right} | ${third.right} |`);
  expect(readme).toContain(`First try, ${first.all} arguments | Next, ${second.all} new ones | Latest, ${third.all} new ones`);
  const repeats = (JSON.parse(readFileSync("eval/results/live-audit-30-repeats.json", "utf8")) as { runs: { rows: Row[] }[] }).runs.map((r) => count(r.rows));
  const sum = (k: "right" | "wrong" | "all") => repeats.reduce((n, r) => n + r[k], 0);
  expect(repeats.at(-1)!.wrong).toBe(0);
  const latest = rows("live-audit-30-big-names"), polls = latest.filter((r) => r.expected === "cant_settle" && r.got !== "cant_settle").length, now = count(latest);
  expect([now.wrong, polls]).toEqual([polls, 2]); // the only ones that differ are matters of taste, which get a poll
  expect(readme).toContain(`**${now.right}** of 30 right`);
  const waits = (rows("live-audit-30-big-names") as (Row & { seconds: number })[]).map((r) => r.seconds).sort((x, y) => x - y);
  expect(readme).toContain(`**${Math.round((waits[14]! + waits[15]!) / 2)}** seconds`);
  const taste = rows("taste-polls");
  expect(readme).toContain(`tried ${taste.length} matters of taste, such as milk first or last. ${taste.filter((r) => r.got !== "cant_settle").length} had a real poll`);
  expect(readme).toContain(`${sum("right")} of ${sum("all")} right, ${sum("all") - sum("right") - sum("wrong")} refused, and ${sum("wrong")} wrong`);
  expect(readme).toContain(`in ${first.all + second.all + third.all} live arguments`);
});

it("the latest answers are the ones written down before the run", () => {
  const before = JSON.parse(readFileSync("eval/claims-audit-30.json", "utf8")) as { id: number; expected: string; question: string }[];
  const key = (r: { id: number; expected: string; question?: string }) => [r.id, r.expected, r.question];
  expect(rows("live-audit-30").map(key)).toEqual(before.map(key));
});

it("every AI in the table got the score it says", () => {
  const files = readdirSync("eval/results/opponents").map((f) => JSON.parse(readFileSync(`eval/results/opponents/${f}`, "utf8")) as { name: string; answers: { swapped: boolean; right: boolean }[] });
  for (const { name } of RIVALS) {
    const file = files.find((f) => f.name.startsWith(name));
    const firsts = file!.answers.filter((x) => !x.swapped);
    const line = readme.split("\n").find((l) => l.startsWith(`| ${name}`));
    expect(line, name).toContain(`${firsts.filter((x) => x.right).length} of ${firsts.length}`);
  }
});

it("every file the README and the build log point to is there", () => {
  for (const doc of ["README.md", "hackathon.md"]) {
    const text = readFileSync(doc, "utf8");
    for (const [, path] of text.matchAll(/`((?:convex|src|shared|eval|docs|tests)\/[\w./-]+\.\w+)`/g)) expect(() => readFileSync(path!), `${doc}: ${path}`).not.toThrow();
  }
});
