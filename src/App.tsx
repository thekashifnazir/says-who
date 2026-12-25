import { useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../convex/_generated/api";
import { DareRoom, NewDare } from "./Dare";
import { Home } from "./Home";
import { besideDemo, hostKey } from "./keys";
import { Credits, How, Privacy } from "./Pages";
import { Phone } from "./Phone";
import { Solo } from "./Solo";
import { Stage } from "./Stage";

function go(path: string) {
  history.pushState(null, "", path);
  dispatchEvent(new PopStateEvent("popstate"));
  scrollTo(0, 0);
}

export function App() {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const on = () => setPath(location.pathname);
    addEventListener("popstate", on);
    return () => removeEventListener("popstate", on);
  }, []);
  const code = /^\/r\/([a-z]{4})\/?$/i.exec(path)?.[1]?.toUpperCase();
  const dare = /^\/d\/([a-z]{8})\/?$/i.exec(path)?.[1]?.toUpperCase();
  if (dare) return <DareRoom key={dare} code={dare} go={go} />;
  if (/^\/d\/?$/.test(path)) return <NewDare go={go} />;
  if (path === "/solo") return <Solo against={new URLSearchParams(location.search).get("vs")} onHome={() => go("/")} />;
  const Page = { "/how": How, "/privacy": Privacy, "/credits": Credits }[path.replace(/\/$/, "")];
  if (Page) return <Page />;
  if (/^\/live\/?$/.test(path)) return <Home go={go} live />;
  return code ? <Room key={code} code={code} /> : <Home go={go} />;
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
  return key && !besideDemo ? <Stage room={room} ownerKey={key} /> : <Phone room={room} />;
}
