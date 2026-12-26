import { useEffect, useRef, useState } from "react";
import { Notepad } from "./Notes";
import { Signal, Suspicion, Top, useScene } from "./bits";
import { useStart } from "./Home";
import { hasPlayed } from "./keys";
import { BEGIN, guessName, LINES, NAMES, next, STEPS, WRONG, type LineId } from "./lesson";
import { hush, useMumbling } from "./mumble";
import { pic } from "./pic";
import { Bubble, useRoomAboveKeyboard } from "./Play";
import { heard, speak, type Talk } from "./speak";
import { coming } from "./studio/coming";
import { type Go } from "./types";
import "./learn.css";

/** Says one of his lines: the recording if there is one, and the mumble if not. */
function sayLine(id: LineId) {
  const { text, mood } = LINES[id], code = `learn ${id}`;
  heard(code, { line: 0, coming: false, clips: [pic(`/learn/${id}.mp3`)] });
  void speak({ code, person: "neighbour", mode: "solo" } as Talk, 0, text, mood);
}

/** The whole game in about 45 seconds, by tapping. Nothing here talks to the server till the button at the end. */
export function Learn({ go }: { go: Go }) {
  const [now, setNow] = useState(BEGIN), { step, eyebrows, tried } = now, { line, tip, taps, clues, partner, reading } = STEPS[step];
  const { answer, busy, error } = useStart(go), talking = useMumbling(), coach = useRef<HTMLParagraphElement>(null), moved = useRef(false);
  const won = step === "right", miss = tried.at(-1), [done, setDone] = useState(false);
  useRoomAboveKeyboard();
  // The same person comes up the path every time.
  coming.code = "JPXPTHQZ"; coming.twist = null; coming.fresh = coming.stopped = false; coming.naming = "";
  useScene({ look: "game", person: "neighbour", open: true, mood: LINES[line].mood, talking, listening: false, suspicion: eyebrows, partner, ending: won ? "right" : null, reading: Boolean(reading) });
  useEffect(() => sayLine(line), [line]);
  useEffect(() => hush, []);
  // What you tapped has gone, so the reading place moves to what's next.
  useEffect(() => { if (moved.current) coach.current?.focus({ preventScroll: true }); moved.current = true; }, [step, tried.length, done]);
  // He gets a moment to be pleased about it.
  useEffect(() => { if (!won) return; hasPlayed(); const t = setTimeout(() => setDone(true), 2600); return () => clearTimeout(t); }, [won]);
  const at = Object.keys(STEPS).filter((s) => s !== "blunt").indexOf(step === "blunt" ? "hello" : step) + 1;
  return (
    <section className={`play learn at-${step}`}>
      <Top go={go}>{!done && <button type="button" className="skip" onClick={() => { hasPlayed(); go("/"); }}>Skip</button>}</Top>
      <div className="tells noted"><p className="lesson"><b>How to play</b><span role="img" aria-label={`Step ${at} of 6`}>{Array.from({ length: 6 }, (_, i) => <i key={i} className={i < at ? "done" : ""} />)}</span></p><Suspicion level={eyebrows} /></div>
      {step !== "guess" && !won && <Notepad clues={clues} />}
      <Bubble text={LINES[line].text.replace(/'(\w+)'/g, "‘$1’").replace(/'/g, "’")} thinking={false} />
      <div className="gap" />
      <div className="controls">
        {won && <h1 className="this">“This is… Keith!”</h1>}
        {step === "guess" ? (
          <div className="solve">
            <p ref={coach} tabIndex={-1} className="tip" aria-live="polite">{miss && miss !== "Keith" ? WRONG[miss] : tip}</p>
            <ul className="pad" aria-label="Your clues"><li>Starts with <b>K</b></li><li className={miss ? "no" : ""} key={tried.length}>Sounds like <b>teeth</b></li></ul>
            <div className="names-to-tap">{NAMES.map((n) => <button key={n} type="button" className="btn" disabled={tried.includes(n)} onClick={() => setNow(guessName(now, n))}>{n}</button>)}</div>
          </div>
        ) : (!won || done) && <>
          <p ref={coach} tabIndex={-1} className="tip" aria-live="polite">{tip}</p>
          {taps.map(({ say, to }) => <button key={say} type="button" className="btn say" onClick={() => setNow(next(now, to))}>“{say}”</button>)}
        </>}
        {done && <><Signal />{error}<button type="button" className="btn main huge" disabled={busy} onClick={() => answer("neighbour")}>{busy ? "Coming…" : "Answer the door"}</button><button type="button" className="btn" onClick={() => go("/")}>Pick somebody else</button></>}
      </div>
    </section>
  );
}
