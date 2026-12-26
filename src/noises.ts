import { useEffect } from "react";
import type { Ending } from "../shared/game";
import { isTalking, lid, whenTalking, woken } from "./mumble";
import { pic } from "./pic";
import { isMuted, watch } from "./voice";

/**
 * How a round ends, out loud: party poppers, brass and a small crowd, or gunge, or a door, or one cricket. Made with
 * ElevenLabs. They're twice as loud as he is, and get out of his way when he speaks. More with lots of time to spare.
 */
const NAMES = ["win", "more", "splat", "slam", "cricket"] as const;
export type Noise = (typeof NAMES)[number];
/** When his last words start, in milliseconds. The noise goes first, then him, over what's left of it. */
export const HIS_TURN: Record<Ending, number> = { right: 900, wrong: 0, caught: 0, silent: 1200 };
const PLENTY = 45, MORE_AT = 1000; // seconds left over, and when the second lot of poppers goes off
const LOW = 0.28; // 11 dB down while he's talking

const got = new Map<Noise, AudioBuffer>(), asked = new Set<Noise>(), on = new Set<{ source: AudioBufferSourceNode; duck: GainNode }>();
/** Fetches them ahead, because an ending can't wait. About 170 KB, and only once somebody's playing. */
export function readyNoises() {
  const audio = woken();
  if (!audio) return;
  for (const name of NAMES) {
    if (asked.has(name)) continue;
    asked.add(name);
    fetch(pic(`/noises/${name}.mp3`)).then(async (r) => { if (!r.ok) throw new Error("No noise"); got.set(name, await audio.decodeAudioData(await r.arrayBuffer())); }).catch(() => asked.delete(name));
  }
}

/** Makes the noise. False if it isn't here, so something else can. */
export function noise(name: Noise): boolean {
  const audio = woken(), buffer = got.get(name);
  if (!audio || !buffer || isMuted()) return false;
  const source = new AudioBufferSourceNode(audio, { buffer }), duck = new GainNode(audio, { gain: isTalking() ? LOW : 1 }), playing = { source, duck };
  source.connect(duck).connect(lid(audio));
  source.onended = () => { on.delete(playing); duck.disconnect(); };
  on.add(playing);
  source.start();
  return true;
}
const hushNoises = () => { for (const { source } of on) source.stop(); };

if (typeof document !== "undefined") {
  whenTalking(() => { for (const { source, duck } of on) duck.gain.setTargetAtTime(isTalking() ? LOW : 1, source.context.currentTime, isTalking() ? 0.05 : 0.2); });
  watch(() => { if (isMuted()) hushNoises(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) hushNoises(); });
}

/** The win and the silence. The gunge and the door make their own noise when they land (studio/sfx.ts). `spare`: seconds they had left. */
export function useEnding(how: Ending, live: boolean, spare: number | undefined) {
  useEffect(() => {
    if (!live) return;
    if (how === "right") noise("win"); else if (how === "silent") noise("cricket");
    return hushNoises;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const plenty = live && how === "right" && (spare ?? 0) >= PLENTY;
  useEffect(() => {
    if (!plenty) return;
    const timer = setTimeout(() => noise("more"), MORE_AT);
    return () => clearTimeout(timer);
  }, [plenty]);
}
