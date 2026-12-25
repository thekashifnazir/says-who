import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { Sound } from "./Internet";
import { hostKey, keepHostKey, keepLive, newHostKey } from "./keys";
import { wake } from "./listen";
import { Opening } from "./studio/Opening";
import { sayError } from "./types";

const EXAMPLE = { quote: "The face of the famous board game has, in reality, never worn a monocle.", site: "news.uchicago.edu" };

/** One look says what it is. Then a go at it, how it works, and which game to pick. */
export function Home({ go, live = false }: { go: (path: string) => void; live?: boolean }) {
  const create = useMutation(api.rooms.create);
  const [friends, setFriends] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");

  async function open(kind: "demo" | "quiz" | "argue" | "live" | "own" | "rival") {
    const demo = kind === "demo";
    setBusy(true);
    setError("");
    try {
      const ownerKey = newHostKey();
      const made = await create({ ownerKey, demo, ...(demo ? { crowd: true } : {}), ...(kind === "quiz" ? { quiz: true } : {}) });
      keepHostKey(made, ownerKey);
      if (kind === "live" || kind === "own" || kind === "rival") keepLive(made, kind === "live" ? "clip" : kind);
      if (hostKey(made)) go(`/r/${made}`);
    } catch (e) {
      setError(sayError(e));
      setBusy(false);
    }
  }
  const solo = () => go("/solo");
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
        <span className="pic"><img src="/shots/argue.webp" alt="" /></span>
        <strong>Argue it out</strong><span>Two argue, and score for every mind they change. Then the proof.</span><small>3 or more, with a microphone</small>
      </button>
      <button className="mode r" disabled={busy} onClick={() => void open("rival")}>
        <span className="pic"><img src="/shots/rival.webp" alt="" /></span>
        <strong>Argue with an AI</strong><span>Nobody about? Roxy argues back, out loud. Win over the jury, then see who’s right.</span><small>1 player, 2 minutes, mic or keyboard</small>
      </button>
      <button className="mode w" disabled={busy} onClick={() => void open("own")}>
        <span className="pic"><img src="/shots/gunge.webp" alt="" /></span>
        <strong>Settle your own</strong><span>Type both sides of an argument. It finds the proof while you wait.</span><small>1 person, about 20 seconds</small>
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
      <footer className="foot"><p>Made by <a href="https://kashifnazir.com">Kashif Nazir</a> for Build Break</p><nav><a href="/how">How it works</a><a href="/privacy">Privacy</a><a href="/credits">Credits</a></nav></footer>
  );
  const err = error && <p className="error" role="alert">{error}</p>;

  const ways = (
    <>
      {err}
      {friends ? (
        <>
          <button className="btn big q" autoFocus disabled={busy} onClick={() => void open("quiz")}>Quick quiz</button>
          <button className="btn big q" disabled={busy} onClick={() => void open("argue")}>Argue it out</button>
          <button className="btn big a" disabled={busy} onClick={() => void open("rival")}>Argue with an AI</button>
          <button className="btn" onClick={solo}>Solo quiz</button>
          <button className="btn" onClick={() => setFriends(false)}>Back</button>
        </>
      ) : (
        <>
          {live && <button className="btn big main" disabled={busy} onClick={() => { wake(); void open("live"); }}>Watch it settle one, live</button>}
          <button className={live ? "btn" : "btn big main"} disabled={busy} onClick={demo}>Try the 1-minute demo</button>
          <button className="btn" disabled={busy} onClick={() => void open("own")}>Settle your own</button>
          <button className="btn" onClick={() => setFriends(true)}>Play a game</button>
          {!live && <button className="plainlink really" disabled={busy} onClick={() => { wake(); void open("live"); }}>Or watch it settle a real one, live</button>}
        </>
      )}
    </>
  );

  return (
    <main className="home">
      <Opening top={top} ways={ways} />
      {steps}<section className="band pick" id="pick"><h2>Pick a game</h2>{modes}</section>{rest}
    </main>
  );
}
