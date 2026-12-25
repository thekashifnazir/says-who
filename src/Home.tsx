import { useMutation } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { Sound } from "./Internet";
import { hostKey, keepHostKey, keepLive, newHostKey } from "./keys";
import { wake } from "./listen";
import { Opening } from "./studio/Opening";
import { sayError } from "./types";

const EXAMPLE = { quote: "The face of the famous board game has, in reality, never worn a monocle.", site: "news.uchicago.edu" };

/** One look says what it is. Then a go at it, how it works, and which game to pick. */
export function Home({ go, live = false }: { go: (path: string) => void; /** Straight to two AIs arguing. */ live?: boolean }) {
  const create = useMutation(api.rooms.create);
  const [friends, setFriends] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");

  async function open(kind: "argue" | "live" | "rival") {
    setBusy(true);
    setError("");
    try {
      const ownerKey = newHostKey();
      const made = await create({ ownerKey, demo: false });
      keepHostKey(made, ownerKey);
      if (kind !== "argue") keepLive(made, kind === "live" ? "clip" : kind);
      if (hostKey(made)) go(`/r/${made}`);
    } catch (e) {
      setError(sayError(e));
      setBusy(false);
    }
  }
  const dare = () => go("/d");
  const sent = useRef(false);
  useEffect(() => { if (live && !sent.current) { sent.current = true; void open("live"); } }, [live]); // eslint-disable-line react-hooks/exhaustive-deps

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
      <button className="mode w" onClick={dare}>
        <span className="pic"><img src="/shots/dare.webp" alt="" /></span>
        <strong>Settle it by link</strong><span>They’re not in the room? Send them a link. The proof opens for both of you at once.</span><small>2 people, any two phones</small>
      </button>
      <button className="mode a" disabled={busy} onClick={() => void open("argue")}>
        <span className="pic"><img src="/shots/argue.webp" alt="" /></span>
        <strong>Argue it out</strong><span>All in one room? Two argue out loud, everyone votes, then the proof.</span><small>3 or more, with a microphone</small>
      </button>
      <button className="mode r" disabled={busy} onClick={() => void open("rival")}>
        <span className="pic"><img src="/shots/rival.webp" alt="" /></span>
        <strong>Argue with an AI</strong><span>Nobody about? Roxy argues back, out loud. Win over the jury, then see who’s right.</span><small>1 player, 2 minutes, mic or keyboard</small>
      </button>
    </div>
  );
  const steps = (
    <section className="band steps">
      <h2>How it works</h2>
      <ol>
        <li><div className="row-talk"><p className="said a"><b>Mo</b> He doesn’t wear a monocle.</p><p className="said b"><b>Ellie</b> He does! Everyone knows that.</p><p className="said a"><b>Mo</b> Says who?</p></div><h3>Send your side</h3><p>Type it, or paste the chat. Agree what the loser has to do.</p></li>
        <li><img src="/shots/sealed.webp" alt="A phone showing a sealed yellow envelope" /><h3>They lock in</h3><p>The proof’s already found, and sealed. Nobody can peek.</p></li>
        <li><div className="clipping"><blockquote><mark>{EXAMPLE.quote}</mark></blockquote><p className="from">{EXAMPLE.site}</p></div><h3>It opens for you both</h3><p>The exact line from a real page. Word for word.</p></li>
      </ol>
      <p className="nora"><strong>Why not ask a chatbot?</strong> They tend to side with whoever’s asking. In <a href="https://arxiv.org/abs/2505.13995">one study</a> of people’s rows, they told both sides they weren’t in the wrong 48% of the time.</p>
    </section>
  );
  const rest = (
      <footer className="foot"><p>Made by <a href="https://kashifnazir.com">Kashif Nazir</a> for Build Break</p><nav><a href="/solo">Solo quiz</a><a href="/how">How it works</a><a href="/privacy">Privacy</a><a href="/credits">Credits</a></nav></footer>
  );
  const err = error && <p className="error" role="alert">{error}</p>;

  const ways = (
    <>
      {err}
      {friends ? (
        <>
          <span className="picking" hidden />
          <button className="btn q" autoFocus disabled={busy} onClick={() => void open("argue")}>Argue with friends here</button>
          <button className="btn a" disabled={busy} onClick={() => void open("rival")}>Argue with an AI</button>
          <button className="btn a" disabled={busy} onClick={() => { wake(); void open("live"); }}>Watch two AIs argue</button>
          <button className="btn" onClick={() => setFriends(false)}>Back</button>
        </>
      ) : (
        <>
          <button className="btn big main" onClick={dare}>Settle an argument</button>
          <button className="btn big" onClick={() => setFriends(true)}>Play a game</button>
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
