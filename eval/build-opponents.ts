/**
 * Turns the saved answers into shared/rivals.ts and shared/opponents.ts.
 *   node eval/build-opponents.ts
 * The first time of asking is the one that counts. The swapped one is there to check.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { BANK } from "../shared/bank.ts";

const LIST = [
  ["llama", "llama-3.1", "Meta’s, small enough for a laptop. Wrong about half the time."],
  ["qwen", "qwen-2.5-3b", "Alibaba’s, and the smallest here. Always has a go."],
  ["ministral", "ministral-3", "Mistral’s. Laptop sized, with a much better memory."],
  ["gemma", "gemma-4-12b", "Google’s, and it runs on a laptop too."],
  ["inkling", "inkling-2-mini", "From Thinking Machines. Small, but it’s read a lot."],
  ["haiku", "claude-haiku-5.5", "Anthropic’s quick one. Certain about everything, even when it’s wrong."],
  ["gpt", "gpt-6-luna", "OpenAI’s quick one. Hard to catch out."],
  ["sonnet", "claude-sonnet-5.6", "Anthropic’s. Didn’t miss one, so bet well."],
] as const;
const NAMES: Record<string, string> = { qwen: "Qwen 2.5", gemma: "Gemma 4" };

type Saved = { name: string; answers: { id: string; swapped: boolean; right: boolean | null; sure: 1 | 2 | 3 | null }[] };
const rivals = LIST.map(([id, file, about]) => {
  const saved = JSON.parse(readFileSync(new URL(`results/opponents/${file}.json`, import.meta.url), "utf8")) as Saved;
  const picks = Object.fromEntries(BANK.map((c) => {
    const said = saved.answers.find((x) => x.id === c.id && !x.swapped);
    if (!said || said.right === null || said.sure === null) throw new Error(`${file} has no answer for ${c.id}`);
    return [c.id, { pick: said.right ? c.right : c.right === "a" ? "b" : "a", sure: said.sure }];
  }));
  return { id, name: NAMES[id] ?? saved.name, about, right: BANK.filter((c) => picks[c.id].pick === c.right).length, picks };
});
const order = [...rivals].sort((x, y) => x.right - y.right);

writeFileSync(new URL("../shared/rivals.ts", import.meta.url), `/**
 * What each AI really answered from memory, with no searching, on 24 December 2026.
 * Saved, so a game can't be held up by one. Made by eval/build-opponents.ts.
 */
export type Rival = { id: string; name: string; right: number; picks: Record<string, { pick: "a" | "b"; sure: 1 | 2 | 3 }> };

export const RIVALS: Rival[] = [
${order.map(({ id, name, right, picks }) => `  {
    id: ${JSON.stringify(id)}, name: ${JSON.stringify(name)}, right: ${right},
    picks: {
${Object.entries(picks).map(([card, p]) => `      ${card}: { pick: "${p.pick}", sure: ${p.sure} },`).join("\n")}
    },
  },`).join("\n")}
];

export const rivalById = (id: string) => RIVALS.find((r) => r.id === id);
/** The one that turns up in group games. */
export const HOUSE_RIVAL = rivalById("haiku")!;
`);
writeFileSync(new URL("../shared/opponents.ts", import.meta.url), `/** What the start screen may show, easiest first. Kept apart from rivals.ts so the AIs' answers stay on the server. */
export const OPPONENTS = [
${order.map((r) => `  { id: ${JSON.stringify(r.id)}, name: ${JSON.stringify(r.name)}, right: ${r.right}, about: ${JSON.stringify(r.about)} },`).join("\n")}
] as const;
export const OUT_OF = ${BANK.length};
`);
for (const r of order) console.log(r.name, `${r.right}/${BANK.length}`, "missed:", BANK.filter((c) => r.picks[c.id].pick !== c.right).map((c) => `${c.id}(${r.picks[c.id].sure})`).join(" "));
