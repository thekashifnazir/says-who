import usePresence from "@convex-dev/presence/react";
import { useAction, useMutation, useQuery } from "convex/react";
import QRCode from "qrcode";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { DEMO } from "../shared/demo";
import { Crowd, Search } from "./Crowd";
import { playerKey } from "./keys";
import { listen, type Listening } from "./listen";
import { Reveal, useBeat } from "./Reveal";
import { sayError, type Room } from "./types";
import { Vote } from "./Vote";

export function Stage({ room, ownerKey }: { room: Room; ownerKey: string }) {
  const [error, setError] = useState("");
  const here = usePresence(api.presence, room.code, "host");
  const online = useMemo(() => new Set((here ?? []).filter((p) => p.online).map((p) => p.userId)), [here]);
  const me = { code: room.code, ownerKey };
  const run = (job: Promise<unknown>) => { setError(""); job.catch((e: unknown) => setError(sayError(e))); };
  return (
    <main className={`stage ${room.phase}`}>
      <header>
        <p className="brand">Says Who?{room.number > 1 ? <span className="code">Round {room.number}</span> : null}</p>
        <Invite code={room.code} />
      </header>
      {room.phase === "talk" && (room.demo ? <DemoTalk key={room.roundId} me={me} /> : <Talk key={room.roundId} me={me} />)}
      {room.phase === "check" && <Check key={room.roundId} room={room} me={me} />}
      {room.phase === "vote" && <Voting room={room} me={me} run={run} />}
      {room.phase === "proof" && <After room={room} me={me} run={run} />}
      {error && <p className="error" role="alert">{error}</p>}
      {room.phase !== "proof" && <Crowd room={room} online={online} />}
    </main>
  );
}

type Run = (job: Promise<unknown>) => void;

function Voting({ room, me, run }: { room: Room; me: Me; run: Run }) {
  const reveal = useMutation(api.votes.reveal);
  const join = useMutation(api.presence.join);
  const mine = useQuery(api.votes.mine, { code: room.code, key: playerKey() });
  const [here, setHere] = useState(false);
  const ready = room.search?.step === "done" || room.search?.step === "failed";
  const playHere = room.demo || here || Boolean(mine);
  return (
    <section>
      <h1 className="question">{room.question}</h1>
      {playHere
        ? <Vote room={room} mine={mine} join={() => join({ code: room.code, key: playerKey(), name: "You" })} />
        : <div className="sides">{(["a", "b"] as const).map((s) => (
            <div key={s} className={`side ${s}`}><span className="who">{s === "a" ? room.aName : room.bName} says</span><span className="claim">{s === "a" ? room.a : room.b}</span></div>
          ))}</div>}
      <Search room={room} />
      <div className="row">
        <button className="btn big" disabled={!ready} onClick={() => run(reveal(me))}>{ready ? "Show the proof" : "Still looking…"}</button>
        <p className="tally"><strong>{room.votesIn}</strong> {room.votesIn === 1 ? "pick" : "picks"} in</p>
        {!playHere && <button className="btn ghost" onClick={() => setHere(true)}>Pick on this screen</button>}
      </div>
    </section>
  );
}

function After({ room, me, run }: { room: Room; me: Me; run: Run }) {
  const next = useMutation(api.argue.next);
  const beat = useBeat(room.roundId);
  return (
    <>
      <Reveal room={room} />
      {beat >= 3 && (
        <>
          {room.demo && <p className="small">{DEMO.note}</p>}
          <button className="btn big" onClick={() => run(next(me))}>{room.demo ? "Now settle one of ours" : "Next argument"}</button>
        </>
      )}
    </>
  );
}

function Invite({ code }: { code: string }) {
  const url = `${location.origin}/r/${code}`;
  const [image, setImage] = useState("");
  useEffect(() => {
    void QRCode.toDataURL(url, { margin: 1, width: 240, color: { dark: "#12372a", light: "#fdf6e3" } }).then(setImage);
  }, [url]);
  return (
    <div className="invite">
      <p>Scan to join<br /><strong>{code}</strong></p>
      {image && <img src={image} width={104} height={104} alt={`QR code to join room ${code}`} />}
    </div>
  );
}

type Me = { code: string; ownerKey: string };

function DemoTalk({ me }: { me: Me }) {
  const open = useMutation(api.argue.openVote);
  const [shown, setShown] = useState(1);
  const [error, setError] = useState("");
  const done = shown >= DEMO.lines.length;
  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => setShown((n) => n + 1), 1700);
    return () => clearTimeout(t);
  }, [shown, done]);
  return (
    <section>
      <p className="small">A scripted argument, so you don’t need a microphone</p>
      <ol className="lines">
        {DEMO.lines.slice(0, shown).map((l, i) => (
          <li key={i} className={l.side}><span className="who">{l.side === "a" ? DEMO.aName : DEMO.bName}</span>{l.text}</li>
        ))}
      </ol>
      <button className="btn big" disabled={!done} onClick={() => {
        open({ ...me, question: DEMO.question, a: DEMO.a, b: DEMO.b, aName: DEMO.aName, bName: DEMO.bName }).catch((e: unknown) => setError(sayError(e)));
      }}>{done ? "Put it to the room" : "They’re still going…"}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}

