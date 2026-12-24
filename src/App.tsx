import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../convex/_generated/api";
import { hostKey, keepHostKey, newHostKey } from "./keys";
import { Phone } from "./Phone";
import { Solo } from "./Solo";
import { Stage } from "./Stage";
import { sayError } from "./types";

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
  if (path === "/solo") return <Solo against={new URLSearchParams(location.search).get("vs")} onHome={() => go("/")} />;
  return code ? <Room key={code} code={code} /> : <Home autoDemo={path === "/demo"} />;
}

function Room({ code }: { code: string }) {
  const room = useQuery(api.rooms.view, { code });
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
      <p className="lede">Can you beat the internet? Win the argument from memory, before it finds the line that proves you right.</p>
      <div className="row">
        <button className="btn big" onClick={() => go("/solo")}>Play on my own</button>
        <button className="btn big ghost" disabled={busy} onClick={() => void open(false)}>Play with friends</button>
      </div>
      <p className="small">No sign-in. Friends join on their phones. <button className="plainlink" disabled={busy} onClick={() => void open(true)}>{autoDemo ? "Start the group demo" : "Watch a one-minute group demo"}</button></p>
      {error && <p className="error" role="alert">{error}</p>}
      <form className="join" onSubmit={(e) => { e.preventDefault(); if (/^[a-z]{4}$/i.test(code)) go(`/r/${code.toUpperCase()}`); }}>
        <label htmlFor="code">Got a room code?</label>
        <input id="code" value={code} maxLength={4} autoComplete="off" autoCapitalize="characters" placeholder="ABCD" onChange={(e) => setCode(e.target.value)} />
        <button className="btn ghost" disabled={!/^[a-z]{4}$/i.test(code)}>Join</button>
      </form>
    </main>
  );
}
