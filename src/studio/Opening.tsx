import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { OPENER } from "../../shared/opener";
import { useLine, useTalking } from "../voice";
import type { Slots } from "./arrange";
import type { Beat, Side } from "./layout";
import type { Studio as Room } from "./scene";
import { sfx } from "./sfx";
import { calm, Studio } from "./Studio";

/** Upright screens, the same test the camera uses. */
const upright = window.matchMedia("(max-aspect-ratio: 104/100)");
const useUpright = () => useSyncExternalStore((f) => { upright.addEventListener("change", f); return () => upright.removeEventListener("change", f); }, () => upright.matches);

/** The first screen: the host asks, you answer, the room reacts, the proof drops in. */
export function Opening({ top, ways }: { top: ReactNode; ways: ReactNode }) {
  const slots = useRef<Slots>({}), room = useRef<Room | null>(null), page = useRef<HTMLElement | null>(null), first = useRef<HTMLButtonElement | null>(null);
  const [side, setSide] = useState<Side | null>(null);
  const [beat, setBeat] = useState<Beat>("ask");
  const [go, setGo] = useState(0);
  const right = side === OPENER.right, { proof } = OPENER;
  const told = side !== null && beat !== "ask" && beat !== "lock";
  const line = useLine(told ? (right ? "soloright" : "solowrong") : null, `opening-${go}`);

  // With no sound, the host still mouths its line.
  const talking = useTalking();
  const [mime, setMime] = useState(false);
  const saying = beat === "ask" ? "ask" : told ? line : "";
  useEffect(() => {
    if (!saying) return;
    setMime(true);
    const t = setTimeout(() => setMime(false), 2300);
    return () => { clearTimeout(t); setMime(false); };
  }, [saying, go]);

  useEffect(() => {
    if (!side) return;
    const good = side === OPENER.right;
    if (calm()) { setBeat("proof"); return; }
    setBeat("lock"); sfx.lock();
    const a = setTimeout(() => { setBeat(good ? "right" : "wrong"); if (good) sfx.right(); else sfx.wrong(); }, 950);
    const b = setTimeout(() => { setBeat("proof"); sfx.proof(); }, good ? 2900 : 3500);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [side]);
  useEffect(() => {
    if (beat !== "proof") return;
    const t = setTimeout(() => page.current?.focus({ preventScroll: true }), calm() ? 60 : 500); // once the board is in view
    return () => clearTimeout(t);
  }, [beat]);

  const answer = (s: Side) => { room.current?.buzz(s); setSide(s); };
  const again = () => { setSide(null); setBeat("ask"); setGo((n) => n + 1); requestAnimationFrame(() => first.current?.focus({ preventScroll: true })); };
  const tall = useUpright();
  // On a phone the podiums end up behind the buttons, so the answers sit above those instead.
  const button = (s: Side) => (
    <button ref={(el) => { if (!tall) slots.current[s === "a" ? "plateA" : "plateB"] = el; if (s === "a") first.current = el; }} className={`${tall ? "btn" : "plate"} ${s} ${side === s ? "picked" : ""}`} aria-pressed={side === s} disabled={side !== null} onClick={() => answer(s)}>{OPENER[s]}</button>
  );

  const answers = <div className="answers" role="group" aria-labelledby={side ? undefined : "opener"} aria-label={side ? OPENER.question : undefined}>{button("a")}{button("b")}</div>;

  return (
    <Studio mode="home" beat={beat} hostTalking={talking || mime} hostLook={beat === "proof" ? (right ? "cross" : "pleased") : null} gunge={told && !right ? "b" : ""} slots={slots} room={room}>
      {top}
      <div className="sign" ref={(el) => { slots.current.headline = el; }}>
        <h1>Win the argument. <span>With proof.</span></h1>
        <p>Send them a link. The exact line that proves who’s right opens on both your phones.</p>
      </div>
      <p className="yell a" aria-hidden="true" data-on="false" ref={(el) => { slots.current.sayA = el; }}>Sharks! Obviously.</p>
      <p className="yell b" aria-hidden="true" data-on="false" ref={(el) => { slots.current.sayB = el; }}>Trees! Everyone knows that.</p>
      <div className={`hostsays ${told ? "told" : ""}`} ref={(el) => { slots.current.bubble = el; }} aria-live="polite">
        {beat === "lock" ? <p>Let me look…</p> : told ? <p key={line}>{line}</p> : <><small>The internet asks</small><p id="opener">{OPENER.question}</p></>}
      </div>
      {!tall && answers}
      <figure className="proofpage" tabIndex={-1} ref={(el) => { page.current = el; slots.current.page = el; }} aria-label="The proof">
        {beat === "proof" && <>
          <p className="stamp">{OPENER.aName}’s right. {OPENER.a}.</p>
          <blockquote cite={proof.url}><mark>{proof.quote}</mark></blockquote>
          <figcaption><a href={proof.url} target="_blank" rel="noreferrer">{proof.site}</a><button className="plainlink" onClick={again}>Ask me again</button></figcaption>
        </>}
      </figure>
      <div className="ways">{tall && !side && answers}{ways}</div>
    </Studio>
  );
}
