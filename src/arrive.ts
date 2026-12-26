import { useEffect, useRef, useState } from "react";
import { read, save } from "./keys";

/** Nothing's on the screen till it's needed, and then things turn up one at a time, so they're seen coming. */

export const GAP = 900, /** For anybody new: long enough to take in the last one first. In milliseconds. */ GENTLY = 3500;

/** What's here now, and how long till the next can come. The first that's wanted goes first. Leaving never has to wait. */
export function turn<T extends string>(here: readonly T[], wanted: readonly T[], since: number, gap: number): { here: T[]; wait: number | null } {
  const still = here.filter((t) => wanted.includes(t)), next = wanted.find((t) => !still.includes(t));
  if (!next) return { here: still, wait: null };
  return since >= gap ? { here: [...still, next], wait: null } : { here: still, wait: gap - since };
}

export type Turns<T extends string> = { has: (thing: T) => boolean; /** Has it been long enough for something else? */ free: () => boolean; /** Something's just turned up by itself, or will have in this many milliseconds. */ took: (lands?: number) => void };
export function useArrivals<T extends string>(wants: readonly (readonly [T, boolean])[], gap: number): Turns<T> {
  const last = useRef<number>(undefined), [here, setHere] = useState<T[]>([]), [, tick] = useState(0), wanted = wants.filter(([, want]) => want).map(([t]) => t);
  last.current ??= performance.now();
  useEffect(() => {
    const now = performance.now(), { here: next, wait } = turn(here, wanted, now - last.current!, gap);
    if (next.join() !== here.join()) { if (next.some((t) => !here.includes(t))) last.current = now; setHere(next); }
    if (wait === null) return;
    const t = setTimeout(() => tick((n) => n + 1), wait + 20);
    return () => clearTimeout(t);
  }); // it's cheap, and the clock's ticking anyway
  return { has: (t) => here.includes(t) && wanted.includes(t), free: () => performance.now() - last.current! >= gap, took: (lands = 0) => { last.current = performance.now() + lands; } };
}

/** The first two rounds in this browser, whoever's at the door. */
export function isGreen(code: string): boolean {
  let had: string[] = [];
  try { const kept = JSON.parse(read("rounds") ?? "[]") as unknown; if (Array.isArray(kept)) had = kept.filter((c) => typeof c === "string"); } catch { /* somebody's been fiddling. Start again */ }
  if (had.includes(code)) return true;
  if (had.length >= 2) return false;
  save("rounds", JSON.stringify([...had, code]));
  return true;
}

/** One short line the first time something happens, and never again. */
export const TIPS = { clue: "A clue! Get a few more.", brows: "Three and you’re out. Chat to lose one.", calm: "Good. Now ask {him} something.", know: "Know it? Press this.", name: "Hold the button and say {his} name." } as const;
export type Tip = keyof typeof TIPS;
const told = (tip: Tip) => Boolean(read(`told ${tip}`));
const READS = 5000; // milliseconds
/** Whichever tip's due. It only counts as told once it's really been on the screen, so call `seen` when it is. */
export function useTip(now: { clues: number; suspicion: number; know: boolean; name: boolean }): { tip: Tip | null; seen: () => void } {
  const was = useRef(now), [due, setDue] = useState<Tip[]>([]), timer = useRef(0);
  useEffect(() => {
    const before = was.current, add: Tip[] = [];
    was.current = now;
    if (now.clues > before.clues && now.clues === 1) add.push("clue");
    if (now.suspicion > before.suspicion) add.push("brows");
    if (now.suspicion < before.suspicion) add.push("calm");
    if (now.know && now.clues > 1) add.push("know");
    if (now.name) add.push("name");
    const fresh = add.filter((t) => !told(t) && !due.includes(t));
    // What's just happened comes before anything still waiting, and once it's time for the name nothing else matters.
    if (fresh.length) setDue(fresh.includes("name") ? ["name"] : timer.current ? [due[0]!, ...fresh, ...due.slice(1)] : [...fresh, ...due]);
  }, [now.clues, now.suspicion, now.know, now.name]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearTimeout(timer.current), []);
  const tip = due[0] ?? null;
  const seen = () => {
    if (!tip || told(tip)) return;
    save(`told ${tip}`, "yes"); clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { timer.current = 0; setDue((d) => d.filter((t) => t !== tip)); }, READS);
  };
  return { tip, seen };
}

const COUNTS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
/** Which of his words gave it away: "a big K" for "Starts with K". */
export function gave(text: string, clue: string): [from: number, to: number] | null {
  const safe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const find = (re: RegExp): [number, number] | null => { const m = [...text.matchAll(re)].at(-1); return m ? [m.index, m.index + m[0].length] : null; };
  const [, big = ""] = /^(?:Starts with|Ends with|Sounds a bit like) (.+)$/.exec(clue) ?? [], [, n, of = ""] = /^(\S+) (letters?|syllables?|vowels?)$/i.exec(clue) ?? [];
  if (big) return find(new RegExp(`(?<![\\p{L}'’])(?:an? )?(?:big |little |capital )?${safe(big)}(?![\\p{L}'’])`, big.length > 1 ? "giu" : "gu"));
  if (n) return find(new RegExp(`\\b(?:${safe(n)}|${COUNTS[Number(n)] ?? safe(n)})(?: ${of.replace(/s$/, "")}s?)?\\b`, "gi"));
  return find(new RegExp(`(?<!\\p{L})${safe(clue)}(?!\\p{L})`, "giu"));
}
