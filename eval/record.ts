/**
 * Records the library of ready-written lines, a sentence at a time, in ElevenLabs' better voice.
 *   node eval/record.ts                        says how much there is to do, and does nothing
 *   node eval/record.ts --go                   records what's missing, most used first. Stop it whenever you like and run it again
 *   node eval/record.ts --go --only gym --most 20
 *   node eval/record.ts --go --sample 60       a spread of everything, to listen to first
 *   node eval/record.ts --go --prod            files the finished ones on the live site. Anything already on this Mac isn't paid for again
 *   node eval/record.ts --go --list new.json   only the lines in that file, rare ones and all
 *   node eval/record.ts --go --here            records them, but only keeps them on this Mac. For when the server hasn't got the new code yet
 *   node eval/record.ts --go --relevel         does the levelling again from the first takes, and files them. Nothing's paid for
 * It leaves out the rarest lines, because a new one's made in half a second: --rank 5 does them all.
 * Each clip's read back by Whisper on this Mac. A wrong one gets two more goes, and then it's left out, so the game says that line live.
 * Your partner's lines are the ones the whole game leads up to, so they get three takes each, and the best one's kept.
 */
import { execFile } from "node:child_process";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { promisify } from "node:util";
import { filed } from "../convex/lib/speech.ts";
import type { Speaker } from "../shared/game.ts";
import { ORDER, PEOPLE } from "../shared/people.ts";
import { sameName } from "../shared/names.ts";
import { letters, library, type Piece } from "./lines.ts";

const run = promisify(execFile);
const arg = (key: string, or: string) => { const i = process.argv.indexOf(`--${key}`); return i < 0 ? or : process.argv[i + 1] ?? or; };
const on = (key: string) => process.argv.includes(`--${key}`);

const CEILING = Number(arg("ceiling", "450000")); // letters, over every run
const SHELF = arg("shelf", `${homedir()}/Movies/says-who-footage/voices/library`), LEDGER = `${SHELF}/ledger.jsonl`;
const APP = arg("app", process.cwd()), WHISPER = arg("whisper", `${homedir()}/.cache/hackathon-kit/whisper/ggml-small.en.bin`), GOES = 3;
mkdirSync(`${SHELF}/raw`, { recursive: true });

type Note = { hash: string; person: Speaker; text: string; tag?: string; letters: number; ok: boolean; heard: string; go: number; match?: number } & Partial<Sound> & { tempo?: number };
const ledger: Note[] = existsSync(LEDGER) ? readFileSync(LEDGER, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Note) : [];
let spent = ledger.reduce((n, l) => n + l.letters, 0);

/** Runs something on the server. The keys stay there. */
async function server<T>(name: string, args: object): Promise<T> {
  const { stdout } = await run("npx", ["convex", "run", ...(on("prod") ? ["--prod"] : []), name, JSON.stringify(args)], { cwd: APP, maxBuffer: 200_000_000 });
  return JSON.parse(stdout.trim() || "null") as T;
}

