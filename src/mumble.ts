import { useSyncExternalStore } from "react";
import type { Mood, Speaker } from "../shared/game";
import { isMuted, watch } from "./voice";

/** The speakers, and the mumble: a made-up one that follows the words without saying any of them. It stands in when their real voice (speak.ts) can't come. */

type Start = "stop" | "hum" | "hiss" | "glide";
export type Beat = { vowel: Vowel; start: Start; loud: number; /** Goes up at the end, like a question. */ rises: boolean; /** Ends a word. */ last: boolean; /** Quiet afterwards, in beats. */ rest: number };

// Where the mouth is. Three peaks each, rounded off so nobody hears a real word.
const VOWELS = { ah: [690, 1130, 2450], eh: [540, 1620, 2500], ee: [330, 1980, 2700], oh: [480, 900, 2400], oo: [350, 820, 2250], uh: [590, 1230, 2400] } as const;
type Vowel = keyof typeof VOWELS;
const SPELT: [RegExp, Vowel][] = [[/oo|ou|ew|u[ei]/, "oo"], [/ee|ea|ie|y$|^i$/, "ee"], [/a/, "ah"], [/o/, "oh"], [/e/, "eh"], [/i|y/, "ee"], [/u/, "uh"]];

/** Splits words into beats: one for each time the mouth opens. */
export function beats(text: string): Beat[] {
  const out: Beat[] = [];
  const words = text.replace(/[’']/g, "").match(/[\p{L}\p{N}]+[^\p{L}\p{N}]*/gu) ?? [];
  words.forEach((whole) => {
    const word = /^[\p{L}\p{N}]+/u.exec(whole)![0], after = whole.slice(word.length);
    const shout = word.length > 1 && word === word.toUpperCase() && /\p{L}/u.test(word);
    const plain = word.toLowerCase().replace(/[^aeiouy]e$/, (x) => x[0]!); // a silent e
    const parts = plain.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy]+$)?/g) ?? [plain];
    const rest = /[.!?…]/.test(after) ? 1.5 : /[,;:]|\s[–-]\s/.test(after) ? 0.9 : 0;
    parts.forEach((part, i) => {
      const first = part[0] ?? "";
      const last = i === parts.length - 1;
      out.push({
        vowel: SPELT.find(([has]) => has.test(part))?.[1] ?? "uh",
        start: /[pbtdkgcqj]/.test(first) ? "stop" : /[mn]/.test(first) ? "hum" : /[sfzhvx]/.test(first) ? "hiss" : "glide",
        loud: shout ? 1.5 : i === 0 && word.length > 3 ? 1.15 : word.length < 4 ? 0.82 : 0.92,
        rises: after.includes("?") && (last || parts.length < 3), last, rest: last ? rest : 0,
      });
    });
  });
  return out;
}

/** pitch: in Hz. range: how far it wanders, in semitones. pace: seconds a beat. gap: the part of each beat that's silent. bounce: each beat jumps up then drops. */
type Voice = { pitch: number; range: number; pace: number; gap: number; bounce: number; size: number; wobble: number };
/** Whoever's talking. The phone's never told which voice somebody you made up has got, so they all mumble the same. */
export type Talker = Speaker | "guest";
const VOICES: Record<Talker, Voice> = {
  guest: { pitch: 170, range: 3.8, pace: 0.18, gap: 0.16, bounce: 1.1, size: 1.02, wobble: 0.2 },
  partner: { pitch: 212, range: 4.2, pace: 0.165, gap: 0.14, bounce: 1.4, size: 1.04, wobble: 0.2 },
  neighbour: { pitch: 148, range: 3.6, pace: 0.19, gap: 0.12, bounce: 0.8, size: 1, wobble: 0.25 },
  gym: { pitch: 96, range: 2.6, pace: 0.18, gap: 0.34, bounce: 2.6, size: 0.88, wobble: 0.1 },
  boss: { pitch: 188, range: 1.6, pace: 0.2, gap: 0.04, bounce: -0.7, size: 1.12, wobble: 0.15 },
};
type Feeling = { up: number; range: number; pace: number; loud: number; /** Where a sentence ends up, in semitones. */ ends: number };
const FEELINGS: Record<Mood, Feeling> = {
  warm: { up: 0, range: 1, pace: 1, loud: 1, ends: -2 },
  chatty: { up: 0.8, range: 1.25, pace: 0.92, loud: 1, ends: -1 },
  proud: { up: 1.2, range: 1.2, pace: 1.05, loud: 1.1, ends: 1 },
  puzzled: { up: 0.6, range: 0.9, pace: 1.12, loud: 0.92, ends: 2.5 },
  suspicious: { up: -2, range: 0.5, pace: 1.18, loud: 0.85, ends: -1.5 },
  hurt: { up: -1.2, range: 0.6, pace: 1.22, loud: 0.78, ends: -4 },
  delighted: { up: 3.5, range: 1.6, pace: 0.9, loud: 1.12, ends: 2 },
};

