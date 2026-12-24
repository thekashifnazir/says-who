import { useEffect, useMemo, useSyncExternalStore } from "react";
import { LINES, type Moment } from "../shared/lines";
import { readSetting, saveSetting } from "./keys";

/** One player for the whole app. Phones only let sound through after a tap, so the first tap wakes it up. */
const audio = typeof Audio === "undefined" ? null : new Audio();
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
let muted = readSetting("sound") === "off";
let talking = false;
let awake = false;
let last = "";
const watchers = new Set<() => void>();
const tell = () => { for (const w of watchers) w(); };
const watch = (w: () => void) => { watchers.add(w); return () => { watchers.delete(w); }; };
const setTalking = (now: boolean) => { if (talking !== now) { talking = now; tell(); } };

if (audio) {
  audio.onplaying = () => setTalking(audio.src !== SILENCE);
  audio.onended = audio.onpause = audio.onerror = () => setTalking(false);
  addEventListener("click", () => {
    if (awake) return;
    awake = true;
    if (audio.paused) { audio.src = SILENCE; audio.play().catch(() => { awake = false; }); }
  }, true);
}

/** Quiet, please: the microphone is about to open. */
export const hush = () => { if (audio && !audio.paused) audio.pause(); };

export const useMuted = () => useSyncExternalStore(watch, () => muted);
export const useTalking = () => useSyncExternalStore(watch, () => talking);
export function setMuted(off: boolean) {
  muted = off;
  saveSetting("sound", off ? "off" : "on");
  if (off) audio?.pause();
  tell();
}

function pick(moment: Moment, key: string) {
  let n = 0;
  for (const c of key + moment) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return n % LINES[moment].length;
}

/** What the internet says at this moment. Same key, same line, so a redraw never changes its mind. */
export function useLine(moment: Moment | null, key: string): string {
  const n = useMemo(() => (moment ? pick(moment, key) : 0), [moment, key]);
  useEffect(() => {
    if (!moment || !audio || muted) return;
    const id = `${key}:${moment}`;
    if (last === id) return;
    last = id;
    audio.src = `/voice/${moment}-${n + 1}.mp3`;
    audio.play().catch(() => setTalking(false)); // no tap yet: the words are on screen anyway
  }, [moment, key, n]);
  return moment ? LINES[moment][n] : "";
}
