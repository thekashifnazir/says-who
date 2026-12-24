import usePresence from "@convex-dev/presence/react";
import { useAction, useMutation, useQuery } from "convex/react";
import QRCode from "qrcode";
import * as Sentry from "@sentry/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api } from "../convex/_generated/api";
import { DEMO } from "../shared/demo";
import { Bar, Search } from "./Crowd";
import { playerKey } from "./keys";
import { listen, type Listening } from "./listen";
import { Reveal } from "./Reveal";
import { sayError, type Player, type Room } from "./types";
import { Vote } from "./Vote";

type Me = { code: string; ownerKey: string };
/** Each step draws its middle, and says which button belongs in the bar at the bottom. */
type Step = { room: Room; me: Me; run: (job: Promise<unknown>) => void; bar: (buttons: ReactNode) => ReactNode };

export function Stage({ room, ownerKey }: { room: Room; ownerKey: string }) {
  const [error, setError] = useState("");
  const remove = useMutation(api.presence.remove);
  const here = usePresence(api.presence, room.code, "host");
  const mine = useQuery(api.votes.mine, { code: room.code, key: playerKey() }); // the host can play on this screen too
  const online = useMemo(() => new Set([...(here ?? []).filter((p) => p.online).map((p) => p.userId), ...(mine ? [mine.playerId] : [])]), [here, mine]);
  const me = { code: room.code, ownerKey };
  const run = (job: Promise<unknown>) => { setError(""); job.catch((e: unknown) => setError(sayError(e))); };
  const onRemove = (playerId: Player["id"]) => run(remove({ ...me, playerId }));
  const bar = (buttons: ReactNode) => (
    <Bar room={room} online={online} onRemove={onRemove}>
      {error && <p className="error" role="alert">{error}</p>}
      {buttons}
    </Bar>
  );
  const step = { room, me, run, bar };
  return (
    <main className={`stage ${room.phase}`}>
      <header>
        <p className="brand">Says Who?{room.number > 1 ? <span className="code">Round {room.number}</span> : null}</p>
        {(room.phase === "vote" || room.phase === "proof") && <h1 className="question">{room.question}</h1>}
        <Invite code={room.code} />
      </header>
      {room.phase === "talk" && (room.demo ? <DemoTalk key={room.roundId} {...step} /> : <Talk key={room.roundId} {...step} />)}
      {room.phase === "check" && <Check key={room.roundId} {...step} />}
      {room.phase === "vote" && <Voting {...step} />}
      {room.phase === "proof" && <After {...step} />}
    </main>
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

function DemoTalk({ me, run, bar }: Step) {
  const open = useMutation(api.argue.openVote);
  const [shown, setShown] = useState(1);
  const done = shown >= DEMO.lines.length;
  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => setShown((n) => n + 1), 1700);
    return () => clearTimeout(t);
  }, [shown, done]);
  const { question, a, b, aName, bName } = DEMO;
  return (
    <>
      <section className="body">
        <p className="small">A scripted argument, so you don’t need a microphone</p>
        <ol className="lines">
          {DEMO.lines.slice(0, shown).map((l, i) => ({ l, i })).slice(-3).map(({ l, i }) => (
            <li key={i} className={l.side}><span className="who">{l.side === "a" ? aName : bName}</span>{l.text}</li>
          ))}
        </ol>
      </section>
      {bar(<button className="btn big" disabled={!done} onClick={() => run(open({ ...me, question, a, b, aName, bName }))}>{done ? "Put it to the room" : "They’re still going…"}</button>)}
    </>
  );
}

function Talk(step: Step) {
  const { me, run, bar } = step;
  const giveUsOne = useMutation(api.argue.giveUsOne);
  const pass = useAction(api.voice.listenPass);
  const wrapUp = useAction(api.voice.wrapUp);
  const [state, setState] = useState<"idle" | "starting" | "on" | "thinking">("idle");
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState("");
  const mic = useRef<Listening | null>(null);
  const gone = useRef(false);
  const finishRef = useRef<() => void>(() => {});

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
      if (gone.current) return;
      // Fixed words only. Never what anybody said.
      if (!(e instanceof DOMException && e.name === "NotAllowedError")) Sentry.captureMessage("mic-failed", "warning");
      setState("idle");
      setTyping(true);
      setError(e instanceof DOMException ? "We can’t use the microphone here. Type it instead." : sayError(e));
    }
  }
  async function finish() {
    if (state !== "on") return;
    setState("thinking");
    const m = mic.current;
    mic.current = null;
    const heard = (m ? await m.stop() : "") || text;
    try {
      await wrapUp({ ...me, transcript: heard });
    } catch (e) {
      setError(sayError(e));
      setState("idle");
      setTyping(true);
    }
  }
  finishRef.current = () => void finish();

  if (typing) return <Check {...step} said={text} trouble={error} onBack={() => { setError(""); setTyping(false); }} />;
  return (
    <>
      <section className="body">
        <h1>{state === "on" ? "Go on, then." : "What are you arguing about?"}</h1>
        <p className="heard" aria-live="off">{text || (state === "on" ? "Listening…" : "Put the phone or laptop between you and both have your say. Facts work best.")}</p>
        <p className="small">Your voices go to AssemblyAI to become words. We never keep the sound.</p>
      </section>
      {bar(
        <>
          {state === "idle" && <button className="btn ghost" onClick={() => run(giveUsOne(me))}>Give us one</button>}
          {state === "idle" && <button className="btn ghost" onClick={() => setTyping(true)}>Type it instead</button>}
          {state === "on"
            ? <button className="btn big" onClick={() => void finish()}>We’re done</button>
            : <button className="btn big" disabled={state !== "idle"} onClick={() => void start()}>{state === "starting" ? "Starting…" : state === "thinking" ? "Working out who said what…" : "Start arguing"}</button>}
        </>,
      )}
    </>
  );
}

