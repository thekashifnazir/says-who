import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Home, loadPlay, NoSuchDoor } from "./Home";
import { SetScene } from "./bits";
import "./mumble"; // it needs to hear the first tap, or phones keep it quiet
import { Door } from "./studio/Door";
import { CLOSED, type Scene } from "./types";

function go(path: string) {
  history.pushState(null, "", path);
  dispatchEvent(new PopStateEvent("popstate"));
  scrollTo(0, 0);
}
const nothing = () => {};
const PlayGame = lazy(async () => ({ default: (await loadPlay()).PlayGame }));
const PickFriend = lazy(async () => ({ default: (await import("./Friend")).PickFriend }));
const How = lazy(async () => ({ default: (await import("./Pages")).How }));
const Privacy = lazy(async () => ({ default: (await import("./Pages")).Privacy }));
const Credits = lazy(async () => ({ default: (await import("./Pages")).Credits }));
const Built = lazy(async () => ({ default: (await import("./Built")).Built }));

export function App() {
  const [path, setPath] = useState(location.pathname);
  const [scene, setScene] = useState<Scene>(CLOSED);
  const change = useCallback((next: Scene) => setScene((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next)), []);
  useEffect(() => {
    const on = () => setPath(location.pathname);
    addEventListener("popstate", on);
    return () => removeEventListener("popstate", on);
  }, []);
  const Page = { "/how": How, "/privacy": Privacy, "/credits": Credits, "/built": Built }[path.replace(/\/$/, "")];
  if (Page) return <Suspense><Page /></Suspense>;
  const code = /^\/(?:d|open\/door|api\/d)\/([a-z]{8})\/?$/i.exec(path)?.[1]?.toUpperCase();
  const { look, ...door } = scene;
  // One doorstep behind every screen, so the door you knock on is the door that opens.
  return (
    <SetScene value={change}>
      <main className={`house on-${look}`}>
        {look !== "none" && <div className="stage"><Door {...door} onNo3D={nothing}>{null}</Door></div>}
        <Suspense>{code ? <PlayGame key={code} code={code} go={go} /> : /^\/friend\/?$/.test(path) ? <PickFriend go={go} /> : /^\/(index\.html)?$/.test(path) ? <Home go={go} /> : <NoSuchDoor go={go} />}</Suspense>
      </main>
    </SetScene>
  );
}
