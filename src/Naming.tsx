import { useMutation } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { MID_WORD, type GameView } from "../shared/game";
import { playerKey } from "./keys";
import "./naming.css";

/** Working out who he is, with everything you've found out right where you say it. Only what's already on your notepad. */

/** "Starts with M" is a few small words and one big one. */
export function split(clue: string): [small: string, big: string, after: string] {
  const lead = /^(Starts with|Ends with|Sounds a bit like) (.+)$/.exec(clue);
  if (lead) return [lead[1]!.replace("a bit ", ""), lead[2]!, ""];
  const count = /^(\S+) (letters?|syllables?|vowels?)$/.exec(clue);
  return count ? ["", count[1]!, count[2]!] : ["", clue, ""];
}

const HOLDS = 1500; // milliseconds under his chin, before it drops
/** From his bubble to its place, in milliseconds. */
export const LANDS = 380 + HOLDS + 300;
/**
 * What you've found out, on a sticky note right over where you answer, from the first clue to the end. Each new one comes out of
 * his bubble, big, stays long enough to read just under his chin, and drops to its place. `aim` keeps the place till there's something to put in it.
 */
export function Note({ clues, heard, his = "his", aim, onGot, off = false, ready = false }: { clues: string[]; heard?: string | null; his?: string; aim?: string; /** With this there's an "I know his name!" button on it. */ onGot?: () => void; off?: boolean; /** They've heard the name itself. */ ready?: boolean }) {
  const all = heard ? [`${heard}?`] : clues.filter((c) => !clues.some((d) => d !== c && d.startsWith(c))); // "Starts with Dou" says everything "Starts with D" did, and the name itself says the lot
  const [had, setHad] = useState(all), home = useRef<HTMLDivElement>(null), fly = useRef<HTMLDivElement>(null), next = all.find((c) => !had.includes(c)), shown = all.filter((c) => had.includes(c));
  useEffect(() => {
    if (!next) return;
    let on = true;
    const land = () => { if (on) setHad((h) => [...h, next]); }, el = fly.current, to = home.current;
    void import("./studio/sfx").then(({ sfx }) => { if (on) sfx.clue(); }).catch(() => {});
    if (!el || !to || matchMedia("(prefers-reduced-motion: reduce)").matches) { land(); return () => { on = false; }; }
    const a = el.getBoundingClientRect(), out = document.querySelector(".play .bubble")?.getBoundingClientRect(), up = out ? out.bottom - a.top - a.height / 2 : -60;
    el.animate([{ transform: `translateY(${up}px) scale(0.2) rotate(-14deg)`, opacity: 0.4 }, { transform: "scale(1.12) rotate(3deg)", opacity: 1, offset: 0.7 }, { transform: "rotate(-2deg)" }], { duration: 380, easing: "ease-out", fill: "both" });
    const drop = setTimeout(() => {
      const from = el.getBoundingClientRect(), b = to.getBoundingClientRect();
      el.animate([{ transform: "rotate(-2deg)" }, { transform: `translate(${b.left + b.width / 2 - from.left - from.width / 2}px, ${b.top + b.height / 2 - from.top - from.height / 2}px) scale(0.55) rotate(-1deg)` }], { duration: 300, easing: "ease-in", fill: "forwards" }).onfinish = land;
    }, 380 + HOLDS), late = setTimeout(land, 380 + HOLDS + 900); // a page nobody's looking at doesn't animate
    return () => { on = false; clearTimeout(drop); clearTimeout(late); };
  }, [next]);
  const words = (clue: string) => { const [small, big, after] = clue.endsWith("?") ? ["You heard", clue, ""] : split(clue); return <>{small && <small>{small} </small>}<b className={big.length > 7 ? "long" : ""}>{big}</b>{after && <small> {after}</small>}</>; };
  return (
    <div className="home">
      <div ref={home} className={`note n${Math.min(4, shown.length)} ${shown.length ? "" : aim ? "aim" : "bare"} ${onGot ? "can" : ""}`}>
        {shown.length > 0 ? <ul aria-label="Your clues">{shown.map((c) => <li key={c}>{words(c)}</li>)}</ul> : aim && <p>{aim}</p>}
        {onGot && <button type="button" className={`know pop ${ready ? "ready" : ""}`} disabled={off} onMouseDown={(e) => e.preventDefault()} onClick={onGot}>I know {his} name!</button>}
      </div>
      {next && <div className="flying" aria-hidden="true"><div ref={fly} className="note"><p>{words(next)}</p></div></div>}
      <p className="sr" role="status">{next ? `A clue. ${next}.` : ""}</p>
    </div>
  );
}

const RECENT = 3000; // milliseconds since the last key
/**
 * Tells the server if you're halfway through saying it as the time runs out, so it can give you a moment more. Gives back what the
 * box should go by: it sends whatever's there just before the end, but not while you're still going, till you've had your moment.
 */
export function useStillGoing(game: GameView, left: number, listening: boolean, stirs: number): number | undefined {
  const tell = useMutation(api.games.stillGoing), stirred = useRef(-RECENT), sent = useRef(0), count = useRef(stirs);
  if (count.current !== stirs) { count.current = stirs; stirred.current = performance.now(); }
  const here = game.phase === "introduce" && game.role === "you", going = listening || performance.now() - stirred.current < RECENT, { code, grace } = game;
  useEffect(() => {
    if (!here || grace || left > 4 || !going || performance.now() - sent.current < 700) return;
    sent.current = performance.now();
    void tell({ code, key: playerKey() }).catch(() => {}); // then it just ends when it ends
  }, [here, grace, left, going, stirs]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!here) return undefined;
  if (going && !grace) return MID_WORD;
  return grace && listening && left <= 2 ? 1 : left; // it takes a moment to turn the last of what you said into words
}