const NUMBERS = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const inWords = (n: number) => NUMBERS[n] ?? (n < 100 ? `${TENS[Math.floor(n / 10) - 2]}${n % 10 ? ` ${NUMBERS[n % 10]}` : ""}` : String(n));
const CAST = new Set(ORDER.flatMap((p) => PEOPLE[p].names.map((n) => n.toLowerCase())));
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/(\d+) ?cm\b/g, "$1 centimetres").replace(/\bcurb\b/g, "kerb").replace(/\b\d+\b/g, (n) => inWords(Number(n))).replace(/['’]/g, "").replace(/\bok\b/g, "okay").replace(/\balright\b/g, "all right").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
/** Letters, as Whisper writes them down. */
const LETTERS: Record<string, string> = { b: "be bee", c: "see sea", g: "gee", i: "eye", j: "jay", k: "kay", l: "ell", m: "em", n: "en", o: "oh", p: "pea pee", r: "are", t: "tea tee", u: "you", w: "double", y: "why" };
/** The share of words that came back. Names and single letters are spelt all sorts of ways, so near enough will do. */
export function matches(want: string, got: string): number {
  const a = plain(want), b = plain(got);
  // He stops halfway through his name, and nobody can write that down. The rest still has to be right.
  if (want.endsWith("...") && a.length > 2) { if (b.length >= a.length) b.pop(); a.pop(); }
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  if (a.join("") === b.join("")) return 1;
  const same = (x: string, y: string) => x === y || (x.length > 2 && sameName(y, x)) || (x.length === 1 && (y[0] === x || (LETTERS[x] ?? "").split(" ").includes(y))) || (CAST.has(x) && y[0] === x[0] && Math.abs(x.length - y.length) < 3); // "Sariah" is only how Whisper spells Soraya
  for (let i = 1; i <= a.length; i++) {
    let last = row[0]!; row[0] = i;
    for (let j = 1; j <= b.length; j++) { const was = row[j]!; row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, last + (same(a[i - 1]!, b[j - 1]!) ? 0 : 1)); last = was; }
  }
  return 1 - row[b.length]! / Math.max(1, a.length);
}

const PASS = 0.8, RMS = -17;
/** The letters run together, because "a pound a ticket" and "a pounder ticket" are the same noise. Not for names: one letter's all there is between two of those. */
function noise(want: string, got: string): number {
  const a = plain(want).join(""), b = plain(got).join(""), row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) for (let j = 1, last = row[0]!, was = (row[0] = i); j <= b.length; j++) { was = row[j]!; row[j] = Math.min(was + 1, row[j - 1]! + 1, last + (a[i - 1] === b[j - 1] ? 0 : 1)); last = was; }
  return 1 - row[b.length]! / Math.max(1, a.length);
}
const named = (text: string) => plain(text).some((w) => CAST.has(w)) || /\bstarts with\b|\bletters?\b/i.test(text);
/** One word out of three isn't much of a fault. */
const score = (want: string, got: string) => Math.max(+(matches(want, got) + (plain(want).length < 4 ? 0.3 : 0)).toFixed(2), !named(want) && noise(want, got) > 0.85 ? PASS : 0);

