import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { OPENER } from "../shared/opener";
import { Cloud, Internet, Sound } from "./Internet";
import { hostKey, keepHostKey, newHostKey } from "./keys";
import { sayError } from "./types";


const EXAMPLE = { quote: "The face of the famous board game has, in reality, never worn a monocle.", site: "news.uchicago.edu", page: "/pages/6f70cc9613.webp" };

/** One look says what it is. Then a go at it, how it works, and which game to pick. */
export function Home({ go }: { go: (path: string) => void }) {
  const create = useMutation(api.rooms.create);
  const [side, setSide] = useState<"a" | "b" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const right = side === OPENER.right;
  const { proof } = OPENER;

  async function open(kind: "demo" | "quiz" | "argue") {
    const demo = kind === "demo";
    setBusy(true);
    setError("");
    try {
      const ownerKey = newHostKey();
      const made = await create({ ownerKey, demo, ...(demo ? { crowd: true } : {}), ...(kind === "quiz" ? { quiz: true } : {}) });
      keepHostKey(made, ownerKey);
      if (hostKey(made)) go(`/r/${made}`);
    } catch (e) {
      setError(sayError(e));
      setBusy(false);
    }
  }
  const solo = () => go("/solo");
  const friends = () => document.getElementById("pick")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const demo = () => void open("demo");

  const top = (
    <header className="top">
      <p className="brand">Says Who?</p>
      <form className="join" onSubmit={(e) => { e.preventDefault(); if (/^[a-z]{4}$/i.test(code)) go(`/r/${code.toUpperCase()}`); }}>
        <label htmlFor="code">Got a code?</label>
        <input id="code" value={code} maxLength={4} autoComplete="off" autoCapitalize="characters" placeholder="BCDF" onChange={(e) => setCode(e.target.value)} />
        <button className="btn" disabled={!/^[a-z]{4}$/i.test(code)}>Join</button>
      </form>
      <Sound />
    </header>
  );
  const modes = (
    <div className="modes">
      <button className="mode b" onClick={solo}>
        <span className="pic"><img src="/shots/solo.webp" alt="" /></span>
        <strong>Play on your own</strong><span>Five questions people get wrong. Beat the internet, and an AI.</span><small>1 player, 2 minutes</small>
      </button>
      <button className="mode q" disabled={busy} onClick={() => void open("quiz")}>
        <span className="pic"><img src="/shots/quiz.webp" alt="" /></span>
        <strong>Quick quiz with friends</strong><span>Ten questions, no arguing. Everyone answers on their phone.</span><small>2 or more, about 6 minutes</small>
      </button>
      <button className="mode a" disabled={busy} onClick={() => void open("argue")}>
        <span className="pic"><img src="/shots/vote.webp" alt="" /></span>
        <strong>Argue it out</strong><span>Two argue, and score for every mind they change. Then the proof.</span><small>3 or more, with a microphone</small>
      </button>
      <button className="mode w" disabled={busy} onClick={demo}>
        <span className="pic"><img src="/shots/vote2.webp" alt="" /></span>
        <strong>Try the demo</strong><span>Play one round against a pretend crowd.</span><small>1 minute, no microphone</small>
      </button>
    </div>
  );
  const steps = (
    <section className="band steps">
      <h2>How it works</h2>
      <ol>
        <li><div className="row-talk"><p className="said a"><b>Mo</b> He doesn’t.</p><p className="said b"><b>Ellie</b> He does! Everyone knows that.</p><p className="said a"><b>Mo</b> Says who?</p></div><h3>Argue</h3><p>Two of you, out loud.</p></li>
        <li><img src="/shots/vote.webp" alt="A phone asking you to pick a side" /><h3>Vote</h3><p>Everyone picks a side on their phone.</p></li>
        <li><div className="clipping"><blockquote><mark>{EXAMPLE.quote}</mark></blockquote><p className="from">{EXAMPLE.site}</p></div><h3>Prove it</h3><p>The exact line that settles it goes on screen.</p></li>
      </ol>
      <p className="nora"><strong>Why argue?</strong> 100 points for every mind you change, even if you’re wrong.</p>
    </section>
  );
  const rest = (
    <>
      <section className="band made">
        <h2>What does what</h2>
        <dl>
          <div><dt>AssemblyAI</dt><dd>hears who said what</dd></div>
          <div><dt>Tavily</dt><dd>finds the pages</dd></div>
          <div><dt>Claude</dt><dd>looks for the line</dd></div>
          <div><dt>Our code</dt><dd>checks it’s really there</dd></div>
          <div><dt>Firecrawl</dt><dd>photographs the proof</dd></div>
          <div><dt>Convex</dt><dd>keeps every phone in step</dd></div>
        </dl>
      </section>
      <footer className="foot"><p>Made by <a href="https://kashifnazir.com">Kashif Nazir</a> for Build Break</p><nav><a href="/how">How it decides</a><a href="/privacy">Privacy</a><a href="/credits">Credits</a></nav></footer>
    </>
  );
  const says = <><h1>Win the argument. With proof.</h1><p className="lede">The party game that finds the exact line that proves who’s right.</p></>;
  const err = error && <p className="error" role="alert">{error}</p>;

  return (
    <main className="home look1">
      <section className="hero">
        {top}
        <div className="split1">
          <div>{says}
            <div className="row"><button className="btn big main" disabled={busy} onClick={demo}>Try the 1-minute demo</button></div>
            <div className="row pair"><button className="btn" onClick={solo}>Play on your own</button><button className="btn" onClick={friends}>Play with friends</button></div>{err}
          </div>
          <figure className="scene" aria-label="An example: Mo and Ellie argue, and a web page with the proving line lit up says Mo is right">
            <p className="q">Does the Monopoly man wear a monocle?</p>
            <p className="said a"><b>Mo</b> He doesn’t.</p><p className="said b"><b>Ellie</b> He does! Everyone knows that.</p>
            <div className="clipping"><blockquote><mark>{EXAMPLE.quote}</mark></blockquote><img className="page" src={EXAMPLE.page} alt="" /></div><p className="stamp">Mo, you’re right.</p><Cloud mood="pleased" />
          </figure>
        </div>
      </section>
      <section className={`tryone ${side ? "answered" : ""}`}>
        <h2>Try one. {OPENER.question}</h2>
        <div className="halves" role="group" aria-label="Pick a side">
          {(["a", "b"] as const).map((s) => (
            <button key={s} className={`half ${s} ${side && s === OPENER.right ? "won" : ""}`} aria-pressed={side === s} disabled={side !== null} onClick={() => setSide(s)}>{OPENER[s]}</button>
          ))}
        </div>
        <Internet moment={side ? (right ? "soloright" : "solowrong") : null} say={side ? undefined : "I’m the internet. I know everything. Off you go."} id={`home-${side ?? "start"}`} />
        {side && (
          <figure className="clipping" aria-live="polite">
            <blockquote cite={proof.url}><mark>{proof.quote}</mark></blockquote>
            <figcaption><a href={proof.url} target="_blank" rel="noreferrer">{proof.site}</a><span>{right ? "You beat the internet to it." : "The internet wins that one."}</span></figcaption>
          </figure>
        )}
      </section>
      {steps}<section className="band pick" id="pick"><h2>Pick a game</h2>{modes}</section>{rest}
    </main>
  );
}
