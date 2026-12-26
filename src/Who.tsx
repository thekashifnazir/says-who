import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { STEPS } from "../shared/guest";
import { NO_SIGNAL, Signal, Top, useArrive, useJob, useOffline, useScene } from "./bits";
import { secs } from "./best";
import { Knocks, useKnocks, useStart } from "./Home";
import { forgetting, playerKey } from "./keys";
import { useMusic } from "./music";
import { useRoomAboveKeyboard } from "./Play";
import { Portrait } from "./Portrait";
import { rows } from "./rows";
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
/** Their hall's ready, and there's nobody at the door yet. */
const NOBODY = { ...CLOSED, person: "guest", guest: { made: 0 } } as const;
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
  useScene(NOBODY);
  useMusic(off ? null : "door");
  useEffect(forgetting, []);
  return (
    <section className="front welcome forget">
      <Top go={go} />
      <h1 ref={title} tabIndex={-1} className="logo">Make up your own</h1>
      <div className="sheet">
        {sorry ? <Instead sorry={sorry} busy={busy} onYes={() => void ask(sorry.instead)} onNo={clear} /> : <>
          <p>Say who, and what they love. They’ll knock, and you’ve forgotten their name too. <span className="then">Then dare a friend to get it.</span></p>
          <Signal />{error}{start.error}
          <TalkBox both label="Hold and say who" placeholder="My dentist. Ferrets." send="Go" wait={offline ? NO_SIGNAL : busy ? "One second…" : undefined} onSay={ask} />
          <div className="like" role="group" aria-label="Try one of these">{LIKE.map(([says, asks]) => <button key={says} type="button" className="chip" disabled={off} onClick={() => void ask(asks)}>{says.split(/(?<=\.) /).map((s) => <span key={s}>{s}</span>)}</button>)}</div>
          {five && <div className="five"><h2>Or somebody who’s here now</h2><ul>{five.map(({ code, guest }) => <li key={code}><button type="button" className="btn" disabled={off} onClick={() => start.answer("guest", code)}><Portrait look={guest.look} they={guest.they} size={32} /><span><b>{guest.title}</b>{guest.line.replace(/^Really into (.)/, (_, c: string) => c.toUpperCase())}</span></button></li>)}</ul></div>}
        </>}
      </div>
    </section>
  );
}

const Instead = ({ sorry, busy, onYes, onNo }: { sorry: Sorry; busy: boolean; onYes: () => void; onNo: () => void }) => {
  const words = useArrive<HTMLParagraphElement>();
  return <div className="instead"><p ref={words} tabIndex={-1} role="alert">{sorry.say}</p><div className="go"><button type="button" className="btn main huge" disabled={busy} onClick={onYes}>{busy ? "One second…" : "Go on, then"}</button><button type="button" className="btn" disabled={busy} onClick={onNo}>Somebody else</button></div></div>;
};

const BEAT = 700, QUICK = 200; // milliseconds between them, and once they're really at the door. Long enough to see, and no longer
/** The steps, no faster than anybody can read them. Never ahead of what's really happened. */
function usePaced<T>(steps: T[], live: boolean, ready: boolean): T[] {
  const [n, setN] = useState(live ? 1 : steps.length), at = useRef(0);
  useEffect(() => {
    if (n >= steps.length) return;
    const t = setTimeout(() => { at.current = performance.now(); setN(n + 1); }, Math.max(0, (ready ? QUICK : BEAT) - (performance.now() - at.current)));
    return () => clearTimeout(t);
  }, [n, steps.length, ready]);
  return steps.slice(0, n);
}

function Coming({ code, go }: { code: string; go: Go }) {
  const them = useQuery(api.guests.coming, { code, key: playerKey() }), live = useRef(false), [told, setTold] = useState(false);
  if (them?.state === "making") live.current = true;
  if (them === undefined) return <Shut go={go}><p aria-busy="true">Just looking…</p></Shut>;
  if (told) return <Shut go={go}><h1>Gone for good.</h1><p>Thanks for telling us. Nobody else can open that door now.</p><button className="btn main" onClick={() => go("/")}>Answer another door</button></Shut>;
  if (!them) return <Shut go={go}><h1>They’ve gone.</h1><p>That link’s run out, or it was never right.</p><button className="btn main" onClick={() => go("/who")}>Make up your own</button></Shut>;
  if (them.state === "sorry" && them.sorry) return <NotThem sorry={them.sorry} go={go} />;
  return <AtTheDoor them={them} live={live.current} go={go} onReported={() => setTold(true)} />;
}
type Them = NonNullable<ReturnType<typeof useQuery<typeof api.guests.coming>>>;

function Shut({ go, children }: { go: Go; children: React.ReactNode }) {
  useScene(NOBODY);
  return <section className="front"><Top go={go} /><div className="pitch">{children}</div></section>;
}

function NotThem({ sorry, go }: { sorry: Sorry; go: Go }) {
  const { ask, busy, error } = useForgot(go);
  useScene(NOBODY);
  return <section className="front welcome forget"><Top go={go} /><div className="sheet">{error}<Instead sorry={sorry} busy={busy} onYes={() => void ask(sorry.instead)} onNo={() => go("/who")} /></div></section>;
}

/** The front door, with somebody taking shape behind the glass. When they're done, they knock, and it's up to you. */
function AtTheDoor({ them, live, go, onReported }: { them: Them; live: boolean; go: Go; onReported: () => void }) {
  const { code, guest, mine, standin } = them, best = them.beat, steps = usePaced(them.steps, live, them.state === "ready"), here = them.state === "ready" && steps.length === them.steps.length, words = themOf({ person: "guest", guest });
  const { answer, busy, error } = useStart(go), beat = useKnocks(), report = useMutation(api.guests.report), job = useJob(), dressed = here || steps.some((s) => s.step === "dressed" || s.step === "knocking");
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
          <p className="intro">{!mine && code.length > 1 && <span className="dare">A friend’s dared you. {best ? `They got the name in ${secs(best)}.` : ""} </span>}{standin && <span>Yours got lost on the way, so here’s somebody close. </span>}{guest?.line} You’ve forgotten {words.his} name. Find it out without asking.</p>
          <Signal />{error}{job.error}
          <button type="button" className="btn main huge" disabled={busy} onClick={() => answer("guest", code)}>{busy ? "Coming…" : "Answer the door"}</button>
          {mine ? <button type="button" className="link" onClick={() => go("/who")}>Somebody else</button>
            : code.length > 1 && <button type="button" className="link" disabled={job.busy} onClick={() => void job.run(async () => { await report({ code, key: playerKey() }); onReported(); })}>Report this person</button>}
        </>}
      </div>
    </section>
  );
}