export type Note = { at: number; length: number; from: number; to: number; vowel: readonly number[]; start: Start; loud: number };
const LONGEST = 7; // seconds. There's a clock running, so a long story gets told faster.

/** The whole line as notes, worked out before a sound is made. The same words always come out the same. */
export function score(text: string, person: Talker, mood: Mood): { notes: Note[]; seconds: number } {
  const v = VOICES[person], f = FEELINGS[mood], list = beats(text);
  let seed = 7;
  for (const c of text) seed = (seed * 31 + c.codePointAt(0)!) >>> 0;
  const any = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  const total = list.reduce((sum, b) => sum + 1 + b.rest, 0) * v.pace * f.pace;
  const pace = v.pace * f.pace * Math.min(1, LONGEST / (total || 1));
  let at = 0, tune = 0, since = 0;
  const notes = list.map((b, i): Note => {
    const left = list.slice(i).findIndex((x) => x.rest > 1); // beats till the sentence ends
    const ending = left >= 0 && left < 3 ? (3 - left) / 3 : i >= list.length - 3 ? 1 - (list.length - 1 - i) / 3 : 0;
    // It wanders, but always drifts home, so it's a tune and not a siren.
    tune = tune * 0.55 + (any() - 0.5) * 2 * v.range * f.range;
    const asks = b.rises ? 4.5 : 0;
    const high = f.up + tune + Math.max(0, 1.2 - since * 0.25) + (b.loud > 1.4 ? 3 : b.loud > 1.1 ? 1 : 0) + ending * (asks || f.ends);
    const length = pace * (0.86 + any() * 0.28) * (b.loud > 1.1 ? 1.14 : 1) * (b.rest ? 1.3 : 1);
    const hz = (semis: number) => v.pitch * 2 ** (semis / 12);
    const note = { at, length: length * (1 - v.gap * (b.last ? 1 : 0.5)), from: hz(high + v.bounce), to: hz(high - v.bounce * 0.6 + (asks ? 3.5 : 0)), vowel: VOWELS[b.vowel].map((x) => x * v.size), start: b.start, loud: b.loud * f.loud };
    at += length + b.rest * pace;
    since = b.rest > 1 ? 0 : since + 1;
    return note;
  });
  const end = notes.at(-1);
  return { notes, seconds: end ? end.at + end.length + 0.12 : 0 };
}

