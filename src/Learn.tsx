import { useEffect, useRef, useState } from "react";
import { Bulb } from "./icons";
import { Note } from "./Naming";
import { Tap } from "./Notes";
import { Signal, Strikes, Top, useScene } from "./bits";
import { useStart } from "./Home";
import { hasPlayed } from "./keys";
import { ASKS, lovely } from "../shared/met";
import { AIM, AND_IF, ask, BEGIN, canTalk, cluesOf, EXAMPLES, guessName, GUNGE, hears, LINES, lineOf, NAMES, nextWay, PARTNER, press, tipOf, WHY, YES, type LineId, type Wrong } from "./lesson";
import { hush, useMumbling } from "./mumble";
import { readyNoises } from "./noises";
import { pic } from "./pic";
import { Bubble, useRoomAboveKeyboard } from "./Play";
import { heard, speak } from "./speak";
import { TalkBox } from "./Talk";
import { coming } from "./studio/coming";
import { needsReady, ready } from "./ready";
import { CLOSED, type Go } from "./types";
import "./learn.css";

/** Says one of his lines: the recording if there is one, and the mumble if not. */
function sayLine(id: LineId) {
  const { text, mood } = LINES[id], code = `learn ${id}`;
  heard(code, { line: 0, coming: false, clips: [pic(`/learn/${id}.mp3`)] });
  return speak({ code, person: "neighbour", mode: "solo" }, 0, text, mood);
}
const MET = { met: ASKS[0], lovely: lovely("Keith"), "lovely-dave": lovely("Dave"), "lovely-kevin": lovely("Kevin"), "lovely-kenneth": lovely("Kenneth") };
/** Where in what he says the clue is. */
const GIVES = { parcel: "K", coach: "teeth", wifi: "an H" }, lit = (text: string, clue: string): [number, number] => [text.indexOf(clue), text.indexOf(clue) + clue.length];
const wait = (ms: number) => new Promise<void>((yes) => setTimeout(yes, ms));
/** And your partner's two. */
function sayTheirs(id: keyof typeof MET) {
  heard(`learn ${id}`, { line: 0, coming: false, clips: [pic(`/learn/${id}.mp3`)] });
  return speak({ code: `learn ${id}`, person: "partner", mode: "solo" }, 0, MET[id], id === "met" ? "warm" : "delighted", 1.2, 1800);
}

/** The first thing he says, with who he is on it, because nobody's told them yet. */
const His = ({ text }: { text: string }) => <div className="bubble his"><small>Your neighbour</small><p aria-live="polite">{text}</p></div>;

/** A label on your partner, out there on the path, because nobody'd know who that is otherwise. It follows them up it. */
function There() {
  const label = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    let id = 0; const go = () => { const { x, y } = coming.head, el = label.current; if (el) { el.style.visibility = x ? "" : "hidden"; el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; } id = requestAnimationFrame(go); };
    go(); return () => cancelAnimationFrame(id);
  }, []);
  return <div className="out-there"><p ref={label} className="there"><span>Your partner</span></p></div>;
}

/**
 * The whole game in under a minute. One idea at a time, one line of words and one thing to press, and each part of the real screen
 * only turns up when it's got something to say. The server's only asked for a microphone pass, and only if you press the button.
 */