type Sound = { rms: number; peak: number; seconds: number };
async function measure(file: string): Promise<Sound> {
  const { stderr } = await run("ffmpeg", ["-hide_banner", "-i", file, "-af", "astats=measure_perchannel=none", "-f", "null", "-"]);
  const last = (what: string) => Number([...stderr.matchAll(new RegExp(`${what} level dB: (-?[\\d.]+)`, "g"))].at(-1)?.[1] ?? -99), [, h, m, sec] = [...stderr.matchAll(/time=(\d+):(\d+):([\d.]+)/g)].at(-1) ?? [0, 0, 0, 0];
  return { rms: last("RMS"), peak: last("Peak"), seconds: Number(h) * 3600 + Number(m) * 60 + Number(sec) };
}
/** Starts it on the first word, hurries it up if it drags, sets the same loudness for everybody, and makes it small: 6 KB a second, because the free plan has 1 GB of files and 1 GB of downloads a month. */
async function level(raw: string, done: string, text: string) {
  const cut = `${done}.wav`, wpm = (s: number) => (60 * plain(text).length) / s;
  await run("ffmpeg", ["-y", "-loglevel", "error", "-i", raw, "-af", "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse", "-ar", "44100", "-ac", "1", cut]);
  const was = await measure(cut), tempo = plain(text).length > 4 ? Math.min(1.25, Math.max(1, 140 / wpm(was.seconds))) : 1;
  await run("ffmpeg", ["-y", "-loglevel", "error", "-i", cut, "-af", `${tempo > 1.02 ? `atempo=${tempo.toFixed(3)},` : ""}volume=${(RMS - was.rms).toFixed(2)}dB,alimiter=limit=0.79:attack=1:release=60:level=disabled:latency=1`, "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "48k", "-map_metadata", "-1", done]);
  await run("rm", [cut]);
  return { ...(await measure(done)), tempo: +tempo.toFixed(3) };
}
async function hear(list: string[]): Promise<string[]> {
  if (!list.length) return [];
  const wavs = list.map((f) => `${f}.wav`);
  await Promise.all(list.map((f, i) => run("ffmpeg", ["-y", "-loglevel", "error", "-i", f, "-af", "apad=pad_dur=0.6", "-ar", "16000", "-ac", "1", wavs[i]!])));
  await run("whisper-cli", ["-m", WHISPER, "-l", "en", "-np", "-nt", "-t", "4", "-otxt", ...wavs.flatMap((w) => ["-f", w])], { maxBuffer: 50_000_000 });
  const heard = wavs.map((w) => readFileSync(`${w}.txt`, "utf8").replace(/\s+/g, " ").trim());
  await run("rm", wavs.flatMap((w) => [w, `${w}.txt`]));
  return heard;
}

const people = arg("only", [...ORDER, "partner"].join(",")).split(",") as Speaker[];
const all = await Promise.all(people.flatMap((p) => library(p)).filter((p) => !p.blank || p.rank <= Number(arg("rank", "2"))).map(async (p) => ({ ...p, hash: await filed(p.person, p.text) })));
type Job = Piece & { hash: string };
// Just the lines in a file, whatever their rank: [{ "person": "gym", "text": "..." }]
const list = arg("list", "");
if (list) {
  const want = new Set((JSON.parse(readFileSync(list, "utf8")) as { person: string; text: string }[]).map((l) => `${l.person}|${l.text}`));
  all.splice(0, all.length, ...(await Promise.all(people.flatMap((p) => library(p)).filter((p) => want.has(`${p.person}|${p.text}`)).map(async (p) => ({ ...p, hash: await filed(p.person, p.text) })))));
}
const sum = (list: Piece[]) => `${list.length.toLocaleString("en-GB")} clips, ${list.reduce((n, p) => n + letters(p), 0).toLocaleString("en-GB")} letters`;
for (const p of people) { const mine = all.filter((x) => x.person === p); console.log(`${p}: ${sum(mine.filter((x) => !x.blank))} with no blank. ${sum(mine.filter((x) => x.blank))} with one.`); }
console.log(`Altogether: ${sum(all)}. Spent so far: ${spent.toLocaleString("en-GB")} of ${CEILING.toLocaleString("en-GB")}.`);
if (!on("go")) process.exit();

const gone: string[] = [];
for (let i = 0; i < all.length; i += 500) gone.push(...(await server<string[]>("speech:missing", { hashes: all.slice(i, i + 500).map((p) => p.hash) })));
const wanted = new Set(gone), given = new Map<string, number>();
for (const l of ledger) if (!l.ok) given.set(l.hash, (given.get(l.hash) ?? 0) + 1);
const path = (hash: string) => `${SHELF}/${hash}.mp3`;
if (on("relevel")) {
  let n = 0;
  const mine = all.filter((p) => existsSync(path(p.hash)) && existsSync(`${SHELF}/raw/${p.hash}.mp3`));
  for (let i = 0; i < Math.min(mine.length, Number(arg("most", "1e9"))); i += 24) {
    const lot = mine.slice(i, i + 24);
    await Promise.all(lot.map((p) => level(`${SHELF}/raw/${p.hash}.mp3`, path(p.hash), p.text)));
    await upload(lot);
    console.log(`${(n += lot.length)} of ${mine.length} levelled again`);
  }
  process.exit();
}
// Turned down before, but fine by today's rules. The last go's still here, so there's nothing to pay.
for (const p of all) {
  const was = ledger.findLast((l) => l.hash === p.hash);
  if (was && !was.ok && !existsSync(path(p.hash)) && existsSync(`${SHELF}/raw/${p.hash}.mp3`) && score(p.text, was.heard) >= PASS) await level(`${SHELF}/raw/${p.hash}.mp3`, path(p.hash), p.text);
}
/** No blank first, then the most used, taking turns between the three of them. */
const todo: Job[] = all.filter((p) => wanted.has(p.hash) && (existsSync(path(p.hash)) || (given.get(p.hash) ?? 0) < GOES)).sort((a, b) => Number(a.blank) - Number(b.blank) || a.rank - b.rank);
// A taste of everything: so many from each of them, spread from the most used to the least.
const taste = Number(arg("sample", "0"));
if (taste) todo.splice(0, todo.length, ...people.flatMap((p) => { const mine = todo.filter((x) => x.person === p), n = Math.min(mine.length, Math.ceil(taste / people.length)); return Array.from({ length: n }, (_, i) => mine[Math.floor((i * mine.length) / n)]!); }));
todo.splice(Number(arg("most", "1e9")));
console.log(`To do: ${sum(todo)}. ${todo.filter((p) => existsSync(path(p.hash))).length} are on this Mac already.`);

let stop = "", filedNow = 0, bad = 0, trouble = 0;
process.on("SIGINT", () => { stop = "Stopped."; });
const CROWD = on("prod") ? 30 : 24, MOST_AT_ONCE = Number(arg("at-once", "4")); // people playing come first, and they share the same allowance
let atOnce = 4;
let turn: Promise<unknown> = Promise.resolve();
/** The server does four at once, so a few of these together is how it goes faster. */
async function recorded(lot: Job[], go: number) {
  const fours = Array.from({ length: Math.ceil(lot.length / 4) }, (_, i) => lot.slice(i * 4, i * 4 + 4)), out: (string | { error: string })[][] = [];
  let next = 0;
  await Promise.all(Array.from({ length: atOnce / 4 }, async () => { for (let i = next++; i < fours.length; i = next++) out[i] = await server("speech:record", { lines: fours[i]!.map((p) => ({ person: p.person, text: `[${p.tag}] ${p.text}` })), as: { seed: 1000 + go } }); }));
  return out.flat();
}
/** One lot at a time. */
const queued = <T>(work: () => Promise<T>): Promise<T> => { const mine = turn.then(work); turn = mine.catch(() => {}); return mine; };
async function upload(ready: Job[]) {
  if (on("here")) return;
  const clips = ready.map((p) => ({ person: p.person, hash: p.hash, sound: readFileSync(path(p.hash)).toString("base64") }));
  while (clips.length) { // a command can only be so long
    let size = 0, n = 0;
    while (n < clips.length && (n === 0 || size + clips[n]!.sound.length < 600_000)) size += clips[n++]!.sound.length;
    await server("speech:add", { clips: clips.splice(0, n) });
  }
}
/** Three takes of each. The words have to be right. After that it's the middle one for length, because the others have rushed it or dragged it. */
async function bestOf(jobs: Job[]) {
  const take = (p: Job, go: number) => `${SHELF}/raw/${p.hash}-${go}.mp3`, seen = new Map<string, { file: string; match: number; seconds: number }[]>();
  for (let go = 1; go <= GOES; go++) {
    const need = jobs.filter((p) => !existsSync(take(p, go))), cost = need.reduce((n, p) => n + letters(p), 0);
    if (spent + cost > CEILING) { stop = `That's the ceiling: ${spent.toLocaleString("en-GB")} letters.`; return; }
    const got = need.length ? await queued(() => recorded(need, go)) : [];
    need.forEach((p, i) => { const sound = got[i]; if (typeof sound === "string") { writeFileSync(take(p, go), Buffer.from(sound, "base64")); spent += letters(p); } });
    const there = jobs.filter((p) => existsSync(take(p, go))), words = await hear(there.map((p) => take(p, go)));
    await Promise.all(there.map(async (p, i) => {
      const heard = words[i]!, match = score(p.text, heard), { seconds } = await measure(take(p, go));
      seen.set(p.hash, [...(seen.get(p.hash) ?? []), { file: take(p, go), match, seconds }]);
      appendFileSync(LEDGER, `${JSON.stringify({ hash: p.hash, person: p.person, text: p.text, tag: p.tag, letters: letters(p), ok: match >= PASS, match, heard, go, seconds } satisfies Note)}\n`);
    }));
  }
  await Promise.all(jobs.map(async (p) => {
    const fine = (seen.get(p.hash) ?? []).filter((t) => t.match >= PASS), top = Math.max(...fine.map((t) => t.match)), good = fine.filter((t) => t.match === top).sort((a, b) => a.seconds - b.seconds);
    const best = good[good.length >> 1];
    if (!best) return;
    copyFileSync(best.file, `${SHELF}/raw/${p.hash}.mp3`);
    await level(best.file, path(p.hash), p.text);
  }));
}
async function crowd(jobs: Job[]) {
  const special = on("prod") ? [] : jobs.filter((p) => p.person === "partner" && !existsSync(path(p.hash)));
  if (special.length) await bestOf(special);
  let need = jobs.filter((p) => !existsSync(path(p.hash)) && !special.includes(p));
  for (let go = 1; need.length && go <= GOES && !stop; go++) {
    const cost = need.reduce((n, p) => n + letters(p), 0);
    if (spent + cost > CEILING) { stop = `That's the ceiling: ${spent.toLocaleString("en-GB")} letters.`; return; }
    if (on("prod")) { stop = "Some aren't on this Mac yet. Record on practice first."; return; }
    spent += cost;
    const lot = need, got = await queued(() => recorded(lot, go)).catch((e: unknown) => { spent -= cost; throw e; });
    const many = got.some((g) => typeof g !== "string" && g.error.includes("429"));
    atOnce = many ? 4 : Math.min(MOST_AT_ONCE, atOnce + 4);
    const again: Job[] = [], raw = (p: Job) => `${SHELF}/raw/${p.hash}.mp3`, came = need.filter((_, i) => typeof got[i] === "string");
    need.forEach((p, i) => { const sound = got[i]; if (typeof sound === "string") writeFileSync(raw(p), Buffer.from(sound, "base64")); });
    const words = await hear(came.map(raw));
    await Promise.all(need.map(async (p, i) => {
      const take = got[i]!;
      if (typeof take !== "string") { spent -= letters(p); if (/40[123]/.test(take.error)) stop = take.error; if (/429|5\d\d/.test(take.error)) await new Promise((r) => setTimeout(r, 4000)); again.push(p); return; }
      const heard = words[came.indexOf(p)] ?? "", match = score(p.text, heard), ok = match >= PASS;
      const sound = ok ? await level(raw(p), path(p.hash), p.text) : {};
      appendFileSync(LEDGER, `${JSON.stringify({ hash: p.hash, person: p.person, text: p.text, tag: p.tag, letters: letters(p), ok, match, heard, go, ...sound } satisfies Note)}\n`);
      if (!ok) again.push(p);
    }));
    need = again;
  }
  bad += need.length + special.filter((p) => !existsSync(path(p.hash))).length;
  const ready = jobs.filter((p) => existsSync(path(p.hash)));
  if (ready.length) await upload(ready);
  filedNow += ready.length;
}
const began = Date.now();
await Promise.all(Array.from({ length: 3 }, async () => {
  while (todo.length && !stop) {
    const jobs = todo.splice(0, CROWD);
    try { await crowd(jobs); trouble = 0; } catch (e) {
      console.error(String(e).replace(/"sound":"[^"]*"/g, "").slice(0, 300));
      todo.push(...jobs);
      if (++trouble > 6) stop = "The server keeps saying no.";
      await new Promise((r) => setTimeout(r, 5000));
    }
    console.log(`${filedNow} filed, ${bad} wouldn't come right, ${todo.length} to go. ${spent.toLocaleString("en-GB")} letters. ${atOnce} at once. ${Math.round((Date.now() - began) / 1000)}s`);
  }
}));
console.log(stop || "All done.");
