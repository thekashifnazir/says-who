import { useCallback, useEffect, useState } from "react";
import { PickFriend } from "./Friend";
import { Home } from "./Home";
import { SetScene } from "./bits";
import { Credits, How, Privacy } from "./Pages";
import { PlayGame } from "./Play";
import { Door } from "./studio/Door";
import { CLOSED, type Scene } from "./types";

function go(path: string) {
  history.pushState(null, "", path);
  dispatchEvent(new PopStateEvent("popstate"));
  scrollTo(0, 0);
}
const nothing = () => {};

export function App() {
  const [path, setPath] = useState(location.pathname);
  const [scene, setScene] = useState<Scene>(CLOSED);
  const change = useCallback((next: Scene) => setScene((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next)), []);
  useEffect(() => {
    const on = () => setPath(location.pathname);
    addEventListener("popstate", on);
    return () => removeEventListener("popstate", on);
  }, []);
  const Page = { "/how": How, "/privacy": Privacy, "/credits": Credits }[path.replace(/\/$/, "")];
  if (Page) return <Page />;
  const code = /^\/d\/([a-z]{8})\/?$/i.exec(path)?.[1]?.toUpperCase();
  const { look, ...door } = scene;
  // One doorstep behind every screen, so the door you knock on is the door that opens.
  return (
    <SetScene value={change}>
      <main className={`house on-${look}`}>
        {look !== "none" && <div className="stage"><Door {...door} onNo3D={nothing}>{null}</Door></div>}
        {code ? <PlayGame key={code} code={code} go={go} /> : /^\/friend\/?$/.test(path) ? <PickFriend go={go} /> : <Home go={go} />}
      </main>
    </SetScene>
  );
}