function Talk({ me }: { me: Me }) {
  const pass = useAction(api.voice.listenPass);
  const wrapUp = useAction(api.voice.wrapUp);
  const hear = useMutation(api.argue.hear);
  const [state, setState] = useState<"idle" | "starting" | "on" | "thinking">("idle");
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState("");
  const mic = useRef<Listening | null>(null);
  const gone = useRef(false);
  const finishRef = useRef<() => void>(() => {});

  // Share the words with the room, twice a second at most.
  useEffect(() => {
    if (state !== "on" || !text) return;
    const t = setTimeout(() => void hear({ ...me, transcript: text }).catch(() => {}), 500);
    return () => clearTimeout(t);
  }, [text, state]); // eslint-disable-line

  useEffect(() => {
    gone.current = false;
    return () => { gone.current = true; void mic.current?.stop(); };
  }, []);
  useEffect(() => {
    if (state !== "on") return;
    const t = setTimeout(() => finishRef.current(), 60_000);
    return () => clearTimeout(t);
  }, [state]);

  async function start() {
    setError("");
    setText("");
    setState("starting");
    try {
      const m = await listen(() => pass(me), setText, () => { mic.current = null; finishRef.current(); });
      if (gone.current) return void m.stop();
      mic.current = m;
      setState("on");
    } catch (e) {
      setState("idle");
      setTyping(true);
      setError(e instanceof DOMException ? "We can’t use the microphone here. Type it instead." : sayError(e));
    }
  }
  async function finish() {
    if (state === "thinking") return;
    setState("thinking");
    const m = mic.current;
    mic.current = null;
    const heard = (m ? await m.stop() : "") || text;
    try {
      await wrapUp({ ...me, transcript: heard });
    } catch (e) {
      setError(sayError(e));
      setState("idle");
    }
  }
  finishRef.current = () => void finish();

  return (
    <section>
      <h1>{state === "on" ? "Go on, then." : "What are you arguing about?"}</h1>
      <p className="heard" aria-live="off">{text || (state === "on" ? "Listening…" : "Put the phone or laptop between you and both have your say. Facts work best.")}</p>
      <div className="row">
        {state === "on"
          ? <button className="btn big" onClick={() => void finish()}>We’re done</button>
          : <button className="btn big" disabled={state !== "idle"} onClick={() => void start()}>{state === "starting" ? "Starting…" : state === "thinking" ? "Working out who said what…" : "Start arguing"}</button>}
        {state === "idle" && !typing && <button className="btn ghost" onClick={() => setTyping(true)}>Type it instead</button>}
      </div>
      {typing && state !== "on" && (
        <form className="typed" onSubmit={(e) => { e.preventDefault(); void finish(); }}>
          <label htmlFor="typed">Both sides, in your own words</label>
          <textarea id="typed" rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Sam says Big Ben is the clock tower. Jo says it’s only the bell." />
          <button className="btn" disabled={state !== "idle" || text.trim().length < 10}>Use this</button>
        </form>
      )}
      <p className="small">Your voices go to AssemblyAI to become words. We keep the words for a day and never the sound.</p>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}

function Check({ room, me }: { room: Room; me: Me }) {
  const open = useMutation(api.argue.openVote);
  const again = useMutation(api.argue.again);
  const [f, setF] = useState({ question: room.question, a: room.a, b: room.b, aName: "", bName: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const box = (k: keyof typeof f, label: string, max: number, placeholder = "") => (
    <label className={`field ${k}`}>{label}<input value={f[k]} maxLength={max} placeholder={placeholder} onChange={set(k)} /></label>
  );
  return (
    <form className="check" onSubmit={(e) => {
      e.preventDefault();
      setBusy(true);
      open({ ...me, ...f }).catch((x: unknown) => { setError(sayError(x)); setBusy(false); });
    }}>
      <h1>{room.question ? "Have we got this right?" : "We didn’t catch two clear sides."}</h1>
      <p>{room.question ? "Fix anything we misheard. This is what we’ll look up." : "Fill it in and we’ll look it up."}</p>
      {box("question", "The question", 200)}
      <div className="two">
        <fieldset className="a"><legend>One side</legend>{box("aName", "Name", 24, "Sam")}{box("a", "Says", 120)}</fieldset>
        <fieldset className="b"><legend>The other</legend>{box("bName", "Name", 24, "Jo")}{box("b", "Says", 120)}</fieldset>
      </div>
      <div className="row">
        <button className="btn big" disabled={busy || !f.question.trim() || !f.a.trim() || !f.b.trim()}>Put it to the room</button>
        <button type="button" className="btn ghost" onClick={() => void again(me)}>Argue again</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}
