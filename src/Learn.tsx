import { useEffect, useRef, useState } from "react";
import { Notepad } from "./Notes";
import { Signal, Suspicion, Top, useScene } from "./bits";
import { useStart } from "./Home";
import { hasPlayed } from "./keys";
import { ASKS, lovely } from "../shared/met";
import { AND_IF, BEGIN, canTalk, guessName, hears, howFar, LINES, lineOf, NAMES, next, STEPS, TO_ASK, WAY, WRONG, type LineId } from "./lesson";
import { hush, useMumbling } from "./mumble";
import { readyNoises } from "./noises";
import { pic } from "./pic";
import { Bubble, useRoomAboveKeyboard } from "./Play";
import { heard, speak } from "./speak";
import { TalkBox } from "./Talk";
import { coming } from "./studio/coming";
import { type Go } from "./types";
import "./learn.css";

/** Says one of his lines: the recording if there is one, and the mumble if not. */
function sayLine(id: LineId) {
  const { text, mood } = LINES[id], code = `learn ${id}`;
  heard(code, { line: 0, coming: false, clips: [pic(`/learn/${id}.mp3`)] });
  return speak({ code, person: "neighbour", mode: "solo" }, 0, text, mood);
}
const MET = { met: ASKS[0], lovely: lovely("Keith"), "lovely-kevin": lovely("Kevin"), "lovely-kenneth": lovely("Kenneth") };
const wait = (ms: number) => new Promise<void>((yes) => setTimeout(yes, ms));
/** And your partner's two. */
function sayTheirs(id: keyof typeof MET) {
  heard(`learn ${id}`, { line: 0, coming: false, clips: [pic(`/learn/${id}.mp3`)] });
  return speak({ code: `learn ${id}`, person: "partner", mode: "solo" }, 0, MET[id], id === "met" ? "warm" : "delighted", 1.2, 1800);
}

