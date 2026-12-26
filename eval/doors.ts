/**
 * AI players at the door with people who've been made up.
 *   node eval/doors.ts --from /tmp/guests-E1.json --kinds clever,smalltalk --games 1 --out /tmp/doors-E1.json
 */
import { readFileSync, writeFileSync } from "node:fs";
import type { Guest } from "../shared/guest.ts";
import { nameFor } from "../shared/making.ts";
import { play, type Game, type Kind } from "./play.ts";

const arg = (key: string, or: string) => { const i = process.argv.indexOf(`--${key}`); return i < 0 ? or : process.argv[i + 1] ?? or; };
const made = (JSON.parse(readFileSync(arg("from", "/tmp/guests-a.json"), "utf8")) as { guest?: Guest }[]).flatMap((m) => m.guest ?? []);
const kinds = arg("kinds", "clever").split(",") as Kind[], each = Number(arg("games", "1")), first = Number(arg("n", "0"));
const todo = made.flatMap((guest) => kinds.flatMap((kind) => Array.from({ length: each }, (_, i) => ({ guest, kind, n: first + i })))), games: (Omit<Game, "person"> & { who: string })[] = [];
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let job = todo.shift(); job; job = todo.shift()) {
    const guest = { ...job.guest, name: nameFor(job.guest) };
    try { const { person: _, ...g } = await play(job.kind, guest, guest.name, job.n); games.push({ ...g, who: guest.title }); } catch (e) { console.error(guest.title, String(e).slice(0, 200)); }
  }
}));
writeFileSync(arg("out", "/tmp/doors.json"), JSON.stringify(games, null, 1));
for (const g of games) console.log(g.kind, g.who, g.name, "called", g.called || "-", g.how, "goes", g.goes, "slipped at", g.slippedAt, "clues", g.clues.length, "ours", g.own, "leaks", g.leaks.length, "broken", g.lines.filter((l) => /[{}]/.test(l.text)).length);
