import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { useEffect, useState } from "react";
import { api } from "../convex/_generated/api";
import { hostKey, keepHostKey, newHostKey, voterKey } from "./keys";
import { Phone } from "./Phone";
import { Stage } from "./Stage";

export function sayError(error: unknown): string {
  if (error instanceof ConvexError && typeof error.data === "string") return error.data;
  return "That didn't work. Try again.";
}

function go(path: string) {
  history.pushState(null, "", path);
  dispatchEvent(new PopStateEvent("popstate"));
}

export function App() {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const on = () => setPath(location.pathname);
    addEventListener("popstate", on);
    return () => removeEventListener("popstate", on);
  }, []);
  const code = /^\/r\/([a-z]{4})\/?$/i.exec(path)?.[1]?.toUpperCase();
  if (code) return <Room key={code} code={code} />;
  return <Home autoDemo={path === "/demo"} />;
}

function Room({ code }: { code: string }) {
  const room = useQuery(api.rooms.view, { code, voterKey: voterKey() });
  const key = hostKey(code);
  if (room === undefined) return <main className="plain" aria-busy="true"><p>Finding the room…</p></main>;
  if (room === null) {
    return (
      <main className="plain">
        <h1>No room called {code}</h1>
        <p>Check the four letters. Rooms close after a day.</p>
        <button className="btn" onClick={() => go("/")}>Start again</button>
      </main>
    );
  }
  return key ? <Stage room={room} ownerKey={key} /> : <Phone room={room} />;
}

function Home({ autoDemo }: { autoDemo: boolean }) {
  const create = useMutation(api.rooms.create);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");

  async function open(demo: boolean) {
    setBusy(true);
    setError("");
    try {
      const ownerKey = newHostKey();
      const made = await create({ ownerKey, demo });
      keepHostKey(made, ownerKey);
      go(`/r/${made}`);
    } catch (e) {
      setError(sayError(e));
      setBusy(false);
    }
  }

  return (
    <main className="home">
      <p className="brand">Says Who?</p>
      <h1><span className="say-a">“It is.”</span><span className="say-b">“It isn’t.”</span></h1>
      <p className="lede">Argue out loud. The room picks a side. Then we put the exact line that settles it on screen, or admit we can’t.</p>
      <div className="row">
        <button className="btn big" disabled={busy} onClick={() => void open(true)}>{autoDemo ? "Start the demo" : "Watch one get settled"}</button>
        <button className="btn big ghost" disabled={busy} onClick={() => void open(false)}>Settle ours</button>
      </div>
      <p className="small">The demo takes a minute. No sign-in and no microphone.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <form className="join" onSubmit={(e) => { e.preventDefault(); if (/^[a-z]{4}$/i.test(code)) go(`/r/${code.toUpperCase()}`); }}>
        <label htmlFor="code">Got a room code?</label>
        <input id="code" value={code} maxLength={4} autoComplete="off" autoCapitalize="characters" placeholder="ABCD" onChange={(e) => setCode(e.target.value)} />
        <button className="btn ghost" disabled={!/^[a-z]{4}$/i.test(code)}>Join</button>
      </form>
    </main>
  );
}
