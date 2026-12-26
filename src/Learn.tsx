import { useEffect, useRef, useState } from "react";
import { Notepad } from "./Notes";
import { Signal, Suspicion, Top, useScene } from "./bits";
import { useStart } from "./Home";
import { hasPlayed } from "./keys";
import { ASKS, lovely } from "../shared/met";
import { AND_IF, ask, BEGIN, canTalk, cluesOf, examples, guessName, hears, LINES, lineOf, NAMES, PARTNER, press, PRESS, tipOf, type LineId } from "./lesson";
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

/** Stands in till the round's own arrives. */
const Note = ({ clues, onGot }: { clues: string[]; his: string; onGot?: () => void }) => <div className="note"><Notepad clues={clues} />{onGot && <button type="button" className="btn" onClick={onGot}>I know his name!</button>}</div>;

/**
 * The whole game in under a minute. One idea at a time, one line of words and one thing to press, and each part of the real screen
 * only turns up when it's got something to say. The server's only asked for a microphone pass, and only if you press the button.
 */
export function Learn({ go }: { go: Go }) {
  const [now, setNow] = useState(BEGIN), { step, eyebrows, tried } = now, line = lineOf(now), clues = cluesOf(now), tip = tipOf(now);
  const { answer, busy, error } = useStart(go), talking = useMumbling(), coach = useRef<HTMLParagraphElement>(null), moved = useRef(false);
  const won = step === "right", miss = tried.at(-1), [done, setDone] = useState(false), [listening, setListening] = useState(false), [theirs, setTheirs] = useState<"" | "asking" | "asked" | "lovely" | "lovely-kevin" | "lovely-kenneth">("");
  /** Getting it wrong, as it happens: they've said it, the gunge, and what he makes of it. "if" is for anybody who got it right. */
  const [mess, setMess] = useState<"" | "said" | "gunge" | "not" | "if">(""), gunged = mess === "gunge" || mess === "not", wrong = (miss ?? "Kevin").toLowerCase() as "kevin" | "kenneth";
  useRoomAboveKeyboard();
  // The same person comes up the path every time.
  coming.code = "JPXPTHQZ"; coming.twist = null; coming.fresh = coming.stopped = false; coming.quick = true; coming.naming = theirs === "asking" ? "ask" : theirs === "asked" ? "wait" : "";
  useScene({ look: "game", person: "neighbour", open: true, mood: LINES[line].mood, talking, listening, suspicion: eyebrows, partner: PARTNER[step], ending: gunged ? "wrong" : won ? "right" : null, reading: step === "know" });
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
  useEffect(() => { if (moved.current) coach.current?.focus({ preventScroll: true }); moved.current = true; }, [tip, done, mess === ""]);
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
  const button = step in PRESS ? PRESS[step as keyof typeof PRESS] : null, quiet = Boolean(mess) || won, name = step === "guess";
  return (
    <section className={`play learn at-${step} ${done ? "done" : ""}`}>
      <Top go={go}>{!done && <button type="button" className="skip" onClick={() => { hasPlayed(); go("/"); }}>Skip</button>}</Top>
      {!quiet && !name && <div className={`tells ${eyebrows ? "look-here" : ""}`}><Suspicion level={eyebrows} /></div>}
      {!quiet && clues.length > 0 && <div className={`found ${step === "more" && !now.blunt ? "look-here" : ""}`}><Note clues={clues} his="his" onGot={step === "know" ? () => setNow(press) : undefined} /></div>}
      {theirs && !done ? <Bubble by="partner" text={theirs === "asking" || theirs === "asked" ? MET.met : MET[theirs]} thinking={false} /> : mess === "gunge" ? null : <Bubble text={LINES[mess === "not" ? (`not-${wrong}` as const) : line].text.replaceAll("...", "…").replace(/'(\w+)'/g, "‘$1’").replace(/'/g, "’")} thinking={false} />}
      <div className="gap" />
      <div className="controls">
        {mess === "if" ? <p ref={coach} tabIndex={-1} className="tip" aria-live="polite">{AND_IF}</p>
        : mess ? miss && !won && <h1 className="this">“This is… {miss}!”</h1>
        : won && !done ? <h1 className="this">“This is… Keith!”</h1>
        : <>
          {done && <h1 className="turn">Your turn</h1>}
          <p ref={coach} tabIndex={-1} className="tip" key={tip} aria-live="polite">{tip}</p>
          {button && <button type="button" className="btn huge press" onClick={() => setNow(press)}>{button}</button>}
          {canTalk(step) && <TalkBox key={name ? "name" : "ask"} label={name ? "Hold and say his name" : "Hold and ask him"} placeholder={name ? "His name" : "Ask him something"} send="Say it" onListening={setListening} onSay={async (words) => { setNow((was) => hears(was, words)); return true; }} />}
          {canTalk(step) && <div className="or"><span>or tap</span>{name ? NAMES.map((n) => <button key={n} type="button" disabled={tried.includes(n)} onClick={() => setNow(guessName(now, n))}>{n}</button>)
            : examples(now).map(({ say, way }) => <button key={way} type="button" onClick={() => setNow(ask(now, way))}>“{say}”</button>)}</div>}
          {done && <><Signal />{error}<button type="button" className="btn main huge" disabled={busy} onClick={() => answer("neighbour")}>{busy ? "Coming…" : "Answer the door"}</button></>}
        </>}
      </div>
    </section>
  );
}
