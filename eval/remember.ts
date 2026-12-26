/**
 * Is Supermemory worth having? The same thirty situations, by meaning and by our plain word match, marked on whether the right note came up first.
 * The situations and the first bar, 0.5, were settled before the only run. It always found something at 0.5, fitting or not, so the game
 * now uses 0.6. That was picked afterwards from these same answers, so its marks are kinder than a fresh thirty would be.
 *
 *   node eval/remember.ts add superrag     puts the notes in, in test spaces, on the practice copy
 *   node eval/remember.ts ready superrag   how many can be found yet
 *   node eval/remember.ts ask superrag     asks all thirty and saves the answers
 *   node eval/remember.ts delete superrag  one note first, then all of it, and checks
 *   node eval/remember.ts score            marks what's saved, and costs nothing
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { plainFit } from "../shared/gossip.ts";
import { SITUATIONS, STREETS } from "./situations.ts";

const FILE = new URL("./results/remember.json", import.meta.url), BARS = { "": 0.5, " at 0.6": 0.6 };
type Answer = { said: string; ms: number; found: { fact: string | null; alike: number; text?: string }[] };
type Saved = { when?: string; answers: Record<string, Answer[]>; marks?: unknown; deleted?: Record<string, unknown> };
const saved: Saved = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : { answers: {} };
const write = () => writeFileSync(FILE, `${JSON.stringify(saved, null, 1)}\n`);
// From wherever the practice copy's set up. Never the live one.
const run = (name: string, args: object) => JSON.parse(execFileSync("npx", ["convex", "run", name, JSON.stringify(args)], { encoding: "utf8", cwd: process.env.PRACTICE ?? process.cwd(), maxBuffer: 1e8 }) || "null");

export function score(answers: Record<string, Answer[]>) {
  const picks: Record<string, (i: number) => string | null> = { "word match": (i) => STREETS[SITUATIONS[i]!.street].find((f) => plainFit(f, SITUATIONS[i]!.said))?.what ?? null };
  for (const [way, all] of Object.entries(answers)) for (const [at, bar] of Object.entries(BARS)) picks[way + at] = (i) => all[i]!.found.find((f) => f.alike >= bar && f.fact)?.fact ?? null;
  return Object.fromEntries(Object.entries(picks).map(([way, pick]) => {
    const right = SITUATIONS.map(({ want }, i) => pick(i) === want), of = (how: string) => SITUATIONS.filter((s, i) => s.how === how && right[i]).length;
    const waits = (answers[way] ?? []).map((a) => a.ms).sort((a, b) => a - b);
    return [way, { right: right.filter(Boolean).length, of: SITUATIONS.length, sameWord: of("same word"), sameMeaning: of("same meaning"), nothingFits: of("nothing fits"), wrongNote: SITUATIONS.filter((s, i) => pick(i) !== null && pick(i) !== s.want).length, ...(waits.length ? { middleWait: waits[Math.floor(waits.length / 2)], longestWait: waits.at(-1) } : {}), missed: SITUATIONS.flatMap((s, i) => (right[i] ? [] : [{ said: s.said, want: s.want, got: pick(i) }])) }];
  }));
}

if (process.argv[1]?.endsWith("remember.ts")) {
  const [, , what, way = "superrag"] = process.argv;
  if (what === "add") run("trial:add", { way });
  if (what === "ready") console.log(run("trial:ready", { way }));
  if (what === "ask") { saved.answers[way] = run("trial:ask", { way }); saved.when = new Date().toISOString(); }
  if (what === "delete") {
    const before = run("trial:left", { way });
    run("trial:queue", { way, all: false }); execFileSync("sleep", ["6"]);
    const one = run("trial:left", { way });
    run("trial:queue", { way, all: true }); execFileSync("sleep", ["8"]);
    (saved.deleted ??= {})[way] = { before, afterOne: one, afterAll: run("trial:left", { way }) };
    console.log(JSON.stringify(saved.deleted[way], null, 1));
  }
  saved.marks = score(saved.answers);
  write();
  console.log(JSON.stringify(saved.marks, null, 1));
}
