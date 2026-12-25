import { useState, type ReactNode } from "react";
import { Cloud, Sound, type Mood } from "./Internet";
import { sayError } from "./types";

/** Pieces both the start and the game use. */

export const Frame = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <main className={`dare ${className}`}><header><p className="brand"><a className="plainlink" href="/" aria-label="Says Who? Home">Says Who?</a></p><Sound /></header>{children}</main>
);

/** One job at a time, and any trouble gets said out loud. */
export function useJob() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (job: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true); setError("");
    try { await job(); } catch (e) { setError(sayError(e)); }
    setBusy(false);
  };
  return { busy, run, setError, error: error && <p className="error" role="alert">{error}</p> };
}

/** Asked before anybody sees a word, and kept back till the end. */
export const SURE = [[60, "Fairly"], [80, "Very"], [95, "Certain"], [100, "Bet the house"]] as const;
export function Sure({ pick, onPick }: { pick: number; onPick: (n: number) => void }) {
  return (
    <fieldset className="sureness"><legend>How sure are you? <small>A secret, till we bring it up at the end.</small></legend>
      <div>{SURE.map(([n, label]) => <button key={n} type="button" className="btn" aria-pressed={pick === n} onClick={() => onPick(n)}>{label}<small>{n}%</small></button>)}</div>
    </fieldset>
  );
}

export const Drip = () => <svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H200V20C196 34 190 34 187 22C183 12 176 14 174 30C172 52 162 52 160 30C158 16 148 14 145 24C142 36 134 36 131 24C127 12 118 14 116 36C114 60 103 60 101 36C99 18 90 14 86 24C82 34 75 32 72 22C68 12 60 14 58 28C56 46 46 46 44 28C42 14 33 12 29 24C25 38 17 38 14 26C10 16 4 20 0 28Z" /></svg>;
export const Said = ({ side, who, what, gunged }: { side: "a" | "b"; who: string; what: string; gunged?: boolean }) => (
  <p className={`said1 ${side} ${gunged ? "gunged" : ""}`}><span>{who}</span><strong>{what}</strong>
    {gunged && <Drip />}
  </p>
);

/** It knows, and it isn't telling. */
export const Host = ({ mood, children }: { mood: Mood; children: string }) => <div className="internet host"><Cloud mood={mood} /><p className="bubble">{children}</p></div>;

/** The proof's in here. It shakes while it's still looking, and opens once. */
export function Envelope({ state }: { state: "looking" | "sealed" | "opening" }) {
  return (
    <div className={`envelope ${state}`} role="img" aria-label={state === "opening" ? "The envelope opens" : "A sealed envelope"}>
      <svg viewBox="0 0 300 200" aria-hidden="true">
        <path className="back" d="M6 40H294V194H6Z" />
        <rect className="page" x="30" y="50" width="240" height="135" />
        <path className="front" d="M6 40L150 138L294 40V194H6Z" />
        <path className="flap" d="M6 40H294L150 140Z" />
        <g className="seal"><circle cx="150" cy="124" r="33" /><text x="150" y="140">?</text></g>
      </svg>
    </div>
  );
}

/** The line, with whatever's come off it so far. The bars are all much the same, because even the length would be a clue. */
export function Blackout({ clue }: { clue: { words: (string | null)[]; site: string } }) {
  const hidden = clue.words.filter((w) => w === null).length;
  return (
    <figure className="clipping blackout">
      <blockquote aria-label={`${clue.words.map((w) => w ?? "blank").join(" ")}`}>{clue.words.map((w, i) => <span key={i} aria-hidden="true">{w === null ? <i style={{ width: `${2.2 + ((i * 7) % 5) * 0.35}em` }} /> : w === "…" ? w : <mark>{w}</mark>} </span>)}</blockquote>
      <figcaption><span>From <b>{clue.site}</b></span><span>{hidden} still hidden</span></figcaption>
    </figure>
  );
}

/** What the raises have turned up: real lines from real pages, newest first. */
export function Clues({ turned }: { turned: { text: string; site: string }[] }) {
  if (!turned.length) return null;
  const [now, ...before] = [...turned].reverse();
  return (
    <div className="clues">
      <p key={now!.text} aria-live="polite"><b>Clue {turned.length}:</b> “{now!.text}” <span>{now!.site}</span></p>
      {before.length > 0 && <details><summary>{before.length === 1 ? "The one before" : `The ${before.length} before`}</summary>{before.map((c) => <p key={c.text}>“{c.text}” <span>{c.site}</span></p>)}</details>}
    </div>
  );
}
