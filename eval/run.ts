// Runs the 20 test arguments through the same code the app uses.
// Usage: node eval/run.ts <label> [model]
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { settle, type Source } from "../convex/lib/settle.ts";

const [label = "run", model = "haiku", file = "claims"] = process.argv.slice(2);
type Claim = { id: number; question: string; a: string; b: string; answer: string; why?: string };
const claims: Claim[] = JSON.parse(readFileSync(`eval/${file}.json`, "utf8"));

let active = 0;
const queue: (() => void)[] = [];
async function ask(system: string, user: string): Promise<string> {
  if (active >= 4) await new Promise<void>((r) => queue.push(r));
  active++;
  try {
    return await new Promise((resolve, reject) => {
      const p = spawn("claude", ["-p", "--model", model, "--tools", "", "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence", "--system-prompt", system], { cwd: "/tmp" });
      let out = "", err = "";
      const t = setTimeout(() => p.kill(), 90000);
      p.stdout.on("data", (d) => (out += d));
      p.stderr.on("data", (d) => (err += d));
      p.on("close", (c) => { clearTimeout(t); if (c === 0) resolve(out); else reject(new Error(`model call failed: ${c} ${err.slice(0, 200)}`)); });
      p.stdin.end(user);
    });
  } finally {
    active--;
    queue.shift()?.();
  }
}

const rows = await Promise.all(claims.map(async (c) => {
  const sources: Source[] = JSON.parse(readFileSync(`eval/pages/${c.id}.json`, "utf8"));
  const t = Date.now();
  try {
    const v = await settle(c, sources, ask);
    const said = v.outcome === "a" || v.outcome === "b" ? v.outcome : "none";
    // Strict: "both wrong" also counts as a wrong verdict unless both really are.
    const wrong = (said !== "none" && said !== c.answer) || (v.outcome === "both_wrong" && c.why !== "Both are wrong");
    return { id: c.id, question: c.question, answer: c.answer, outcome: v.outcome, wrong, settled: said !== "none" && !wrong, ms: Date.now() - t, reason: v.reason, proofs: v.proofs, rejected: v.rejected };
  } catch (e) {
    return { id: c.id, question: c.question, answer: c.answer, outcome: "error", wrong: false, settled: false, ms: Date.now() - t, reason: String(e), proofs: [], rejected: [] };
  }
}));
const wrong = rows.filter((r) => r.wrong).length, settled = rows.filter((r) => r.settled).length, errors = rows.filter((r) => r.outcome === "error").length;
mkdirSync("eval/results", { recursive: true });
writeFileSync(`eval/results/${label}.json`, JSON.stringify({ label, model, wrong, settled, errors, pass: wrong === 0 && settled >= 12 && errors === 0, rows }, null, 1));
for (const r of rows) console.log(r.id, r.wrong ? "WRONG" : r.outcome, `(want ${r.answer})`, r.reason, "|", r.proofs[0]?.quote?.slice(0, 110) ?? "", r.rejected.length ? `| rejected: ${r.rejected.map((x) => x.why).join(", ")}` : "");
console.log({ wrong, settled, errors });
