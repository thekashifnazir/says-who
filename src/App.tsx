import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useState } from "react";
import { Home, loadPlay, NoSuchDoor } from "./Home";
import { SetScene } from "./bits";
import "./mumble"; // it needs to hear the first tap, or phones keep it quiet
import { Door } from "./studio/Door";
import { COLOURS } from "./theme";
import { needsReady } from "./ready";
import { CLOSED, type Scene } from "./types";

function go(path: string) {
  history.pushState(null, "", path);
  dispatchEvent(new PopStateEvent("popstate"));
  scrollTo(0, 0);
}
const nothing = () => {};
const LEARN = /^\/learn\/?$/;
const CODE = /^\/(?:d|open\/door|api\/d)\/([a-z]{8})\/?$/i;
const WHO = /^\/who(?:\/([a-z]{8}|[1-9]))?\/?$/i;
const PlayGame = lazy(async () => ({ default: (await loadPlay()).PlayGame }));
const AskFirst = lazy(async () => ({ default: (await import("./AskFirst")).AskFirst }));
const Learn = lazy(async () => ({ default: (await import("./Learn")).Learn }));
const Who = lazy(async () => ({ default: (await import("./Who")).Who }));
const PickFriend = lazy(async () => ({ default: (await import("./Friend")).PickFriend }));
const How = lazy(async () => ({ default: (await import("./Pages")).How }));
const Privacy = lazy(async () => ({ default: (await import("./Pages")).Privacy }));
const Credits = lazy(async () => ({ default: (await import("./Pages")).Credits }));
const Street = lazy(async () => ({ default: (await import("./Street")).Street }));
const Built = lazy(async () => ({ default: (await import("./Built")).Built }));

export function App() {
  const [path, setPath] = useState(location.pathname);
  const [scene, setScene] = useState<Scene>(CLOSED);
  // Come straight to a game and we don't know what's on the doorstep yet, so the picture waits to be told.
  const [told, setTold] = useState(() => !CODE.test(location.pathname) && !LEARN.test(location.pathname));
  const change = useCallback((next: Scene) => { if (!next.guess) setTold(true); setScene((now) => { const then = next.guess ? { ...next, person: now.person } : next; return JSON.stringify(now) === JSON.stringify(then) ? now : then; }); }, []);
  useEffect(() => {
    const on = () => setPath(location.pathname);
    addEventListener("popstate", on);
    return () => removeEventListener("popstate", on);
  }, []);
  const Page = { "/how": How, "/privacy": Privacy, "/credits": Credits, "/built": Built, "/street": Street }[path.replace(/\/$/, "")];
  // Their colours go on the whole page. Anywhere that isn't anybody's in particular is your neighbour's.
  const whose = Page || scene.look === "none" ? "neighbour" : scene.person;
  useLayoutEffect(() => {
    document.documentElement.dataset.who = whose;
    document.querySelector("meta[name=theme-color]")?.setAttribute("content", COLOURS[whose].page.panel);
  }, [whose]);
  if (Page) return <Suspense><Page /></Suspense>;
  const code = CODE.exec(path)?.[1]?.toUpperCase();
  const { look, guess: _, ...door } = scene, who = WHO.exec(path);
  // One doorstep behind every screen, so the door you knock on is the door that opens.
  return (
    <SetScene value={change}>
      <main className={`house on-${look}`}>
        {look !== "none" && <div className="stage"><Door {...door} told={told} onNo3D={nothing}>{null}</Door></div>}
        <Suspense>{code ? <PlayGame key={code} code={code} go={go} /> : LEARN.test(path) ? <Learn go={go} /> : who ? <Who key={who[1] ?? "ask"} code={who[1]?.toUpperCase()} go={go} /> : /^\/friend\/?$/.test(path) ? <PickFriend go={go} /> : /^\/(index\.html|try\/?)?$/.test(path) ? <Home go={go} /> : <NoSuchDoor go={go} />}</Suspense>
      </main>
      {needsReady() && <Suspense><AskFirst /></Suspense>}
    </SetScene>
  );
}
