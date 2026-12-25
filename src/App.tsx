import { useEffect, useState } from "react";
import { PlayGame } from "./Game";
import { Home } from "./Home";
import { Credits, How, Privacy } from "./Pages";
import { NewGame, PlayRoxy } from "./Start";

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
  const dare = /^\/d\/([a-z]{8})\/?$/i.exec(path)?.[1]?.toUpperCase();
  if (dare) return <PlayGame key={dare} code={dare} go={go} />;
  if (/^\/d\/?$/.test(path)) return <NewGame go={go} />;
  if (/^\/play\/?$/.test(path)) return <PlayRoxy go={go} />;
  const Page = { "/how": How, "/privacy": Privacy, "/credits": Credits }[path.replace(/\/$/, "")];
  if (Page) return <Page />;
  return <Home go={go} />;
}
