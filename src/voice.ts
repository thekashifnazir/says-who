import { useEffect, useSyncExternalStore } from "react";
import { read, save } from "./keys";

/** One player for the whole app. Phones only let sound through after a tap, so the first tap wakes it up. */
const audio = typeof Audio === "undefined" ? null : new Audio();
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
let muted = read("sound") === "off";
let talking = false;
let awake = false;
let last = "";
const watchers = new Set<() => void>();
const tell = () => { for (const w of watchers) w(); };
export const watch = (w: () => void) => { watchers.add(w); return () => { watchers.delete(w); }; };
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
export const isMuted = () => muted;
export const useTalking = () => useSyncExternalStore(watch, () => talking);
export function setMuted(off: boolean) {
  muted = off;
  save("sound", off ? "off" : "on");
  if (off) audio?.pause();
  tell();
}

/** One of Roxy's lines. Once each, however many times the screen redraws. */
export function useClip(url: string | null, id: string) {
  useEffect(() => {
    if (!url || !audio || muted || last === id) return;
    last = id;
    audio.src = url;
    audio.play().catch(() => setTalking(false));
  }, [url, id]);
}
