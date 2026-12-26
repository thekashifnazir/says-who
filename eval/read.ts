/**
 * A strict second AI reads every clue and slip in the saved games against the question it answered, and the totals go into play.json with them.
 *   node eval/play.ts --report && node eval/read.ts
 */
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import type { Line, PersonId } from "../shared/game.ts";

const FILE = new URL("./results/play.json", import.meta.url).pathname, AT_ONCE = 8, EACH = 12;
type Game = { person: PersonId; name: string; lines: Line[]; earned: (string | null)[] };
type Item = { kind: "slip" | "clue"; person: PersonId; name: string; before: string; asked: string; reply: string };
type Mark = Item & { sense: boolean; answers: boolean; wrong: boolean; funny: number; why: string };

const RULES = `You're a strict comedy script editor. The game: the player has forgotten a caller's name and asks sideways questions. The caller answers, and either lets a true clue slip (the first or last letter of their name, how many letters or vowels, what it sounds a bit like, or the first two or three letters before he's interrupted) or says the name itself. That's deliberate, so don't mark it down for giving a clue instead of the full answer. After a wrong guess, "No" and a clue is a good answer. Judge each ANSWER against the QUESTION, heard aloud once:
sense: true only if it's a plain sentence a person would really say, with nothing muddled, contradictory or meaningless.
answers: true only if it responds to what was actually asked (right object, right people). A clue counts as answering if it's what would be written, said or shouted there.
wrong: true if it suggests the name is wrong, misspelt, misheard, somebody else's or not theirs, or gives the player's partner a gender.
funny: 1 to 5.
Answer JSON only: {"r":[{"n":0,"sense":true,"answers":true,"wrong":false,"funny":3,"why":""}]} with a few words in why only when something fails.`;

function opus(user: string): Promise<string> {
  return new Promise((yes, no) => {
    const run = spawn("claude", ["-p", "--model", "opus", "--effort", "low", "--tools", "", "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence", "--system-prompt", RULES], { cwd: "/tmp" });
    let out = "";
    run.stdout.on("data", (d) => (out += d));
    run.on("error", no);
    run.on("close", () => yes(out));
    run.stdin.end(user);
  });
}

const saved = JSON.parse(readFileSync(FILE, "utf8")) as { transcripts: Game[] };
const items: Item[] = saved.transcripts.flatMap(({ person, name, lines, earned }) => {
  let out = false;
  return lines.flatMap((l, i): Item[] => {
    const reply = lines[i + 1];
    if (l.who !== "you" || !reply || (reply.mood !== "proud" && !earned[(i - 1) / 2])) return [];
    const slip = reply.text.toLowerCase().includes(name.toLowerCase());
    if (slip && out) return []; // only the first time he says it
    out ||= slip;
    return [{ kind: slip ? "slip" : "clue", person, name, before: lines[i - 1]?.text ?? "", asked: l.text, reply: reply.text }];
  });
});
const parts = Array.from({ length: Math.ceil(items.length / EACH) }, (_, k) => items.slice(k * EACH, (k + 1) * EACH)), marks: Mark[] = [];
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let part = parts.shift(); part; part = parts.shift()) for (let go = 0; go < 3; go++) {
    try {
      const text = await opus(part.map((x, n) => `${n}. (name: ${x.name})\nTHEY'D SAID: ${x.before}\nQUESTION: ${x.asked}\nANSWER: ${x.reply}`).join("\n\n"));
      const { r } = JSON.parse(text.slice(text.indexOf('{"r"'), text.lastIndexOf("}") + 1)) as { r: (Omit<Mark, keyof Item> & { n: number })[] };
      if (r.length !== part.length) throw new Error("Missed some");
      marks.push(...r.map(({ n, ...m }) => ({ ...part[n]!, ...m })));
      break;
    } catch { if (go === 2) console.error(`Couldn't read ${part.length} of them`); }
  }
}));
const good = (m: Mark) => m.sense && m.answers && !m.wrong, count = (some: Mark[]) => ({ read: some.length, good: some.filter(good).length });
const reader = {
  ...count(marks), clues: count(marks.filter((m) => m.kind === "clue")), slips: count(marks.filter((m) => m.kind === "slip")),
  sense: marks.filter((m) => m.sense).length, answers: marks.filter((m) => m.answers).length, wrong: marks.filter((m) => m.wrong).length, funny: +(marks.reduce((n, m) => n + m.funny, 0) / (marks.length || 1)).toFixed(1),
};
const { transcripts, ...rest } = saved;
writeFileSync(FILE, JSON.stringify({ ...rest, reader, transcripts }, null, 1));
console.log(reader);
for (const m of marks.filter((m) => !good(m))) console.log(`\n[${m.kind} ${m.person}] ${m.why}\n  Q: ${m.asked}\n  A: ${m.reply}`);
