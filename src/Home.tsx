import { ALL_FRONTS } from "../shared/fronts";
import type { AnyCard } from "../shared/guestfronts";
import { useMutation, useQuery } from "convex/react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { api } from "../convex/_generated/api";
import type { PersonId, Who } from "../shared/game";
import { TITLE } from "../shared/title";
import { Signal, Sound, Top, useArrive, useJob, useScene, useWarm } from "./bits";
import { fresh, hasPlayed, isNew, playerKey } from "./keys";
import { Pair } from "./icons";
import { useMusic } from "./music";
import { inTime, TooSlow } from "./patience";
import { ready } from "./ready";
import { CLOSED, WHO, type Go } from "./types";
import { WhoPicker } from "./WhoPicker";

// Only the front door's needed straight away. The rest comes along behind it.
export const loadPlay = () => import("./Play");
const Mantelpiece = lazy(async () => ({ default: (await import("./Mantelpiece")).Mantelpiece }));
const Street = lazy(async () => ({ default: (await import("./Notes")).Street }));

export function useStart(go: Go) {
  const start = useMutation(api.games.start), leave = useMutation(api.games.leave), job = useJob(), warm = useWarm(), tries = useRef(0);
  useEffect(() => () => { tries.current = -1; }, []);
  const answer = (person: Who, guest?: string) => void job.run(async () => {
    if (!(await ready())) return; // sound and microphone, before their first door
    const mine = ++tries.current;
    await Promise.all([inTime(loadPlay()), warm()]); // the clock starts when they do, so be ready first
    const asked = start({ key: playerKey(), person, ...(guest ? { guest } : {}) }), enter = ({ code }: { code: string }) => { fresh.add(code); hasPlayed(); go(`/d/${code}`); };
    try { enter(await inTime(asked)); } catch (e) {
      // It may still turn up. If they're waiting here, in they go. If they've tapped again or gone, nobody's left standing on the step.
      if (e instanceof TooSlow) void asked.then((late) => (tries.current === mine ? enter(late) : leave({ code: late.code, key: playerKey(), tell: false }))).catch(() => {});
      throw e;
    }
  });
  return { answer, busy: job.busy, error: job.error };
}

/** Counts each round of knocking. The door says when, so the lettering lands with the sound. Odd or even is all the styles need, to start again. */
export function useKnocks(): "none" | "odd" | "even" {
  const [n, setN] = useState(0);
  useEffect(() => {
    const on = (e: Event) => { if ((e as CustomEvent<{ rap: number }>).detail?.rap === 1) setN((k) => k + 1); };
    addEventListener("knock", on);
    return () => removeEventListener("knock", on);
  }, []);
  return n === 0 ? "none" : n % 2 ? "odd" : "even";
}
export const Knocks = ({ beat }: { beat: string }) => <div className="knocks" data-beat={beat} aria-hidden="true"><b>Knock</b><b>Knock!</b></div>;

/** What each of them's been called. It follows whoever you've picked, till you choose somebody else. */
function Board({ who }: { who: PersonId }) {
  const [person, setPerson] = useState(who);
  useEffect(() => setPerson(who), [who]);
  return <Street key={person} person={person} small><WhoPicker small name="board" value={person} onPick={setPerson} /></Street>;
}

/** The new colours open out from whichever face was tapped. Where a browser can't, or motion's off, they're just there. */
function swap(from: HTMLElement, change: () => void) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
  const { left, top, width, height } = from.getBoundingClientRect(), { style } = document.documentElement;
  style.setProperty("--tap-x", `${Math.round(left + width / 2)}px`); style.setProperty("--tap-y", `${Math.round(top + height / 3)}px`);
  const turn = document.startViewTransition(() => flushSync(change));
  turn.ready.catch(() => {}); turn.finished.catch(() => {}); // tapped again before it had finished
}

