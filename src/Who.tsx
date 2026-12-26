import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import type { GuestSeen } from "../shared/game";
import { STEPS, type GuestStep } from "../shared/guest";
import { NO_SIGNAL, Signal, Top, useArrive, useJob, useOffline, useScene } from "./bits";
import { Knocks, useKnocks, useStart } from "./Home";
import { forgetting, playerKey } from "./keys";
import { useMusic } from "./music";
import { useRoomAboveKeyboard } from "./Play";
import { TalkBox } from "./Talk";
import { bodyOf, CLOSED, themOf, type Go } from "./types";
import "./who.css";

/** "Who have you forgotten?" You say who. Then there's somebody behind the glass, and then there's a knock. */
export function Who({ code, go }: { code?: string; go: Go }) {
  useRoomAboveKeyboard();
  return code ? <Coming code={code} go={go} /> : <Ask go={go} />;
}

/** What the button says, and what it asks for. */
const LIKE = [["My dentist. Ferrets.", "My dentist. Really into ferrets."], ["Lollipop lady. Karate.", "The lollipop lady. Really into karate."], ["Chip shop man. Ballroom.", "The man from the chip shop. Really into ballroom dancing."]] as const;
type Sorry = { say: string; instead: string };

/** Asks for somebody. If it can't be them, it's one tap to have the one we suggest. */
function useForgot(go: Go) {
  const forgot = useMutation(api.guests.forgot), job = useJob(), [sorry, setSorry] = useState<Sorry | null>(null);
  const ask = (words: string) => job.run(async () => {
    setSorry(null);
    const said = await forgot({ key: playerKey(), words });
    if ("code" in said) go(`/who/${said.code}`); else setSorry(said.sorry);
  });
  return { ...job, ask, sorry, clear: () => setSorry(null) };
}

function Ask({ go }: { go: Go }) {
  const { ask, busy, error, sorry, clear } = useForgot(go), start = useStart(go), five = useQuery(api.guests.ready), offline = useOffline(), title = useArrive<HTMLHeadingElement>(), off = busy || start.busy;
  useScene(CLOSED);
  useMusic(off ? null : "door");
  useEffect(forgetting, []);
  return (
    <section className="front welcome forget">
      <Top go={go} />
      <h1 ref={title} tabIndex={-1} className="logo">Who have you forgotten?</h1>
      <div className="sheet">
        {sorry ? <Instead sorry={sorry} busy={busy} onYes={() => void ask(sorry.instead)} onNo={clear} /> : <>
          <p>Who are they, and what do they love?</p>
          <Signal />{error}{start.error}
          <TalkBox both label="Hold and say who" placeholder="My dentist. Ferrets." send="Go" wait={offline ? NO_SIGNAL : busy ? "One second…" : undefined} onSay={ask} />
          <div className="like" role="group" aria-label="Try one of these">{LIKE.map(([says, asks]) => <button key={says} type="button" className="chip" disabled={off} onClick={() => void ask(asks)}>{says.split(/(?<=\.) /).map((s) => <span key={s}>{s}</span>)}</button>)}</div>
          {five && <div className="five"><h2>Or somebody who’s here now</h2><ul>{five.map(({ code, guest }) => <li key={code}><button type="button" className="btn" disabled={off} onClick={() => start.answer("guest", code)}><b>{guest.title}</b><span>{guest.line}</span></button></li>)}</ul></div>}
        </>}
      </div>
    </section>
  );
}

const Instead = ({ sorry, busy, onYes, onNo }: { sorry: Sorry; busy: boolean; onYes: () => void; onNo: () => void }) => {
  const words = useArrive<HTMLParagraphElement>();
  return <div className="instead"><p ref={words} tabIndex={-1} role="alert">{sorry.say}</p><div className="go"><button type="button" className="btn main huge" disabled={busy} onClick={onYes}>{busy ? "One second…" : "Go on, then"}</button><button type="button" className="btn" disabled={busy} onClick={onNo}>Somebody else</button></div></div>;
};

const HOLDING: Record<GuestSeen["look"]["holds"], string> = { parcel: "a parcel", mug: "a mug", clipboard: "a clipboard", toolbox: "a toolbox", tray: "a tray", instrument: "an instrument", ball: "a ball", book: "a book", plant: "a plant", bag: "a bag", umbrella: "an umbrella", basket: "a basket" };
type Row = { step: GuestStep; text: string; done: boolean; fact?: { text: string; site: string; url: string } };
type Making = { topic: string; steps: { step: GuestStep }[]; guest: GuestSeen | null; fact: Row["fact"] | null };

