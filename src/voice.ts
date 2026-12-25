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
  saveSetting("sound", off ? "off" : "on");
  if (off) audio?.pause();
  tell();
}

const said = new Map<string, number>(); // which line each moment got, so a redraw never changes its mind
const heard = new Map<Moment, number[]>();

/** Any line you haven't heard yet. Once you've heard them all it starts again, but never with the same one twice running. */
export function pick(moment: Moment, key: string): number {
  const id = `${key}:${moment}`;
  const before = said.get(id);
  if (before !== undefined) return before;
  const all = LINES[moment].map((_, i) => i);
  let past = heard.get(moment) ?? [];
  if (past.length >= all.length) past = past.slice(-1);
  const fresh = all.filter((i) => !past.includes(i));
  const n = fresh[Math.floor(Math.random() * fresh.length)] ?? 0;
  heard.set(moment, [...past, n]);
  said.set(id, n);
  return n;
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

/** What the internet says at this moment. Same key, same line. */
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
