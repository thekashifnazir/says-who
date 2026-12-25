import { useAction, useMutation } from "convex/react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { api } from "../convex/_generated/api";
import { JURORS, RIVAL, ROUND, TOPICS, type Turn, type Who } from "../shared/jury";
import { playerKey } from "./keys";
import type { Line } from "./Live";
import { NeedsTap } from "./listen";
import { callRoxy, type Roxy } from "./roxy";
import { quoted, sayError, type Room } from "./types";
import { hush } from "./voice";

type Step = { room: Room; me: { code: string; ownerKey: string }; run: (job: Promise<unknown>) => void; bar: (buttons: ReactNode) => ReactNode };
type Sides = { question: string; mine: string; theirs: string; claim: string };
let nth = Math.floor(Math.random() * TOPICS.length);

/** Nobody else in? Pick a side, and Roxy takes the other one. */
export function RivalTalk({ room, me, bar }: Step) {
  const takeOn = useAction(api.rival.takeOn);
  const begin = useMutation(api.rival.begin);
  const [n, setN] = useState(() => (nth = (nth + 1) % TOPICS.length));
  const [own, setOwn] = useState(false);
  const [claim, setClaim] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const t = TOPICS[n]!;
  async function go(sides: Sides) {
    setBusy(true);
    setError("");
    try {
      const said = await begin({ ...me, key: playerKey(), ...sides });
      if (said) { setError(said); setBusy(false); }
    } catch (e) { setError(sayError(e)); setBusy(false); }
  }
  async function mine(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const sides = await takeOn({ ...me, claim });
      if (sides) return await go(sides);
      setError("She can’t find the other side of that. Try something you’d both have an answer to.");
    } catch (x) { setError(sayError(x)); }
    setBusy(false);
  }
  if (own) {
    return (
      <form className="step" onSubmit={(e) => void mine(e)}>
        <section className="body check own">
          <h1>What do you reckon?</h1>
          <p>Say what you believe. {RIVAL.name} will argue the opposite.</p>
          <label className="field a">I think<textarea rows={2} maxLength={160} autoFocus value={claim} placeholder="hot water freezes faster than cold" onChange={(e) => setClaim(e.target.value)} /></label>
          {error && <p className="error" role="alert">{error}</p>}
        </section>
        {bar(<><button type="button" className="btn ghost" onClick={() => { setError(""); setOwn(false); }}>Pick one of ours</button><button className="btn big" disabled={busy || claim.trim().length < 4}>{busy ? "Finding the other side…" : "Take me on"}</button></>)}
      </form>
    );
  }
  return (
    <>
      <section className="body rivalpick">
        <p className="who">{room.number > 1 ? "Another round with" : "You against"} {RIVAL.face} {RIVAL.name}, an AI who argues back</p>
        <h1>{t.question}</h1>
        <div className="sides" role="group" aria-label="Pick your side">
          {(["a", "b"] as const).map((s) => (
            <button key={s} className={`side ${s}`} disabled={busy} onClick={() => void go({ question: t.question, mine: t[s], theirs: t[s === "a" ? "b" : "a"], claim: t.claims[s === "a" ? "b" : "a"] })}>
              <span className="claim big">{t[s]}</span><span className="picked">Argue this side</span>
            </button>
          ))}
        </div>
        <p>Argue out loud for a minute. Win over three AI jurors, 100 points each. Then a real page settles it.</p>
        {error && <p className="error" role="alert">{error}</p>}
      </section>
      {bar(<><button className="btn ghost" disabled={busy} onClick={() => setN((nth = (n + 1) % TOPICS.length))}>Another question</button><button className="btn" disabled={busy} onClick={() => setOwn(true)}>Argue something else</button></>)}
    </>
  );
}

const tail = (text: string) => (text.length > 130 ? `…${text.slice(text.indexOf(" ", text.length - 125) + 1)}` : text);

