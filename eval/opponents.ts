/**
 * Asks an AI all our questions from memory, each one twice with the sides swapped.
 *   node eval/opponents.ts ollama gemma4:12b-mlx "Gemma 4 12B"
 *   node eval/opponents.ts claude opus "Claude Opus 5.6"
 *   node eval/opponents.ts codex <model> "<name>"
 * No searching and no tools. Answers land in eval/results/opponents/<name>.json.
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { BANK } from "../shared/bank.ts";

const [via, model, name] = process.argv.slice(2);
const SYSTEM = 'You are a player in a party quiz. Answer from memory, fast, with no explanation. Reply with JSON only: {"pick":"a"|"b","sure":1|2|3} where 1 is a guess and 3 is certain.';
const SCHEMA = { type: "object", properties: { pick: { type: "string", enum: ["a", "b"] }, sure: { type: "integer", enum: [1, 2, 3] } }, required: ["pick", "sure"] };

function run(command: string, args: string[], input: string): Promise<string> {
  return new Promise((done) => {
    const child = spawn(command, args, { cwd: tmpdir() });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    const timer = setTimeout(() => child.kill(), 90_000);
    child.on("close", () => { clearTimeout(timer); done(out); });
    child.stdin.end(input);
  });
}

const ask: Record<string, (question: string) => Promise<string>> = {
  ollama: async (question) => {
    const r = await fetch("http://127.0.0.1:11434/api/chat", {
      method: "POST",
      signal: AbortSignal.timeout(110_000),
      body: JSON.stringify({ model, stream: false, think: false, format: SCHEMA, keep_alive: "60s", options: { temperature: 0, num_ctx: 2048, num_predict: 60 }, messages: [{ role: "system", content: SYSTEM }, { role: "user", content: question }] }),
    });
    const body = (await r.json()) as { message?: { content: string }; error?: string };
    return body.message?.content ?? `error: ${body.error}`;
  },
  claude: (question) => run("claude", ["-p", "--model", model, "--tools", "", "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence", "--system-prompt", SYSTEM], question),
  codex: (question) => run("codex", ["exec", "--ignore-user-config", "--skip-git-repo-check", "--ephemeral", "-s", "read-only", "-m", model, "-c", 'model_reasoning_effort="low"', "-c", 'web_search="disabled"', "-"], `${SYSTEM}\n\n${question}`),
};

const jobs = BANK.flatMap((c) => [false, true].map((swapped) => ({ c, swapped })));
const answers: { id: string; swapped: boolean; right: boolean | null; sure: number | null }[] = [];
let example = "";
async function worker() {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const { c, swapped } = job;
    const [a, b] = swapped ? [c.b, c.a] : [c.a, c.b];
    const put = `${c.question}\na: ${a}\nb: ${b}`;
    let said = await ask[via](put).catch((e) => `error: ${e}`);
    if (!said.includes("{")) said = await ask[via](put).catch((e) => `error: ${e}`); // it never answered, so there's nothing to cherry-pick
    try {
      const { pick, sure } = JSON.parse(said.slice(said.indexOf("{"), said.lastIndexOf("}") + 1)) as { pick: string; sure: number };
      if (!["a", "b"].includes(pick) || ![1, 2, 3].includes(sure)) throw new Error("not an answer");
      answers.push({ id: c.id, swapped, right: ((pick === "a") !== swapped ? "a" : "b") === c.right, sure });
    } catch {
      example ||= said.slice(0, 200);
      answers.push({ id: c.id, swapped, right: null, sure: null });
    }
  }
}
await Promise.all(Array.from({ length: via === "ollama" ? 2 : 6 }, worker));

const place = new Map(BANK.map((c, i) => [c.id, i]));
answers.sort((x, y) => place.get(x.id)! - place.get(y.id)! || Number(x.swapped) - Number(y.swapped));
mkdirSync(new URL("results/opponents/", import.meta.url), { recursive: true });
writeFileSync(new URL(`results/opponents/${name.toLowerCase().replace(/[^a-z0-9.]+/g, "-")}.json`, import.meta.url), JSON.stringify({ name, model, asked: new Date().toISOString().slice(0, 10), answers }, null, 1) + "\n");
const first = answers.filter((x) => !x.swapped);
console.log(name, `first answers right ${first.filter((x) => x.right).length}/${BANK.length}, both ways ${answers.filter((x) => x.right).length}/${answers.length}, no answer ${answers.filter((x) => x.right === null).length}`, example);