/** Plays the notes into anything that takes sound, so it can be checked without speakers. */
export function perform(audio: BaseAudioContext, out: AudioNode, person: Talker, notes: Note[], begin: number): () => void {
  const v = VOICES[person], end = begin + (notes.at(-1) ? notes.at(-1)!.at + notes.at(-1)!.length : 0) + 0.12;
  // A soft buzz, like lips on a trombone. Each step up is quieter than the last.
  const steps = new Float32Array(26).map((_, n) => (n ? 1 / n ** 1.25 : 0));
  const buzz = new OscillatorNode(audio, { type: "custom", periodicWave: audio.createPeriodicWave(new Float32Array(26), steps), frequency: notes[0]?.from ?? v.pitch });
  const wobble = new OscillatorNode(audio, { frequency: 5.3 }), deep = new GainNode(audio, { gain: v.wobble * 60 });
  wobble.connect(deep).connect(buzz.detune);
  const mouth = new GainNode(audio, { gain: 0 });
  const lid = new BiquadFilterNode(audio, { type: "lowpass", frequency: 500, Q: 0.4 });
  buzz.connect(mouth);
  const peaks = [1, 0.65, 0.15].map((gain, i) => {
    const peak = new BiquadFilterNode(audio, { type: "bandpass", Q: [3.2, 5, 6][i]!, frequency: notes[0]?.vowel[i] ?? 600 });
    mouth.connect(peak).connect(new GainNode(audio, { gain })).connect(lid);
    return peak;
  });
  mouth.connect(new BiquadFilterNode(audio, { type: "lowpass", frequency: 260 })).connect(new GainNode(audio, { gain: 0.5 })).connect(lid); // the chest
  const breath = new AudioBufferSourceNode(audio, { buffer: hiss(audio), loop: true });
  const puff = new GainNode(audio, { gain: 0 });
  breath.connect(new BiquadFilterNode(audio, { type: "bandpass", frequency: 2600, Q: 0.7 })).connect(puff).connect(out);
  lid.connect(out);

  for (const n of notes) {
    const t = begin + n.at, stop = t + n.length, open = n.start === "stop" ? 0.018 : n.start === "hum" ? 0.05 : 0.035;
    const strong = 0.62 * n.loud;
    buzz.frequency.setTargetAtTime(n.from, t, 0.018);
    buzz.frequency.setTargetAtTime(n.to, t + n.length * 0.4, n.length * 0.3);
    peaks.forEach((p, i) => p.frequency.setTargetAtTime(n.vowel[i]!, t, 0.03));
    mouth.gain.setTargetAtTime(strong, t + (n.start === "hiss" ? 0.03 : 0), open / 1.6);
    mouth.gain.setTargetAtTime(strong * 0.75, t + n.length * 0.4, n.length * 0.3);
    mouth.gain.setTargetAtTime(0.0001, stop - 0.03, 0.022);
    // The wah: shut, open, half shut.
    lid.frequency.setTargetAtTime(n.start === "hum" ? 420 : 900, t - 0.01, 0.01);
    lid.frequency.setTargetAtTime(1500 + 1100 * n.loud, t + open, 0.03);
    lid.frequency.setTargetAtTime(700, t + n.length * 0.65, n.length * 0.2);
    if (n.start === "hiss" || n.start === "stop") {
      puff.gain.setTargetAtTime(n.start === "hiss" ? 0.02 : 0.014, t, 0.006);
      puff.gain.setTargetAtTime(0, t + (n.start === "hiss" ? 0.045 : 0.012), 0.012);
    }
  }
  for (const s of [buzz, wobble, breath]) { s.start(begin); s.stop(end); }
  return () => { for (const s of [buzz, wobble, breath]) s.stop(); };
}

const hisses = new WeakMap<BaseAudioContext, AudioBuffer>();
function hiss(audio: BaseAudioContext): AudioBuffer {
  const had = hisses.get(audio);
  if (had) return had;
  const made = audio.createBuffer(1, audio.sampleRate / 2, audio.sampleRate);
  const data = made.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  hisses.set(audio, made);
  return made;
}

export const VOLUME = 0.55;
const hubs = new WeakMap<BaseAudioContext, AudioNode>();
/** The last stop before the speakers, for voices and noises, so the clip (clip.ts) can hear what you do. The music goes round it, and the microphone's nowhere near it. */
export function hub(audio: BaseAudioContext): AudioNode {
  let had = hubs.get(audio);
  if (!had) { had = new GainNode(audio); had.connect(audio.destination); hubs.set(audio, had); }
  return had;
}
const lids = new WeakMap<BaseAudioContext, AudioNode>();
/** Where him and a brass band meet. Both at once would crackle, so nothing gets past this any louder than a phone can play. */
export function lid(audio: BaseAudioContext): AudioNode {
  let had = lids.get(audio);
  if (!had) {
    had = new DynamicsCompressorNode(audio, { threshold: -4, knee: 0, ratio: 20, attack: 0.001, release: 0.08 });
    had.connect(new GainNode(audio, { gain: 0.74 })).connect(hub(audio)); // browsers turn everything up a bit after squashing it
    lids.set(audio, had);
  }
  return had;
}
/** Turns down anything that jumps out. */
export function speaker(audio: BaseAudioContext): GainNode {
  const knob = new GainNode(audio, { gain: VOLUME });
  knob.connect(new DynamicsCompressorNode(audio, { threshold: -16, knee: 10, ratio: 5, attack: 0.004, release: 0.12 })).connect(lid(audio));
  return knob;
}

