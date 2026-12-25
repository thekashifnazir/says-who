/**
 * Does it know a matter of taste from a fact? Every saved argument, plus the taste questions, asked the way people ask them.
 *   node eval/taste.ts [model]     needs the `claude` command
 */
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { onlyTaste } from "../shared/settle.ts";

const [model = "haiku"] = process.argv.slice(2);
let active = 0;
const queue: (() => void)[] = [];
async function ask(system: string, user: string): Promise<string> {
  if (active >= 8) await new Promise<void>((r) => queue.push(r));
  active++;
  try {
    return await new Promise((resolve, reject) => {
      const p = spawn("claude", ["-p", "--model", model, "--tools", "", "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence", "--system-prompt", system], { cwd: "/tmp" });
      let out = "";
      p.stdout.on("data", (d) => (out += d));
      p.on("close", (c) => (c === 0 ? resolve(out) : reject(new Error(`failed: ${c}`))));
      p.stdin.end(user);
    });
  } finally { active--; queue.shift()?.(); }
}
type Q = { question: string; a: string; b: string };
const load = (name: string): Q[] => { const j = JSON.parse(readFileSync(new URL(`./${name}.json`, import.meta.url), "utf8")); return Array.isArray(j) ? j : (j.rows ?? j.claims); };
const facts = ["claims", "claims-holdout", "claims-fresh", "claims-audit-30"].flatMap(load);
const tricky: Q[] = [
  { question: "Should you rinse raw chicken?", a: "Yes", b: "No" }, { question: "Is a hot dog a sandwich?", a: "Yes", b: "No" }, { question: "Should you put butter on a burn?", a: "Yes", b: "No" },
  { question: "Who scored more goals, Pelé or Messi?", a: "Pelé", b: "Messi" }, { question: "Is it pronounced scone like gone or like bone?", a: "Gone", b: "Bone" }, { question: "Does pineapple grow on trees?", a: "Yes", b: "No" },
  { question: "Which sold more, Thriller or Abbey Road?", a: "Thriller", b: "Abbey Road" }, { question: "Is Pluto a planet?", a: "Yes", b: "No" }, { question: "Should you wait an hour after eating to swim?", a: "Yes", b: "No" },
];
const taste: Q[] = [
  { question: "Should milk go in before or after the tea?", a: "Milk first", b: "Tea first" }, { question: "Do you put the milk in first when making tea?", a: "Milk first", b: "Milk last" }, { question: "On a scone, should the jam or the cream go on first?", a: "Jam first", b: "Cream first" },
  { question: "Does pineapple belong on pizza?", a: "Yes", b: "No" }, { question: "Which are better, cats or dogs?", a: "Cats", b: "Dogs" }, { question: "Should ketchup live in the fridge or the cupboard at home?", a: "Fridge", b: "Cupboard" },
  { question: "Is Christmas pudding nicer than trifle?", a: "Yes", b: "No" }, { question: "Which is better, Oasis or Blur?", a: "Oasis", b: "Blur" }, { question: "Should you shower in the morning or at night?", a: "Morning", b: "Night" },
];
const unseen: Q[] = [
  { question: "Should toilet roll hang over or under?", a: "Over", b: "Under" }, { question: "Are socks with sandals all right?", a: "Yes", b: "No" }, { question: "Are baths better than showers?", a: "Baths", b: "Showers" },
  { question: "Should gravy go on the chips or in a pot?", a: "On the chips", b: "In a pot" }, { question: "Should presents be opened before or after Christmas lunch?", a: "Before", b: "After" }, { question: "Is it all right to recline your seat on a plane?", a: "Yes", b: "No" },
  { question: "What’s the best crisp flavour?", a: "Cheese and onion", b: "Salt and vinegar" }, { question: "Should the big light be on in the evening?", a: "Yes", b: "Never" },
];
const unseenFacts: Q[] = [
  { question: "Should you put a metal spoon in the microwave?", a: "Yes", b: "No" }, { question: "Should you store batteries in the fridge?", a: "Yes", b: "No" }, { question: "Is it safe to reheat rice?", a: "Yes", b: "No" },
  { question: "Which band sold more records, Oasis or Blur?", a: "Oasis", b: "Blur" }, { question: "Is a Jaffa Cake a cake or a biscuit?", a: "Cake", b: "Biscuit" }, { question: "Should you wash your hands in hot water to kill germs?", a: "Yes", b: "No" },
  { question: "Which came first, the fork or the spoon?", a: "Fork", b: "Spoon" }, { question: "Should tomatoes be kept in the fridge to stay fresh?", a: "Yes", b: "No" },
];
const mark = (qs: Q[], want: boolean) => Promise.all(qs.map(async (q) => { const got = await onlyTaste(q, ask); return { q: `${q.question} ${q.a} / ${q.b}`, got, ok: got === want }; }));
const TASTY = /pizza|best James Bond|tea or coffee|milk in first|better band|better city|book better|toilet roll|On a scone/; // the saved sets have a few of these in
const [f, t, s] = await Promise.all([mark(facts.filter((q) => !TASTY.test(q.question)), false), mark([...tricky, ...unseenFacts], false), mark([...taste, ...unseen], true)]);
for (const [name, rows] of [["facts", f], ["tricky facts", t], ["taste", s]] as const) console.log(name, `${rows.filter((r) => r.ok).length} of ${rows.length}`, rows.filter((r) => !r.ok).map((r) => r.q));
writeFileSync(new URL("./results/taste.json", import.meta.url), JSON.stringify({ model, on: new Date().toISOString().slice(0, 10), facts: f, tricky: t, taste: s }, null, 1));
