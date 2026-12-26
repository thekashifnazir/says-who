import { useEffect, useRef } from "react";
import { saying, type GameView, type Mood } from "../shared/game";
import { isListening } from "./listen";
import { HIS_TURN } from "./noises";
import { hush, metered, mumble, speakers, takeOver, unmeter } from "./mumble";

/** Their real voice. The words are on the screen already, so if it isn't here soon they mumble that line instead. */

/**
 * What the server's said about a line's recordings, in order, with a gap for any still being made.
 * `line` is where it comes in the chat, and one past the end for the last words.
 */
export type Voice = { line: number; coming: boolean; clips: (string | null)[] } | null;
export type Talk = GameView & { voice?: Voice };

export const SOON = 5000; // milliseconds he'll wait for his voice while it's being made. It's nearly always here in one or two
const NEXT = 6000; // and for his next sentence, because half a line's worse than a pause
const GAP = 0.22; // seconds between one sentence and the next
const LAST_LOUD = 1.7; // his last words have a brass band to beat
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

type Good = NonNullable<Voice>;
let latest: { code: string; voice: Good } | null = null;
const waiting = new Set<() => void>();
/** The server's news about the voice. It can come with the line, or a bit at a time after it. */
export function heard(code: string, voice: Voice | undefined) {
  if (!voice) return;
  latest = { code, voice };
  const on = speakers();
  if (on) for (const url of voice.clips) if (url) void fetched(url, on.audio).catch(() => {}); // a head start
  for (const look of [...waiting]) look();
}

/** One sentence's recording, as soon as it's here. Null if it isn't coming, or not soon enough. "end" if there isn't one. */
function sentence(code: string, line: number, at: number, audio: AudioContext, ms: number): Promise<AudioBuffer | null | "end"> {
  return new Promise((done) => {
    const settle = (x: AudioBuffer | null | "end") => { clearTimeout(timer); waiting.delete(look); done(x); };
    const timer = setTimeout(() => settle(null), ms);
    const look = () => {
      if (latest?.code !== code || latest.voice.line !== line) return;
      const { clips, coming } = latest.voice, url = clips[at];
      if (url) { waiting.delete(look); fetched(url, audio).then(settle, () => settle(null)); }
      else if (at >= clips.length) settle(at ? "end" : null);
      else if (!coming) settle(null);
    };
    waiting.add(look);
    look();
  });
}

/** Games where we've heard his real voice. After that he never mumbles: it sounds broken, and the words are there to read. */
const spoken = new Set<string>();

/** Says a line that's just turned up. Never while the microphone's open, or it'd hear them instead of you. */
export async function speak(game: Talk, line: number, text: string, mood: Mood, loud = 1): Promise<void> {
  const { code, person } = game, on = speakers();
  hush();
  if (isListening()) return;
  // With the sound off there's nothing to fetch, but the mouth still moves.
  // With no voice for this one, it's only there to read, so it takes as long as saying it would have.
  const instead = async () => { if (!spoken.has(code) || !on) await mumble(text, person, mood); else await new Promise((yes) => setTimeout(yes, saying(text) * 1000)); };
  if (!on || game.mode === "friend" || latest?.code !== code) return await instead();
  const { audio, out } = on;
  let stopped = false, stop = () => {};
  const { started, finished } = takeOver(() => { stopped = true; stop(); });
  const first = await sentence(code, line, 0, audio, SOON);
  if (stopped) return;
  if (isListening()) return finished();
  if (!first || first === "end") { finished(); return await instead(); }
  spoken.add(code);

  // Now he's started, he says as much as turns up, and doesn't change voice halfway.
  const fade = new GainNode(audio), node = new AnalyserNode(audio, { fftSize: 1024 }), mine = { node, data: new Float32Array(1024) };
  fade.connect(node).connect(out);
  const sources: AudioBufferSourceNode[] = [];
  let quit = () => {};
  const over = new Promise<void>((yes) => { quit = yes; });
  stop = () => {
    unmeter(mine);
    fade.gain.setTargetAtTime(0, audio.currentTime, 0.015);
    setTimeout(() => { for (const s of sources) s.stop(); node.disconnect(); }, 90);
    quit();
  };
  metered(mine);
  started();
  let at = audio.currentTime + 0.03;
  for (let n = 0, buffer: AudioBuffer | null | "end" = first; buffer && buffer !== "end" && !stopped; ) {
    const source = new AudioBufferSourceNode(audio, { buffer });
    source.connect(new GainNode(audio, { gain: evenOut(buffer.getChannelData(0)) * loud })).connect(fade);
    at = Math.max(at, audio.currentTime + 0.02);
    source.start(at);
    sources.push(source);
    at += buffer.duration + GAP;
    // Ask for the next one straight away, so it's lined up before this one ends.
    buffer = await Promise.race([sentence(code, line, ++n, audio, (at - audio.currentTime) * 1000 + NEXT), over.then(() => null)]);
  }
  if (!stopped) await Promise.race([over, new Promise((yes) => setTimeout(yes, (at - GAP - audio.currentTime) * 1000 + 60))]);
  finished();
}

/** Says each new line once. Give it the whole game each time it changes. `onSaid` hears which line it was once they've stopped, however that came about. */
export function useTheirVoice(game: Talk, onSaid?: (line: number) => void) {
  const { code, lines, voice } = game, count = lines.filter((l) => l.who === "them").length, said = useRef(0), tell = useRef(onSaid);
  tell.current = onSaid;
  useEffect(() => heard(code, voice), [code, voice]);
  useEffect(() => {
    if (count <= said.current) return;
    said.current = count;
    const at = lines.findLastIndex((l) => l.who === "them"), line = lines[at]!;
    void speak(game, at, line.text, line.mood ?? "warm").then(() => tell.current?.(at));
  }, [count]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** The last words, once the game's over. Being rumbled is already a line in the chat. */
export function useLastWords(game: Talk, live: boolean, text: string, mood: Mood) {
  const { code, lines, voice, ending } = game;
  useEffect(() => heard(code, voice), [code, voice]);
  useEffect(() => {
    if (!live || !ending) return;
    const timer = setTimeout(() => void speak(game, ending.how === "caught" ? lines.length - 1 : lines.length, text, mood, LAST_LOUD), HIS_TURN[ending.how]);
    return () => { clearTimeout(timer); hush(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