// Phones only let sound through after a tap, so the first tap wakes it up. Later taps wake it again if the phone's put it to sleep.
let audio: AudioContext | null = null;
let out: GainNode | null = null;
const wake = () => {
  if (!audio) { audio = new AudioContext(); out = speaker(audio); level(); }
  if (audio.state !== "running") void audio.resume().catch(() => {});
};
const level = () => { if (audio && out) out.gain.setTargetAtTime(isMuted() ? 0 : VOLUME, audio.currentTime, 0.015); };
if (typeof document !== "undefined") {
  for (const tap of ["pointerup", "click", "keydown"]) addEventListener(tap, wake, true);
  watch(level);
}

/** The sound, if a tap's woken it up and it's switched on. */
export const speakers = () => (audio?.state === "running" && out && !isMuted() ? { audio, out } : null);

/** The sound, switched on or not, for the music to look after itself. */
export const woken = () => (audio?.state === "running" ? audio : null);

let talking = false;
let stopNow: (() => void) | null = null;
const watchers = new Set<() => void>();
/** Whose turn it is. Your partner's talking doesn't move his mouth. */
let who: Talker = "neighbour";
const setTalking = (now: boolean, by: Talker = who) => { if (talking !== now || who !== by) { talking = now; who = by; for (const w of watchers) w(); } };
export const partnerTalks = () => talking && who === "partner";

/** For anything that has to get out of their way. */
export const isTalking = () => talking;
export const whenTalking = (w: () => void) => { watchers.add(w); return () => { watchers.delete(w); }; };

/** Says it, near enough. Finishes when they do. With the sound off the mouth still moves. */
export function mumble(text: string, person: Talker, mood: Mood): Promise<void> {
  hush();
  const { notes, seconds } = score(text, person, mood);
  if (!notes.length) return Promise.resolve();
  return new Promise((done) => {
    let quiet = () => {};
    if (audio?.state === "running" && out) {
      const fade = new GainNode(audio), now = audio;
      fade.connect(out);
      const stop = perform(audio, fade, person, notes, audio.currentTime + 0.04);
      quiet = () => { fade.gain.setTargetAtTime(0, now.currentTime, 0.015); setTimeout(() => { stop(); fade.disconnect(); }, 90); };
    }
    const timer = setTimeout(() => stopNow?.(), seconds * 1000);
    stopNow = () => { clearTimeout(timer); stopNow = null; quiet(); setTalking(false); done(); };
    setTalking(true, person);
  });
}

/** For another way of talking: it takes over the mouth, and says how to stop it. Gives back what to call when it's finished. */
export function takeOver(stop: () => void, person: Talker = "neighbour"): { started: () => void; finished: () => void } {
  hush();
  const mine = () => { stopNow = null; stop(); setTalking(false); };
  stopNow = mine;
  return { started: () => { if (stopNow === mine) setTalking(true, person); }, finished: () => { if (stopNow === mine) mine(); } };
}

type Meter = { node: AnalyserNode; data: Float32Array<ArrayBuffer> };
let meter: Meter | null = null;
export const metered = (now: Meter) => { meter = now; };
export const unmeter = (old: Meter) => { if (meter === old) meter = null; };
/** How wide their mouth should be, from 0 to 1, from what's coming out of the speakers. Null if it's only a mumble. */
export function mouth(): number | null {
  if (!meter || who === "partner") return null;
  meter.node.getFloatTimeDomainData(meter.data);
  let sum = 0;
  for (const x of meter.data) sum += x * x;
  return Math.min(1, Math.sqrt(sum / meter.data.length) * 5.5);
}

/** Quiet, please. */
export const hush = () => stopNow?.();

/** True while they're talking, so the mouth knows when to move. */
export const useMumbling = () => useSyncExternalStore((w) => { watchers.add(w); return () => { watchers.delete(w); }; }, () => talking && who !== "partner", () => false);
