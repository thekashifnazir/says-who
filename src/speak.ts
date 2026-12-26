import { useEffect, useRef } from "react";
import type { GameView, Mood } from "../shared/game";
import { isListening } from "./listen";
import { hush, mumble, speakers, takeOver } from "./mumble";

/** Their real voice. The words are on the screen already, so if it isn't here soon they mumble that line instead. */

/** What the server's said about a line's recordings. `line` is where it comes in the chat, and one past the end for the last words. */
export type Voice = { line: number; coming: boolean; clips: string[] } | null;
export type Talk = GameView & { voice?: Voice };

export const SOON = 1200; // milliseconds from the words to the voice
const GAP = 0.22; // seconds between one sentence and the next
const LOUD = 0.11; // how loud a clip's made, near enough, whoever recorded it

const sounds = new Map<string, Promise<AudioBuffer>>();
/** Fetches a recording once, ready to play. */
function fetched(url: string, audio: AudioContext): Promise<AudioBuffer> {
  let had = sounds.get(url);
  if (!had) {
    had = fetch(url).then(async (r) => { if (!r.ok) throw new Error("No recording"); return await audio.decodeAudioData(await r.arrayBuffer()); });
    sounds.set(url, had);
    had.catch(() => sounds.delete(url));
    if (sounds.size > 24) sounds.delete(sounds.keys().next().value!);
  }
  return had;
}

/** Up or down to the same loudness, leaving out the quiet bits. Never so far up that it crackles. */
export function evenOut(sound: Float32Array): number {
  let sum = 0, n = 0, peak = 0;
  for (let i = 0; i < sound.length; i += 4) { const x = Math.abs(sound[i]!); if (x > peak) peak = x; if (x > 0.02) { sum += x * x; n++; } }
  return n ? Math.min(3, LOUD / Math.sqrt(sum / n), 0.95 / peak) : 1;
}

let meter: { node: AnalyserNode; data: Float32Array<ArrayBuffer> } | null = null;
/** How wide their mouth should be, from 0 to 1, from what's coming out of the speakers. Null if it's only a mumble. */
export function mouth(): number | null {
  if (!meter) return null;
  meter.node.getFloatTimeDomainData(meter.data);
  let sum = 0;
  for (const x of meter.data) sum += x * x;
  return Math.min(1, Math.sqrt(sum / meter.data.length) * 5.5);
}

/** Plays them one after the other. Finishes when they do, or when somebody says hush. */
async function play(audio: AudioContext, out: AudioNode, list: AudioBuffer[]): Promise<void> {
  const fade = new GainNode(audio), node = new AnalyserNode(audio, { fftSize: 1024 }), mine = { node, data: new Float32Array(1024) };
  fade.connect(node).connect(out);
  let at = audio.currentTime + 0.03;
  const sources = list.map((buffer) => {
    const source = new AudioBufferSourceNode(audio, { buffer });
    source.connect(new GainNode(audio, { gain: evenOut(buffer.getChannelData(0)) })).connect(fade);
    source.start(at);
    at += buffer.duration + GAP;
    return source;
  });
  await new Promise<void>((done) => {
    const { started, finished } = takeOver(() => {
      clearTimeout(timer);
      if (meter === mine) meter = null;
      fade.gain.setTargetAtTime(0, audio.currentTime, 0.015);
      setTimeout(() => { for (const s of sources) s.stop(); node.disconnect(); }, 90);
      done();
    });
    const timer = setTimeout(finished, (at - GAP - audio.currentTime) * 1000 + 60);
    meter = mine;
    started();
  });
}

type Waiting = { line: number; tell: (voice: NonNullable<Voice>) => void };
let waiting: Waiting | null = null;
let latest: { code: string; voice: NonNullable<Voice> } | null = null;
/** The server's news about the voice. It can come with the line, or a moment after. */
export function heard(code: string, voice: Voice | undefined) {
  if (!voice || voice.coming) return;
  latest = { code, voice };
  const on = speakers();
  if (on) for (const url of voice.clips) void fetched(url, on.audio).catch(() => {}); // a head start
  if (waiting?.line === voice.line) waiting.tell(voice);
}

/** Says a line that's just turned up. Never while the microphone's open, or it'd hear them instead of you. */
export async function speak(game: Talk, line: number, text: string, mood: Mood): Promise<void> {
  const { code, person } = game, on = speakers();
  hush();
  waiting = null;
  if (isListening()) return;
  const instead = () => { if (!isListening()) return mumble(text, person, mood); };
  // With the sound off there's nothing to fetch, but the mouth still moves.
  if (!on || game.mode === "friend" || (!game.voice && latest?.code !== code)) return await instead();
  let stopped = false;
  const { finished } = takeOver(() => { stopped = true; });
  const list = await Promise.race([
    new Promise<null>((no) => setTimeout(() => no(null), SOON)),
    new Promise<NonNullable<Voice>>((yes) => { if (latest?.code === code && latest.voice.line === line) yes(latest.voice); else waiting = { line, tell: yes }; })
      .then(async ({ clips }) => (clips.length ? await Promise.all(clips.map((url) => fetched(url, on.audio))) : null)).catch(() => null),
  ]);
  if (stopped || isListening()) return finished();
  waiting = null;
  await (list ? play(on.audio, on.out, list) : instead());
}

/** Says each new line once. Give it the whole game each time it changes. */
export function useTheirVoice(game: Talk) {
  const { code, lines, voice } = game, count = lines.filter((l) => l.who === "them").length, said = useRef(0);
  useEffect(() => heard(code, voice), [code, voice?.line, voice?.coming]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (count <= said.current) return;
    said.current = count;
    const at = lines.findLastIndex((l) => l.who === "them"), line = lines[at]!;
    void speak(game, at, line.text, line.mood ?? "warm");
  }, [count]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** The last words, once the game's over. Being rumbled is already a line in the chat. */
export function useLastWords(game: Talk, live: boolean, text: string, mood: Mood) {
  const { code, lines, voice, ending } = game;
  useEffect(() => heard(code, voice), [code, voice?.line, voice?.coming]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (live) void speak(game, ending?.how === "caught" ? lines.length - 1 : lines.length, text, mood);
    return hush;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
