import { useEffect } from "react";
import { woken } from "./mumble";
import { pic } from "./pic";
import { isMuted, watch } from "./voice";

/**
 * Music, quietly, on the front page and with the results. Never while there's somebody at the door: they talk, and the
 * microphone's open. The sound button turns it off with everything else.
 */
export type Tune = "door" | "card";
/** Where each one goes round, in seconds. There's a bit of extra music either side, so the join lands wherever a browser thinks an MP3 begins. */
const ROUND: Record<Tune, [from: number, to: number]> = { door: [0.5, 26.21429], card: [0.5, 17.64796] };
/** They're recorded at -20 LUFS, and half of that's -26: under the knocks and the voices. */
const QUIET = 0.5, IN = 1, OUT = 0.4; // and seconds, for fading in and out

type Playing = { tune: Tune; source: AudioBufferSourceNode; fade: GainNode; duck: GainNode; began: number; at: number };
let want: Tune | null = null, playing: Playing | null = null;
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
  const { tune, source, fade, began, at } = playing, now = source.context.currentTime;
  playing = null;
  places.set(tune, placeAfter(tune, at, now - began));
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
  fade.gain.setValueAtTime(0, began); fade.gain.linearRampToValueAtTime(QUIET, began + IN);
  source.start(began, at);
  playing = { tune, source, fade, duck, began, at };
}
const look = () => void settle().catch(() => {}); // no tune's no loss

if (typeof document !== "undefined") {
  watch(look);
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