/** The question and the two sides: checked after listening, or typed from scratch. */
function Check({ room, me, run, bar, said, trouble, onBack }: Step & { said?: string; trouble?: string; onBack?: () => void }) {
  const open = useMutation(api.argue.openVote);
  const again = useMutation(api.argue.again);
  const [f, setF] = useState({ question: room.question, a: room.a, b: room.b, aName: "", bName: "" });
  const typing = Boolean(onBack);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const box = (k: keyof typeof f, label: string, max: number, placeholder: string, focus = false) => (
    <label className={`field ${k}`}>{label}<input value={f[k]} maxLength={max} placeholder={placeholder} autoFocus={focus} onChange={set(k)} /></label>
  );
  const ready = f.question.trim() && f.a.trim() && f.b.trim();
  return (
    <form className="step" onSubmit={(e) => { e.preventDefault(); if (ready) run(open({ ...me, ...f })); }}>
      <section className="body check">
        <h1>{typing ? "What’s the argument?" : room.question ? "Have we got this right?" : "We couldn’t split that up on our own."}</h1>
        {trouble && <p className="error" role="alert">{trouble}</p>}
        {!typing && <p>{room.question ? "Fix anything we misheard. This is what we’ll look up." : "Tell us the question and what each of you says."}</p>}
        {said && <p className="small">We heard: {said}</p>}
        {box("question", "The question", 200, "Is Big Ben the bell or the tower?", true)}
        <div className="two">
          <fieldset className="a"><legend>One side</legend>{box("aName", "Name", 24, "Sam")}{box("a", "Says", 120, "The tower")}</fieldset>
          <fieldset className="b"><legend>The other</legend>{box("bName", "Name", 24, "Jo")}{box("b", "Says", 120, "The bell")}</fieldset>
        </div>
      </section>
      {bar(
        <>
          <button type="button" className="btn ghost" onClick={() => (onBack ? onBack() : run(again(me)))}>{typing ? "Say it instead" : "Argue again"}</button>
          <button className="btn big" disabled={!ready}>Put it to the room</button>
        </>,
      )}
    </form>
  );
}

function Voting({ room, me, run, bar }: Step) {
  const reveal = useMutation(api.votes.reveal);
  const join = useMutation(api.presence.join);
  const mine = useQuery(api.votes.mine, { code: room.code, key: playerKey() });
  const [here, setHere] = useState(false);
  const failed = room.search?.step === "failed";
  useEffect(() => { if (failed) Sentry.captureMessage("search-failed", "error"); }, [failed]);
  const ready = room.search?.step === "done" || failed;
  const playHere = here || Boolean(mine) || (room.demo && room.players.length === 0);
  return (
    <>
      <section className="body">
        {playHere
          ? <Vote room={room} mine={mine} join={() => join({ code: room.code, key: playerKey(), name: "Host" })} />
          : <div className="sides">{(["a", "b"] as const).map((s) => (
              <div key={s} className={`side ${s}`}>{room.aName && <span className="who">{s === "a" ? room.aName : room.bName} says</span>}<span className="claim">{s === "a" ? room.a : room.b}</span></div>
            ))}</div>}
        <Search room={room} />
      </section>
      {bar(
        <>
          {!playHere && <button className="btn ghost" onClick={() => setHere(true)}>Pick on this screen</button>}
          <button className="btn big" disabled={!ready} onClick={() => run(reveal(me))}>{failed ? "See what happened" : ready ? "Show the proof" : "Still looking…"}</button>
        </>,
      )}
    </>
  );
}

function After({ room, me, run, bar }: Step) {
  const next = useMutation(api.argue.next);
  const done = (room.reveal?.beat ?? 0) >= 3;
  return (
    <>
      <Reveal room={room} />
      {bar(done && <button className="btn big" onClick={() => run(next(me))}>{room.demo ? "Now settle one of ours" : "Next argument"}</button>)}
    </>
  );
}
