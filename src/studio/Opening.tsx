import { useEffect, useRef, useState, type ReactNode } from "react";
import { blackout, LADDERS, owed, TOP } from "../../shared/nerve";
import { OPENER } from "../../shared/opener";
import { Drip } from "../bits";
import { useTalking } from "../voice";
import type { Slots } from "./arrange";
import type { Beat, Side } from "./layout";
import type { Studio as Room } from "./scene";
import { sfx } from "./sfx";
import { calm, Studio } from "./Studio";

const { steps } = LADDERS[0]; // the same rules as the real thing: you raise, Mo raises back, and at the top it opens
const BACK = ["", "", "", "", "“Raise. You’ve gone a funny colour.”"];
const base = (does: string) => does.replace(/^makes/, "make");

/** The first screen is the game: pick a side, the proof goes up blacked out, and you raise or back down. */
export function Opening({ top, ways, onOwn }: { top: ReactNode; ways: ReactNode; onOwn: () => void }) {
  const slots = useRef<Slots>({}), room = useRef<Room | null>(null), page = useRef<HTMLElement | null>(null);
  const [side, setSide] = useState<Side | null>(null), [rung, setRung] = useState(0), [end, setEnd] = useState<"backed" | "raised" | null>(null), [beat, setBeat] = useState<Beat>("ask"), [waiting, setWaiting] = useState(false);
  const talking = useTalking(), told = end !== null && beat !== "lock", right = side === OPENER.right, loser = OPENER.right === "a" ? "b" : "a";

  useEffect(() => {
    if (!end) return;
    if (calm()) { setBeat("proof"); return; }
    setBeat("lock"); sfx.lock();
    const a = setTimeout(() => { setBeat(right ? "right" : "wrong"); sfx.right(); sfx.splat(); }, 950);
    const b = setTimeout(() => { setBeat("proof"); sfx.proof(); }, 2900);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [end, right]);
  useEffect(() => {
    if (beat !== "proof") return;
    const t = setTimeout(() => page.current?.focus({ preventScroll: true }), calm() ? 60 : 500); // once the board is in view
    return () => clearTimeout(t);
  }, [beat]);
  const pick = (s: Side) => { room.current?.buzz(s); sfx.lock(); setSide(s); };
  const raise = () => {
    if (!side || waiting) return;
    room.current?.buzz(side);
    if (rung >= TOP) return setEnd("raised");
    sfx.raise(rung + 1); setRung(rung + 1); setWaiting(true);
  };
  useEffect(() => {
    if (!waiting || !side) return;
    const t = setTimeout(() => { room.current?.buzz(side === "a" ? "b" : "a"); sfx.raise(rung + 1); setRung(rung + 1); setWaiting(false); }, 1100);
    return () => clearTimeout(t);
  }, [waiting, side, rung]);
  const words = blackout(OPENER.proof.quote, [OPENER.a, OPENER.b], rung);
  const said = end === "raised" ? (right ? "You held your nerve. Mo’s making the tea." : "Raised it, and wrong. I love this game.") : right ? "You backed down. You were right!" : "Backed down. Annoyingly sensible.";
  const owes = end === "raised" ? (right ? `${OPENER.rival} ${steps[TOP]}` : `You ${base(steps[TOP]!)}`) : `You ${base(steps[owed(rung, true)]!)}`;
  const plate = (s: Side) => (side === null ? "?" : side === s ? "You" : OPENER.rival);

  return (
    <Studio mode="home" beat={beat} hostTalking={talking} hostLook={beat === "proof" ? "pleased" : null} gunge={told ? loser : ""} slots={slots} room={room}>
      {top}
      <div className="sign" ref={(el) => { slots.current.headline = el; }}>
        <h1>For the friend who’s <span>never wrong.</span></h1>
        <p>{side ? OPENER.question : "The proof’s there, but it’s blacked out. Raise, or back down?"}</p>
      </div>
      <div className={`hostsays trial ${told ? "told" : ""}`} ref={(el) => { slots.current.bubble = el; }} aria-live="polite">
        {beat === "lock" ? <p>Here it comes…</p>
          : told ? <p>{said}</p>
          : side === null ? <><small>Try it. Pick a side.</small><p>{OPENER.question}</p></>
          : <>
            <small>{waiting ? `${OPENER.rival}’s thinking…` : rung === 2 ? `Clue: “${OPENER.clue}…”` : rung ? `${OPENER.rival}: ${BACK[rung]}` : `${OPENER.rival}’s pretending to be your friend, and says ${OPENER[side === "a" ? "b" : "a"].toLowerCase()}.`}</small>
            <p className="blackout" aria-label={words.map((w) => w ?? "blank").join(" ")}>{words.map((w, i) => <span key={i} aria-hidden="true">{w === null ? <i style={{ width: `${1.9 + ((i * 7) % 5) * 0.3}em` }} /> : w === "…" ? w : <mark>{w}</mark>} </span>)}</p>
          </>}
      </div>
      {(["a", "b"] as const).map((s) => <span key={s} className={`plate ${s}`} aria-hidden="true" ref={(el) => { slots.current[s === "a" ? "plateA" : "plateB"] = el; }}>{plate(s)}{told && s === loser && <Drip />}</span>)}
      <figure className="proofpage" tabIndex={-1} ref={(el) => { page.current = el; slots.current.page = el; }} aria-label="The proof">
        {beat === "proof" && <>
          <p className="stamp">{owes}.</p>
          <img src="/sharks.webp" alt={`The real page, with the line lit up: “${OPENER.proof.quote}”`} />
          <figcaption><a href={OPENER.proof.url} target="_blank" rel="noreferrer">See it on {OPENER.proof.site}</a></figcaption>
        </>}
      </figure>
      <div className={`ways ${end ? "ended" : "duel"}`}>
        {end ? ways
          : side === null ? <><button className="btn big pick-a" onClick={() => pick("a")}>{OPENER.a}</button><button className="btn big pick-b" onClick={() => pick("b")}>{OPENER.b}</button></>
          : <><button className="btn big main" aria-disabled={waiting} onClick={raise}>{waiting || rung < TOP ? "Raise" : "Open the proof"}<small>Loser {steps[waiting || rung >= TOP ? rung : rung + 1]}</small></button><button className="btn big" aria-disabled={waiting} onClick={() => !waiting && setEnd("backed")}>Back down<small>You {base(steps[owed(rung, true)]!)}</small></button></>}
        {!side && <button className="skip" onClick={onOwn}>I’ve got my own argument</button>}
      </div>
    </Studio>
  );
}
