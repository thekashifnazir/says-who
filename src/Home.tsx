import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { DEMO } from "../shared/demo";
import { OPENER } from "../shared/opener";
import { Internet, Sound } from "./Internet";
import { hostKey, keepHostKey, newHostKey } from "./keys";
import { sayError } from "./types";

/** The first thing you see is a question. Tap a half to answer it. */
export function Home({ autoDemo, go }: { autoDemo: boolean; go: (path: string) => void }) {
  const create = useMutation(api.rooms.create);
  const [side, setSide] = useState<"a" | "b" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const right = side === OPENER.right;
  const { proof } = OPENER;

  async function open(demo: boolean) {
    setBusy(true);
    setError("");
    try {
      const ownerKey = newHostKey();
      const made = await create({ ownerKey, demo, ...(demo ? { crowd: true } : {}) });
      keepHostKey(made, ownerKey);
      if (hostKey(made)) go(`/r/${made}`);
    } catch (e) {
      setError(sayError(e));
      setBusy(false);
    }
  }
  const play = (
    <div className="row">
      <button className="btn big main" onClick={() => go("/solo")}>Play on my own</button>
      <button className="btn big" disabled={busy} onClick={() => void open(false)}>Play with friends</button>
      <button className="btn big" disabled={busy} onClick={() => void open(true)}>One-minute demo</button>
    </div>
  );

  return (
    <main className="home">
      <section className={`hero ${side ? "answered" : ""}`}>
        <header className="top"><p className="brand">Says Who?</p><button className="sound joinlink" onClick={() => { const box = document.getElementById("code"); box?.focus({ preventScroll: true }); box?.scrollIntoView({ block: "center" }); }}>Got a code?</button><Sound /></header>
        <h1>{OPENER.question}</h1>
        <div className="halves" role="group" aria-label="Pick a side">
          {(["a", "b"] as const).map((s) => (
            <button key={s} className={`half ${s} ${side && s === OPENER.right ? "won" : ""}`} aria-pressed={side === s} disabled={side !== null} onClick={() => setSide(s)}><small>{s === "a" ? OPENER.aName : OPENER.bName} says</small>{OPENER[s]}</button>
          ))}
        </div>
        <Internet moment={!side ? "hello" : right ? "soloright" : "solowrong"} id={`home-${side ?? "start"}`} />
        {side && (
          <figure className="clipping" aria-live="polite">
            <blockquote cite={proof.url}><mark>{proof.quote}</mark></blockquote>
            <figcaption><a href={proof.url} target="_blank" rel="noreferrer">{proof.site}</a><span>{right ? "You beat the internet to it." : "The internet wins that one."}</span></figcaption>
          </figure>
        )}
        <div className="pitchline">
          {!side && <p className="lede">Settle any argument with the exact line that proves it. But can you get there before the internet does?</p>}
          {play}
          {error && <p className="error" role="alert">{error}</p>}
        </div>
      </section>

      <section className="band friends">
        <div>
          <h2>Settle it in front of everyone</h2>
          <p>Two of you argue out loud. Everyone else picks a side on their phone. Then the exact line that settles it goes up on the big screen.</p>
          <p>No right answer? Then it’s force of will. One last pitch each, everybody votes again, and whoever changes the most minds wins.</p>
          {autoDemo && <div className="row"><button className="btn main" disabled={busy} onClick={() => void open(true)}>Start the demo</button></div>}
          <form className="join" onSubmit={(e) => { e.preventDefault(); if (/^[a-z]{4}$/i.test(code)) go(`/r/${code.toUpperCase()}`); }}>
            <label htmlFor="code">Got a room code?</label>
            <input id="code" value={code} maxLength={4} autoComplete="off" autoCapitalize="characters" placeholder="BCDF" onChange={(e) => setCode(e.target.value)} />
            <button className="btn" disabled={!/^[a-z]{4}$/i.test(code)}>Join</button>
          </form>
        </div>
        <ol className="lines" aria-label="Part of the demo argument">
          {DEMO.lines.slice(-3).map((l) => <li key={l.text} className={l.side}><span className="who">{l.side === "a" ? DEMO.aName : DEMO.bName}</span>{l.text}</li>)}
        </ol>
      </section>

      <section className="band how">
        <h2>Why you can’t argue with it</h2>
        <dl>
          <div><dt>It shows you the line</dt><dd>You get a sentence from a real page, with the link. Never just an AI’s word for it.</dd></div>
          <div><dt>The line has to be there</dt><dd>Our code looks for it on the page, word for word. If it isn’t there, it’s thrown out.</dd></div>
          <div><dt>It says when it can’t</dt><dd>Matters of taste, or pages that disagree, get “can’t settle this one”.</dd></div>
        </dl>
        <p className="small">It can still be wrong. The web can be wrong. Follow the link and see for yourself.</p>
      </section>

      <footer className="foot">
        <p>Made by <a href="https://kashifnazir.com">Kashif Nazir</a> for Build Break. Runs on Convex, Firecrawl, AssemblyAI, Tavily and Claude. The internet’s voice is AI, made with ElevenLabs.</p>
        <p>When you argue out loud, AssemblyAI turns your voices into words. We use its European servers, where it says it doesn’t train on them. If AssemblyAI is down, ElevenLabs does it instead, and not on European servers. We don’t keep the sound. The words go to Claude to find the question, and the question goes to Tavily or Firecrawl to search the web. Rooms are deleted after about a day, and solo games after 30. We keep a scrambled number for your internet connection, so one person can’t use up everybody’s searches. Best for adults and older teens.</p>
      </footer>
    </main>
  );
}
