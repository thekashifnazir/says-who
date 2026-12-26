import { useEffect } from "react";
import type { PersonId, Who } from "../shared/game";
import { isListening, whenListening } from "./listen";
import { isTalking, whenTalking, woken } from "./mumble";
import { readyNoises } from "./noises";
import { pic } from "./pic";
import { isMuted, watch } from "./voice";

/**
 * Music, quietly: on the front page, at the door and with the results. Everybody at the door has their own tune, and there's
 * a spare for when it's the same person twice running. It drops right down while they talk, stops dead while the microphone's
 * on, so it's never heard as words, and hurries a little at the end. The sound button turns it off with everything else.
 */
export type Tune = "door" | "card" | PersonId | "spare";
/** Where each one goes round, in seconds. There's a bit of extra music either side, so the join lands wherever a browser thinks an MP3 begins. */
const ROUND: Record<Tune, [from: number, to: number]> = { door: [0.5, 26.21429], card: [0.5, 17.64796], neighbour: [0.5, 18.27404], gym: [0.5, 17.05336], boss: [0.5, 19.68701], spare: [0.5, 34.77667] };
/** They're recorded at -20 LUFS, and half of that's -26: under the knocks and the voices. */
const QUIET = 0.5, AT_THE_DOOR = 0.4, IN = 1, OUT = 0.4; // and seconds, for fading in and out
const UNDER = 0.25; // 12 dB down again while they're talking
const HURRY = 1.07; // a bit faster, and a bit higher with it

type Playing = { tune: Tune; source: AudioBufferSourceNode; fade: GainNode; duck: GainNode; began: number; at: number; pace: number };
let want: Tune | null = null, hurried = false, playing: Playing | null = null;
const tunes = new Map<Tune, Promise<AudioBuffer>>(), places = new Map<Tune, number>(); // where each had got to

/** Everything else first. */
const spare = () => new Promise<void>((yes) => { if ("requestIdleCallback" in window) requestIdleCallback(() => yes(), { timeout: 4000 }); else setTimeout(yes, 1500); });
function fetched(tune: Tune, audio: AudioContext): Promise<AudioBuffer> {
  let had = tunes.get(tune);
  if (!had) {
    had = spare().then(() => fetch(pic(`/music/${tune}.mp3`))).then(async (r) => { if (!r.ok) throw new Error("No tune"); return await audio.decodeAudioData(await r.arrayBuffer()); });
    tunes.set(tune, had);
    had.catch(() => tunes.delete(tune));
  }
  return had;
}

/** Where a tune's got to after playing for a while from `at`. */
export function placeAfter(tune: Tune, at: number, seconds: number): number {
  const [from, to] = ROUND[tune], on = at + seconds;
  return on < to ? on : from + ((on - from) % (to - from));
}

function stop() {
  if (!playing) return;
  const { tune, source, fade, began, at, pace } = playing, now = source.context.currentTime;
  playing = null;
  places.set(tune, placeAfter(tune, at, (now - began) * pace));
  fade.gain.cancelScheduledValues(now); fade.gain.setValueAtTime(fade.gain.value, now); fade.gain.linearRampToValueAtTime(0, now + OUT);
  source.stop(now + OUT + 0.05);
}

/** Puts things right, whatever's just changed. */
async function settle() {
  const should = () => (want && !isMuted() && !document.hidden ? want : null), tune = should(), audio = woken();
  if (playing && playing.tune !== tune) stop();
  if (!tune || playing || !audio) return;
  const buffer = await fetched(tune, audio);
  if (playing || should() !== tune) return;
  const [loopStart, loopEnd] = ROUND[tune], at = places.get(tune) ?? loopStart, began = audio.currentTime;
  const source = new AudioBufferSourceNode(audio, { buffer, loop: true, loopStart, loopEnd }), fade = new GainNode(audio, { gain: 0 }), duck = new GainNode(audio);
  source.connect(fade).connect(duck).connect(audio.destination);
  fade.gain.setValueAtTime(0, began); fade.gain.linearRampToValueAtTime(tune === "door" || tune === "card" ? QUIET : AT_THE_DOOR, began + IN);
  source.start(began, at);
  playing = { tune, source, fade, duck, began, at, pace: 1 };
  hurry(); makeWay();
}
/** Down while they talk. Off, not just down, while you do. */
function makeWay() {
  if (!playing) return;
  const { gain } = playing.duck, now = playing.source.context.currentTime;
  gain.cancelScheduledValues(now); gain.setValueAtTime(gain.value, now);
  if (isListening()) gain.linearRampToValueAtTime(0, now + 0.05);
  else gain.linearRampToValueAtTime(isTalking() ? UNDER : 1, now + (isTalking() ? 0.12 : 0.6));
}
function hurry() {
  if (!playing) return;
  const { tune, source, began, at, pace } = playing, now = source.context.currentTime, next = hurried ? HURRY : 1;
  if (next === pace) return;
  Object.assign(playing, { at: placeAfter(tune, at, (now - began) * pace), began: now, pace: next });
  source.playbackRate.setTargetAtTime(next, now, 0.6);
}
const look = () => void settle().catch(() => {}); // no tune's no loss

if (typeof document !== "undefined") {
  watch(look);
  whenTalking(makeWay); whenListening(makeWay);
  document.addEventListener("visibilitychange", look);
  // The same tap that wakes the speakers. It takes them a moment.
  for (const tap of ["pointerup", "keydown"]) addEventListener(tap, () => { if (want && !playing) setTimeout(look, 250); }, true);
  // Out of the way of his knuckles.
  addEventListener("knock", () => {
    if (!playing) return;
    const { gain } = playing.duck, now = playing.source.context.currentTime;
    gain.cancelScheduledValues(now); gain.setTargetAtTime(0.3, now, 0.03); gain.setTargetAtTime(1, now + 0.45, 0.25);
  });
}

/** Which tune this page would like, if any. */
export function useMusic(tune: Tune | null) {
  useEffect(() => { want = tune; look(); return () => { want = null; look(); }; }, [tune]);
}

let last: { code: string; person: PersonId; tune: Tune } | null = null;
/** Their own tune, or the spare one if you've only just had it. The same all through a round. */
export function tuneFor(code: string, person: PersonId): Tune {
  if (last?.code !== code) last = { code, person, tune: last?.person === person && last.tune === person ? "spare" : person };
  return last.tune;
}

const AFTER = 6000; // if they never say a word, it starts anyway
/** For the round itself. Their first line comes first, then the music, and the noises for the ending get fetched. `rush` for the last few seconds. */
export function useRoundMusic(code: string, person: Who, rush: boolean) {
  useEffect(() => { hurried = rush; hurry(); return () => { hurried = false; }; }, [rush]);
  useEffect(() => {
    let spoke = isTalking(), going = false;
    const go = () => { if (going) return; going = true; clearTimeout(timer); forget(); readyNoises(); want = person === "guest" ? "spare" : tuneFor(code, person); look(); };
    const forget = whenTalking(() => { if (isTalking()) spoke = true; else if (spoke) go(); });
    const timer = setTimeout(go, AFTER);
    return () => { clearTimeout(timer); forget(); want = null; look(); };
  }, [code, person]);
}