/** The argument itself. The search is already running, so the proof's ready by the time they've finished. */
export function RivalRound({ room, me, run, bar, flat, onLine }: Step & { flat: boolean; onLine: (line: Line | null) => void }) {
  const ring = useAction(api.rival.ring);
  const judge = useAction(api.rival.judge);
  const reveal = useMutation(api.votes.reveal);
  const [state, setState] = useState<"ready" | "ringing" | "on" | "judging">("ready");
  const [typing, setTyping] = useState(false);
  const [words, setWords] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [talking, setTalking] = useState<Who | null>(null);
  const [left, setLeft] = useState(0);
  const [error, setError] = useState("");
  const roxy = useRef<Roxy | null>(null);
  const said = useRef<Turn[]>([]);
  const away = useRef<AbortController | null>(null);
  useEffect(() => () => away.current?.abort(), []);

  const start = async (type: boolean) => {
    const audio = new AudioContext(); // here, inside the tap
    void audio.resume();
    hush();
    setError("");
    setTyping(type);
    setTurns([]);
    said.current = [];
    setState("ringing");
    const gone = (away.current = new AbortController());
    try {
      roxy.current = await callRoxy(audio, !type, () => ring(me), { question: room.question, claim: room.rival!.claim, theirs: room.a }, {
        onTurns: (t) => { said.current = t; setTurns(t); }, onTalking: setTalking, onLost: () => finish.current(),
      }, gone.signal);
      setLeft(type ? ROUND.type : ROUND.talk);
      setState("on");
    } catch (e) {
      if (gone.signal.aborted) return;
      const mic = e instanceof DOMException;
      setTyping(false);
      setState("ready");
      setError(mic ? "We can’t use the microphone here. Type your side instead." : e instanceof NeedsTap ? "Your browser’s holding the sound back. Tap once more." : e instanceof Error && !("data" in e) ? `${RIVAL.name} isn’t picking up. Try again.` : sayError(e));
    }
  };
  const decide = async () => {
    setError("");
    setState("judging");
    try { await judge({ ...me, said: said.current }); } catch (e) { setError(sayError(e)); setState(said.current.some((t) => t.who === "you") ? "judging" : "ready"); }
  };
  const finish = useRef(() => {});
  finish.current = () => {
    if (state !== "on") return;
    roxy.current?.hangUp();
    roxy.current = null;
    // Give the last thing you said a moment to be written down? It's gone with the line, so what's on screen is what counts.
    void decide();
  };
  useEffect(() => {
    if (state !== "on") return;
    if (left <= 0) { finish.current(); return; }
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [state, left]);

  const last = turns.at(-1), shown = last && state !== "ready" ? tail(last.text) : "";
  useEffect(() => { onLine({ side: last?.who === "roxy" ? "b" : "a", text: shown || (state === "ready" ? room.a : "…"), done: state !== "on" || (talking === null && last?.who === "roxy"), names: { a: "You", b: RIVAL.name } }); }, [shown, last?.who, talking, state, room.a, onLine]);
  useEffect(() => () => onLine(null), [onLine]);

  const looked = room.search?.step === "done" || room.search?.step === "failed";
  const skip = <button type="button" className="btn ghost" disabled={!looked} onClick={() => { away.current?.abort(); run(reveal(me)); }}>{looked ? "Skip to the proof" : "Still looking…"}</button>;
  const send = (e: FormEvent) => { e.preventDefault(); if (words.trim()) { roxy.current?.type(words.trim()); setWords(""); } };
  return (
    <>
      <section className={`body rivalround ${state}`} tabIndex={0} aria-label="The argument">
        {state === "ready" && <div className="versusyou"><p className="tag a"><b>You say</b> {room.a}</p><p className="tag b"><b>{RIVAL.name} says</b> {room.b}</p></div>}
        {state !== "ready" && <ol className="lines" aria-live="off">{(flat ? turns.slice(-3) : []).map((t, i) => <li key={turns.length - 3 + i} className={t.who === "you" ? "a" : "b"}><span className="who">{t.who === "you" ? "You" : RIVAL.name}</span>{tail(t.text)}</li>)}</ol>}
        {error && <p className="error" role="alert">{error}</p>}
      </section>
      {bar(
        state === "ready" ? <>
          <p className="livenote">One juror’s with you. Two aren’t. You’ve got a minute, or two if you type. {RIVAL.name} is an AI voice by ElevenLabs. We don’t keep the sound.</p>
          {looked && skip}<button className="btn" onClick={() => void start(true)}>Type instead</button><button className="btn big" onClick={() => void start(false)}>Turn on the mic and argue</button>
        </> : state === "ringing" ? <button className="btn big" disabled>Waking {RIVAL.name} up…</button>
        : state === "on" ? <>
          <Sofa room={room} />
          <p className={`talkclock ${left <= 10 ? "low" : ""}`} role="timer"><strong>{left}</strong> {talking === "roxy" ? `${RIVAL.name} is talking. Butt in if you like.` : turns.length ? "Your turn." : "Here she comes."}</p>
          {typing && <form className="typed" onSubmit={send}><input aria-label="Your argument" autoFocus maxLength={200} value={words} placeholder="Say your bit" onChange={(e) => setWords(e.target.value)} /><button className="btn" disabled={!words.trim()}>Say it</button></form>}
          <button className="btn big" onClick={() => finish.current()}>I rest my case</button>
        </> : error ? <>{skip}<button className="btn big" onClick={() => void decide()}>Ask the jury again</button></>
        : <button className="btn big" disabled>The jury’s whispering…</button>,
      )}
    </>
  );
}

/** The three you’re both talking to, and whose side they started on. */
function Sofa({ room }: { room: Room }) {
  return (
    <ul className="sofa" aria-label="The jury">
      {room.rival!.jurors.map((j, i) => <li key={j.playerId} className={j.from}><span>{JURORS[i]!.face}</span><b>{JURORS[i]!.name}</b><small>{j.from === "a" ? "with you" : "with her"}. Likes {JURORS[i]!.likes}</small></li>)}
    </ul>
  );
}

/** Who stayed, who went, and the words that did it. Code has checked that somebody really said them. */
export function Jury({ room }: { room: Room }) {
  const { jurors, heard } = room.rival!;
  const minds = room.will!.movers.filter((m) => m.to === "a").length, lost = room.will!.movers.length - minds;
  return (
    <section className="body jury" tabIndex={0} aria-label="What the jury decided">
      <h1>{minds === 2 ? (lost ? "You won two and lost one." : "You won them all over.") : minds === 1 ? (lost ? "You won one and lost one." : "You changed a mind.") : lost ? `${RIVAL.name} took your only friend.` : "Nobody budged."}{minds > 0 && <em> +{minds * 100}</em>}</h1>
      <ul>
        {jurors.map((j, i) => {
          const p = room.players.find((x) => x.id === j.playerId), h = heard[i], to = h?.moved ? (j.from === "a" ? "b" : "a") : j.from;
          return p && h && (
            <li key={j.playerId} className={to}>
              <p className="verdict"><span>{p.face}</span><b>{p.name}</b> <small>likes {JURORS[i]!.likes}</small><strong>{h.moved ? (to === "a" ? "Came over to you" : `Went over to ${RIVAL.name}`) : to === "a" ? "Stayed with you" : `Stayed with ${RIVAL.name}`}</strong></p>
              {h.line && <blockquote>{quoted(h.line)}</blockquote>}
              {h.why && <p>{h.why}</p>}
            </li>
          );
        })}
      </ul>
      <p className="small">AI jurors, judging the arguing and not the facts. Each has to quote what you really said.</p>
    </section>
  );
}