export function Learn({ go }: { go: Go }) {
  const [on, setOn] = useState(() => !needsReady());
  useEffect(() => { if (!on) void ready().then((yes) => { if (yes) setOn(true); else go("/"); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return on ? <Lesson go={go} /> : <Knocking />;
}
/** He waits while they sort their sound out. */
const Knocking = () => { useScene(CLOSED); return null; };

function Lesson({ go }: { go: Go }) {
  const [now, setNow] = useState(BEGIN), { step, eyebrows, tried } = now, line = lineOf(now), clues = cluesOf(now), tip = tipOf(now);
  const { answer, busy, error } = useStart(go), talking = useMumbling(), coach = useRef<HTMLParagraphElement>(null), moved = useRef(false);
  const won = step === "right", miss = tried.at(-1), [done, setDone] = useState(false), [listening, setListening] = useState(false), [theirs, setTheirs] = useState<"" | "asking" | "asked" | "lovely" | `lovely-${Lowercase<Wrong>}`>("");
  /** Getting it wrong, as it happens: they've said it, the gunge, and what he makes of it. "if" is for anybody who got it right. */
  const [mess, setMess] = useState<"" | "said" | "gunge" | "not" | "if">(""), gunged = mess === "gunge" || mess === "not", wrong = (miss ?? "Kevin").toLowerCase() as Lowercase<Wrong>;
  // The clue flies out of his bubble to the note first, and then there's something to press.
  const [landed, setLanded] = useState(false);
  useEffect(() => { if (!now.asked.length) return; setLanded(false); const t = setTimeout(() => setLanded(true), matchMedia("(prefers-reduced-motion: reduce)").matches ? 300 : 2300); return () => clearTimeout(t); }, [now.asked.length]);
  const flying = (step === "clue" || step === "ask") && now.asked.length > 0 && !landed, latest = now.asked.at(-1), next = nextWay(now);
  useRoomAboveKeyboard();
  // The same person comes up the path every time.
  coming.code = "JPXPTHQZ"; coming.twist = null; coming.fresh = coming.stopped = false; coming.quick = true; coming.naming = step === "door" || theirs === "asking" ? "ask" : theirs === "asked" ? "wait" : "";
  useScene({ look: "game", person: "neighbour", open: true, mood: LINES[line].mood, talking, listening, suspicion: eyebrows, partner: PARTNER[step], ending: gunged ? "wrong" : won ? "right" : null, reading: false });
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
  useEffect(() => { if (moved.current) coach.current?.focus({ preventScroll: true }); moved.current = true; }, [tip, done, flying, mess === ""]);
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
  const words = LINES[mess === "not" ? (`not-${wrong}` as const) : line].text.replaceAll("...", "…").replace(/'(\w+)'/g, "‘$1’").replace(/'/g, "’");
  const quiet = Boolean(mess) || won, name = step === "guess";
  return (
    <section className={`play learn at-${step} ${done ? "done" : ""}`}>
      <Top go={go}>{!done && <button type="button" className="skip" disabled={busy} onClick={() => { hasPlayed(); answer("neighbour"); }}>I’ve played before</button>}</Top>
      {!quiet && eyebrows > 0 && <div className="tells look-here"><Strikes level={eyebrows} why="You asked his name." /></div>}
      {theirs && !done ? <Bubble by="partner" text={theirs === "asking" || theirs === "asked" ? MET.met : MET[theirs]} thinking={false} /> : mess === "gunge" ? null : step === "door" ? <His text={words} /> : <Bubble text={words} thinking={false} lit={latest && line === latest && !name ? lit(words, GIVES[latest]) : undefined} />}
      {step === "door" && <There />}
      <div className="gap" />
      <div className="controls">
        {mess || (won && !done) ? <h1 className="this" key={gunged ? "gunge" : mess} aria-live="polite">{mess === "if" ? AND_IF : gunged ? GUNGE : mess ? `“This is… ${miss}!”` : YES}</h1>
        : <>
          {!flying && <p ref={coach} tabIndex={-1} className={`tip ${step === "door" || done ? "opening" : ""}`} key={tip} aria-live="polite">{step === "door" ? <><b>{AIM}</b> <span>{WHY}</span></> : done ? <><b>Your turn!</b> <span>{tip}</span></> : tip}</p>}
          {step === "door" && <button type="button" className="btn huge press" onClick={() => setNow(press)}>How?</button>}
          {(step === "ask" || step === "clue" || name) && <Note clues={clues} his="his" aim={flying ? "A clue! Here it comes…" : "Find out his name, without asking directly."} onGot={step === "clue" && landed ? () => setNow(press) : undefined} />}
          {canTalk(step) && !flying && <TalkBox key={step} label={name ? "Hold and say his name" : "Hold to talk"} placeholder={name ? "His name" : "Say something"} send="Say it" nudge={step === "ask"} onListening={setListening} onSay={async (words) => { setNow((was) => hears(was, words)); return true; }} />}
          {step === "ask" && !flying && <button key={next} type="button" className="idea pop" onClick={() => setNow(ask(now, next))}><i className="bulb" aria-hidden="true"><Bulb /></i><em>Say it, or tap it:</em><b>“{EXAMPLES[next]}”</b><Tap /></button>}
          {name && <div className="or"><span>Is it</span>{NAMES.map((n, i) => <span key={n}>{i > 0 && "or "}<button type="button" disabled={n !== "Keith" && tried.includes(n)} onClick={() => setNow(guessName(now, n))}>{n}</button>{i > 0 && "?"}</span>)}</div>}
          {done && <><Signal />{error}<button type="button" className="btn main huge" disabled={busy} onClick={() => answer("neighbour")}>{busy ? "Coming…" : "Answer the door"}</button></>}
        </>}
      </div>
    </section>
  );
}
