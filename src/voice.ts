import { useSyncExternalStore } from "react";
import { read, save } from "./keys";

/** The sound switch. One for the whole app, and it's remembered. */
let muted = read("sound") === "off";
const watchers = new Set<() => void>();
export const watch = (w: () => void) => { watchers.add(w); return () => { watchers.delete(w); }; };
export const isMuted = () => muted;
export const useMuted = () => useSyncExternalStore(watch, isMuted, isMuted);
export function setMuted(off: boolean) {
  muted = off;
  save("sound", off ? "off" : "on");
  for (const w of watchers) w();
}
