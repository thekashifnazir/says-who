import { useMemo } from "react";
import { hookFor, TIPS } from "../shared/remember";
import { read, save } from "./keys";
import "./clip.css";

type Had = { code: string; n: number };
/** A different tip each game, and the same one if you come back to it. */
export function tipFor(code: string): string {
  let had: Had | null = null;
  try { const kept = JSON.parse(read("tip") ?? "null") as Had | null; if (kept && Number.isInteger(kept.n)) had = kept; } catch { /* somebody's been fiddling. Start again */ }
  const n = had?.code === code ? had.n : ((had?.n ?? -1) + 1) % TIPS.length;
  if (had?.code !== code) save("tip", JSON.stringify({ code, n }));
  return TIPS[n] ?? TIPS[0];
}

export function Remember({ code, name }: { code: string; name: string }) {
  const hook = hookFor(name), tip = useMemo(() => tipFor(code), [code]);
  return hook && <section className="remember"><p><b>{name}?</b> {hook}</p><small>{tip}</small></section>;
}