/** What's happened so far, and what's going on now. A line's only ticked when the server says it's done. */
export function rows({ topic, steps, guest, fact }: Making): Row[] {
  const has = (s: GuestStep) => steps.some((t) => t.step === s), about = topic || "them", out: Row[] = [{ step: "heard", text: topic ? `Into ${topic}. Leave it with us.` : "Right. Leave it with us.", done: true }];
  if (fact) out.push({ step: "looked", text: fact.text, done: true, fact });
  // They've been written and dressed without it, so it isn't coming.
  else if (topic && !has("dressed")) out.push({ step: "looked", text: `Finding out about ${about}…`, done: false });
  out.push({ step: "written", text: has("written") ? "They’ve got plenty to say. Sorry." : "Working out what they’d go on about…", done: has("written") });
  if (has("written")) out.push({ step: "dressed", text: has("dressed") ? `Coat on. They’ve picked up ${guest ? HOLDING[guest.look.holds] : "something"}.` : "Looking for their coat…", done: has("dressed") });
  if (has("dressed")) out.push({ step: "voiced", text: has("voiced") ? "Practising hello in the porch…" : "Clearing their throat…", done: false });
  return out;
}

const BEAT = 700; // milliseconds. The last few land together, and it's no show if you can't see them
/** The steps, no faster than anybody can read them. Never ahead of what's really happened. */
function usePaced<T>(steps: T[], live: boolean): T[] {
  const [n, setN] = useState(live ? 1 : steps.length), at = useRef(0);
  useEffect(() => {
    if (n >= steps.length) return;
    const t = setTimeout(() => { at.current = performance.now(); setN(n + 1); }, Math.max(0, BEAT - (performance.now() - at.current)));
    return () => clearTimeout(t);
  }, [n, steps.length]);
  return steps.slice(0, n);
}

function Coming({ code, go }: { code: string; go: Go }) {
  const them = useQuery(api.guests.coming, { code, key: playerKey() }), live = useRef(false);
  if (them?.state === "making") live.current = true;
  if (them === undefined) return <Shut go={go}><p aria-busy="true">Just looking…</p></Shut>;
  if (!them) return <Shut go={go}><h1>They’ve gone.</h1><p>That link’s run out, or it was never right.</p><button className="btn main" onClick={() => go("/who")}>Who have you forgotten?</button></Shut>;
  if (them.state === "sorry" && them.sorry) return <NotThem sorry={them.sorry} go={go} />;
  return <AtTheDoor them={them} live={live.current} go={go} />;
}
type Them = NonNullable<ReturnType<typeof useQuery<typeof api.guests.coming>>>;

function Shut({ go, children }: { go: Go; children: React.ReactNode }) {
  useScene({ ...CLOSED, person: "guest", guest: { made: 0 }, guess: true });
  return <section className="front"><Top go={go} /><div className="pitch">{children}</div></section>;
}

function NotThem({ sorry, go }: { sorry: Sorry; go: Go }) {
  const { ask, busy, error } = useForgot(go);
  useScene(CLOSED);
  return <section className="front welcome forget"><Top go={go} /><div className="sheet">{error}<Instead sorry={sorry} busy={busy} onYes={() => void ask(sorry.instead)} onNo={() => go("/who")} /></div></section>;
}

/** The front door, with somebody taking shape behind the glass. When they're done, they knock, and it's up to you. */
function AtTheDoor({ them, live, go }: { them: Them; live: boolean; go: Go }) {
  const { code, guest, mine, standin } = them, steps = usePaced(them.steps, live), here = them.state === "ready" && steps.length === them.steps.length, words = themOf({ person: "guest", guest });
  const { answer, busy, error } = useStart(go), beat = useKnocks(), report = useMutation(api.guests.report), job = useJob(), dressed = steps.some((s) => s.step === "dressed" || s.step === "knocking");
  const title = useArrive<HTMLHeadingElement>(here);
  useScene({ ...CLOSED, person: "guest", guest: { ...(dressed ? bodyOf(guest).guest : {}), ...(here ? {} : { made: Math.min(steps.length, STEPS.length - 1) }) } });
  useMusic(busy ? null : here ? "door" : null);
  return (
    <section className={`front welcome forget ${here ? "here" : "making"}`}>
      <Top go={go} />
      {here ? <><h1 ref={title} tabIndex={-1} className="logo">{words.title}</h1><Knocks beat={beat} /></> : <h1 className="sr">Somebody’s on their way</h1>}
      <div className="sheet" data-beat={here ? beat : undefined}>
        {!here ? <ol className="ticks" aria-live="polite">{rows({ ...them, steps, fact: steps.some((s) => s.step === "looked") ? them.fact : null }).map((r) => (
          <li key={r.step} className={`${r.done ? "done" : "now"} ${r.fact ? "true" : ""}`}>{r.fact && <b>True!</b>}{r.text}{r.fact && <small>{r.fact.site}</small>}</li>
        ))}</ol> : <>
          <p className="intro">{standin && <span>Yours got lost on the way, so here’s somebody close. </span>}{guest?.line} You’ve forgotten {words.his} name. Act normal.</p>
          <Signal />{error}{job.error}
          <button type="button" className="btn main huge" disabled={busy} onClick={() => answer("guest", code)}>{busy ? "Coming…" : "Answer the door"}</button>
          {mine ? <button type="button" className="link" onClick={() => go("/who")}>Somebody else</button>
            : code.length > 1 && <button type="button" className="link" disabled={job.busy} onClick={() => void job.run(() => report({ code, key: playerKey() }))}>Report this person</button>}
        </>}
      </div>
    </section>
  );
}
