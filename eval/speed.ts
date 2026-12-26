/**
 * How long he takes to start talking, with and without the head start he gets while you're still holding the button.
 *   node eval/speed.ts http://127.0.0.1:3210 [seconds of head start]
 * The clock starts when your words arrive, and stops when his first sentence is there to play. It's typed in, so it isn't the microphone.
 */
import { ConvexClient } from "convex/browser";
import { anyApi } from "convex/server";
const [url = "http://127.0.0.1:3210", lead = "0.9"] = process.argv.slice(2), wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const CHAT = ["Did you do anything nice for Christmas this year?", "What's your favourite sort of biscuit, then?", "I've been trying to fix my gutter all week.", "Do you think it'll snow again tomorrow night?", "How long have you been growing those tomatoes?", "I burnt the sprouts again, I'm afraid."];
async function round(early: boolean) {
  const c = new ConvexClient(url), key = crypto.randomUUID(), { code } = await c.mutation(anyApi.games.start, { key, person: "neighbour" });
  type View = { lines: { who: string }[]; voice: { line: number; clips: (string | null)[] } | null }; let view = null as View | null;
  c.onUpdate(anyApi.games.view, { code, key }, (x: View) => { view = x; });
  const words: number[] = [], voice: number[] = []; await wait(1500);
  for (const q of CHAT) {
    const n = view!.lines.length + 2;
    if (early) { void c.action(anyApi.games.think, { code, key, words: q.replace(/[?.]$/, "") }).catch((e) => console.log(String(e))); await wait(Number(lead) * 1000); }
    const from = Date.now(); void c.action(anyApi.games.say, { code, key, words: q }).catch((e) => console.log(String(e).slice(0, 160)));
    while (Date.now() - from < 12_000 && view!.lines.length < n) await wait(10); words.push(Date.now() - from);
    while (Date.now() - from < 12_000 && !(view!.voice?.line === n - 1 && view!.voice.clips[0])) await wait(10); voice.push(Date.now() - from); await wait(500);
  }
  await c.close(); return { words, voice };
}
const mid = (n: number[]) => [...n].sort((a, b) => a - b)[n.length >> 1]!, all = await Promise.all([round(false), round(true), round(false), round(true)]);
for (const [name, a, b] of [["one after the other", 0, 2], ["head start", 1, 3]] as const) { const w = [...all[a]!.words, ...all[b]!.words], v = [...all[a]!.voice, ...all[b]!.voice]; console.log(`${name.padEnd(20)} n=${w.length}  words ${mid(w)} ms  voice ${mid(v)} ms  slowest voice ${Math.max(...v)} ms  all ${v.join(" ")}`); }
process.exit(0);