/** The whole game in about a minute, by tapping or by talking. The server's only asked for a microphone pass, and only if you press the button. */
export function Learn({ go }: { go: Go }) {
  const [now, setNow] = useState(BEGIN), { step, eyebrows, tried } = now, { taps, clues, partner, reading } = STEPS[step], line = lineOf(now), tip = now.nudge ?? STEPS[step].tip;
  const { answer, busy, error } = useStart(go), talking = useMumbling(), coach = useRef<HTMLParagraphElement>(null), moved = useRef(false);
  const won = step === "right", miss = tried.at(-1), [done, setDone] = useState(false), [listening, setListening] = useState(false), [theirs, setTheirs] = useState<"" | "asking" | "asked" | "lovely" | "lovely-kevin" | "lovely-kenneth">("");
  /** Getting it wrong, as it happens: they've said it, the gunge, and what he makes of it. "if" is for anybody who got it right. */
  const [mess, setMess] = useState<"" | "said" | "gunge" | "not" | "if">(""), gunged = mess === "gunge" || mess === "not", wrong = (miss ?? "Kevin").toLowerCase() as "kevin" | "kenneth";
  useRoomAboveKeyboard();
  // The same person comes up the path every time.
  coming.code = "JPXPTHQZ"; coming.twist = null; coming.fresh = coming.stopped = false; coming.quick = true; coming.naming = theirs === "asking" ? "ask" : theirs === "asked" ? "wait" : "";
  useScene({ look: "game", person: "neighbour", open: true, mood: LINES[line].mood, talking, listening, suspicion: eyebrows, partner, ending: gunged ? "wrong" : won ? "right" : null, reading: Boolean(reading) });
  useEffect(() => { if (!won) void sayLine(line); }, [line]); // eslint-disable-line react-hooks/exhaustive-deps
  // Your partner's here, and it goes the way it goes in the real game: they ask, you say, and everybody's delighted.
  useEffect(() => {
    if (step !== "guess") return;
    let on = true; setTheirs("asking");
    void sayTheirs("met").then(() => { if (on) setTheirs((now) => (now === "asking" ? "asked" : now)); }); // unless you've answered already
    return () => { on = false; };
  }, [step]);
  // The gunge can't be late, so it's fetched as soon as they've tapped something.
  useEffect(() => readyNoises(), [step]);
  // A wrong one really happens, only quicker, and then it's wiped off.
  useEffect(() => {
    if (!miss || step !== "guess") return;
    let on = true;
    void (async () => {
      setTheirs(`lovely-${wrong}`); setMess("said"); await sayTheirs(`lovely-${wrong}`); if (!on) return;
      setTheirs(""); setMess("gunge"); const fell = performance.now(); await wait(1300); if (!on) return;
      setMess("not"); await sayLine(`not-${wrong}`); await wait(2900 - (performance.now() - fell)); if (!on) return;
      setMess(""); setTheirs("asked");
    })();
    return () => { on = false; };
  }, [tried.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { hush(); coming.quick = false; }, []);
  // What you tapped has gone, so the reading place moves to what's next.
  useEffect(() => { if (moved.current) coach.current?.focus({ preventScroll: true }); moved.current = true; }, [step, tried.length, done, now.missed, mess === ""]);
  // He gets a moment to be pleased about it, and then they do.
  useEffect(() => {
    if (!won) return;
    let on = true; hasPlayed(); setTheirs("");
    const late = setTimeout(() => { setMess(""); setDone(true); }, 13000);
    void (async () => {
      await sayLine("keith"); await wait(200); if (!on) return;
      setTheirs("lovely"); await sayTheirs("lovely"); await wait(400);
      // Nobody leaves without seeing it.
      if (!tried.length) { if (!on) return; setTheirs(""); setMess("if"); await wait(1500); if (!on) return; setMess("gunge"); await wait(2600); if (!on) return; setMess(""); await wait(500); }
      if (on) setDone(true);
    })();
    return () => { on = false; clearTimeout(late); };
  }, [won]);
  const at = howFar(step), own = canTalk(step);
  return (
    <section className={`play learn at-${step}`}>
      <Top go={go}>{!done && <button type="button" className="skip" onClick={() => { hasPlayed(); go("/"); }}>Skip</button>}</Top>
      <div className="tells noted"><p className="lesson"><b>How to play</b><span role="img" aria-label={`Step ${at} of ${WAY.length}`}>{Array.from({ length: WAY.length }, (_, i) => <i key={i} className={i < at ? "done" : ""} />)}</span></p><Suspicion level={eyebrows} /></div>
      {step !== "guess" && !won && <Notepad clues={clues} />}
      {theirs && !done ? <Bubble by="partner" text={theirs === "asking" || theirs === "asked" ? MET.met : MET[theirs]} thinking={false} /> : mess === "gunge" ? null : <Bubble text={LINES[mess === "not" ? (`not-${wrong}` as const) : line].text.replaceAll("...", "…").replace(/'(\w+)'/g, "‘$1’").replace(/'/g, "’")} thinking={false} />}
      <div className="gap" />
      <div className="controls">
        {won && !done && !mess && <h1 className="this">“This is… Keith!”</h1>}
        {mess === "if" && <p ref={coach} tabIndex={-1} className="tip" aria-live="polite">{AND_IF}</p>}
        {miss && !won && mess && <h1 className="this">“This is… {miss}!”</h1>}
        {step === "guess" ? !mess && (
          <div className="solve">
            <p ref={coach} tabIndex={-1} className="tip" aria-live="polite">{miss && miss !== "Keith" ? WRONG[miss] : tip}</p>
            <ul className="pad" aria-label="Your clues"><li>Starts with <b>K</b></li><li className={miss ? "no" : ""} key={tried.length}>Sounds like <b>teeth</b></li></ul>
            <div className="names-to-tap">{NAMES.map((n) => <button key={n} type="button" className="btn" disabled={tried.includes(n)} onClick={() => setNow(guessName(now, n))}>{n}</button>)}</div>
          </div>
        ) : (!won || done) && <>
          <p ref={coach} tabIndex={-1} className="tip" aria-live="polite">{tip}</p>
          {own && (now.said ? <div className="yours"><p><span>You said</span> {now.said}</p></div> : <p className="ways">{step === "hello" ? <>Tap one, type, or say it yourself. <b>Talking’s the most fun.</b></> : "Tap it, type, or say it yourself."}</p>)}
          {own && <TalkBox label="Hold to talk" placeholder="Say something" send="Say it" onListening={setListening} onSay={async (words) => { setNow((was) => hears(was, words)); return true; }} />}
          <div className="taps">{taps.map(({ say, to }) => <button key={say} type="button" className="btn say" onClick={() => setNow(next(now, to))}>“{say}”</button>)}</div>
          {done && <div className="to-ask"><h2>Things to ask</h2><ul>{TO_ASK.map((q) => <li key={q}>{q}</li>)}</ul></div>}
        </>}
        {done && <><Signal />{error}<button type="button" className="btn main huge" disabled={busy} onClick={() => answer("neighbour")}>{busy ? "Coming…" : "Answer the door"}</button><button type="button" className="btn" onClick={() => go("/")}>Pick somebody else</button></>}
      </div>
    </section>
  );
}
