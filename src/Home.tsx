import { useMutation, useQuery } from "convex/react";
import { lazy, Suspense, useEffect } from "react";
import { api } from "../convex/_generated/api";
import type { PersonId } from "../shared/game";
import { TITLE } from "../shared/title";
import { Signal, Top, useArrive, useJob, useScene, useWarm } from "./bits";
import { fresh, playerKey } from "./keys";
import { CLOSED, PEOPLE_IDS, WHO, type Go } from "./types";

// Only the front door's needed straight away. The rest comes along behind it.
export const loadPlay = () => import("./Play");
const Mantelpiece = lazy(async () => ({ default: (await import("./Mantelpiece")).Mantelpiece }));
const Street = lazy(async () => ({ default: (await import("./Notes")).Street }));

export function useStart(go: Go) {
  const start = useMutation(api.games.start), job = useJob(), warm = useWarm();
  const answer = (person: PersonId) => void job.run(async () => {
    await Promise.all([loadPlay(), warm()]); // the clock starts when they do, so be ready first
    const { code } = await start({ key: playerKey(), person });
    fresh.add(code);
    go(`/d/${code}`);
  });
  return { answer, busy: job.busy, error: job.error };
}

export function Home({ go }: { go: Go }) {
  const { answer, busy, error } = useStart(go);
  const cards = useQuery(api.games.cards, { key: playerKey() });
  useScene(CLOSED);
  useEffect(() => { void loadPlay().catch(() => {}); }, []);
  return (
    <>
      <section className="front">
        <Top go={go} />
        <div className="pitch">
          <h1>{TITLE}</h1>
          <p>You’ve forgotten his name. You’ve known him six years. Your partner’s 90 seconds away and you’ll have to introduce them.</p>
        </div>
        <div className="knock">
          <Signal />{error}
          <button className="btn main huge" disabled={busy} onClick={() => answer("neighbour")}>{busy ? "Coming…" : "Answer the door"}</button>
          <button className="btn" onClick={() => go("/friend")}>Play a friend</button>
        </div>
      </section>
      <div className="below">
        {cards && cards.length > 0 && (
          <section>
            <h2>On your mantelpiece</h2>
            <Suspense><Mantelpiece cards={cards} /></Suspense>
            <h2>Who’s at the door?</h2>
            <div className="people">{PEOPLE_IDS.map((id) => <button key={id} className="btn person" disabled={busy} onClick={() => answer(id)}><b>{WHO[id].title}</b><span>{WHO[id].about}</span></button>)}</div>
          </section>
        )}
        <Suspense><Street person="neighbour" small /></Suspense>
        <section>
          <h2>How it works</h2>
          <ol className="steps">
            <li>Ask something <b>clever</b> and he’ll let a clue slip.</li>
            <li>Ask something <b>clumsy</b> and he gets suspicious. Three raised eyebrows and he’s rumbled you.</li>
            <li>Then say, <b>“This is…”</b> Get it wrong and there’s gunge.</li>
          </ol>
        </section>
        <footer><a href="/how">How it works</a><a href="/privacy">Privacy</a><a href="/credits">Credits</a></footer>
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