export function Home({ go }: { go: Go }) {
  const { answer, busy, error } = useStart(go);
  const cards = useQuery(api.games.cards, { key: playerKey() });
  const ours = cards?.filter((c) => (c as AnyCard).person !== "guest") ?? [], theirs = cards?.filter((c) => (c as AnyCard).person === "guest") ?? [];
  const beat = useKnocks(), [who, setWho] = useState<PersonId>(() => window.picked ?? "neighbour");
  const { he, pitch } = WHO[who], [first] = useState(isNew), learn = () => go("/learn");
  useScene({ ...CLOSED, person: who });
  useMusic(busy ? null : "door"); // the microphone opens as soon as they say yes
  useEffect(() => { void loadPlay().catch(() => {}); }, []);
  // Somebody quick pressed a button before any of this was here.
  // /try is for anybody in a hurry: straight to the neighbour, with nothing to choose.
  useEffect(() => { if (/^\/try\/?$/.test(location.pathname)) answer("neighbour"); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const early = window.tapped; delete window.tapped; delete window.picked; if (early === "answer" && !first) answer(who); else if (early === "answer") setTimeout(learn); else if (early) setTimeout(() => go(`/${early}`)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <section className="front welcome">
        <h1 className="logo">{TITLE}</h1>
        <Sound />
        <Knocks beat={beat} />
        <div className={`sheet ${first ? "new" : ""}`} data-beat={beat}>
          <p>{pitch}</p>
          <Signal />{error}
          <WhoPicker name="who" value={who} onPick={(next, from) => swap(from, () => setWho(next))} />
          {/* The first time, the door opens on the practice round by itself. Nobody has to know they need one, and it has a way past it. */}
          {first ? <div className="go"><button className="btn main huge" onClick={learn}>Answer the door</button></div>
          : <div className="go"><button className="btn main huge" disabled={busy} onClick={() => answer(who)}>{busy ? "Coming…" : "Answer the door"}</button><button className="btn" onClick={learn}>Tutorial</button></div>}
          <div className="modes"><button className="mode own" onClick={() => go("/who")}><span>Make up <br />your own</span><i aria-hidden="true" /></button><button className="mode pal" onClick={() => go("/friend")}><Pair /><span>Play a <br />friend</span></button></div>
        </div>
      </section>
      <div className="below">
        <section className="how">
          <h2>How it works</h2>
          <ol className="steps">
            <li><b>Be clever.</b> {he === "he" ? "He" : "She"} lets a clue slip.</li>
            <li><b>Three strikes and the door shuts.</b> Ask {he === "he" ? "his" : "her"} name, or get it wrong, and that’s one.</li>
            <li><b>Say, “This is…”</b> Wrong name? Gunge.</li>
          </ol>
        </section>
        <Suspense><Board who={who} /></Suspense>
        {ours.length > 0 && (
          <section>
            <h2>On your mantelpiece</h2>
            <Suspense><Mantelpiece cards={ours} /></Suspense>
            <p className="collected">{ours.length < ALL_FRONTS ? `${ours.length} of ${ALL_FRONTS} cards. Everybody’s got five to send.` : `All ${ALL_FRONTS} cards. You’re very popular.`}</p>
          </section>
        )}
        {theirs.length > 0 && (
          <section>
            <h2>People you’ve made up</h2>
            <Suspense><Mantelpiece cards={theirs} /></Suspense>
          </section>
        )}
        <footer><a href="/how">How it works</a><a href="/built">How it’s built</a><a href="/street">What the street knows</a><a href="/privacy">Privacy</a><a href="/credits">Credits</a></footer>
      </div>
    </>
  );
}

/** Any address we don't know. */
export function NoSuchDoor({ go }: { go: Go }) {
  const { answer, busy, error } = useStart(go), title = useArrive<HTMLHeadingElement>();
  useScene(CLOSED);
  return (
    <section className="front">
      <Top go={go} />
      <div className="pitch small"><h1 ref={title} tabIndex={-1}>Nobody lives at this address.</h1><p>Well, he does. He won’t say who he is.</p></div>
      <div className="knock"><Signal />{error}<button className="btn main huge" disabled={busy} onClick={() => answer("neighbour")}>{busy ? "Coming…" : "Answer the door"}</button></div>
    </section>
  );
}
