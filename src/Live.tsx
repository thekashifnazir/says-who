import { useAction, useMutation } from "convex/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "../convex/_generated/api";
import { CLIPS, type Clip } from "../shared/clips";
import { bubbles, listen, NeedsTap, wake, type Listening } from "./listen";
import type { Side } from "./studio/layout";
import { sayError, type Room } from "./types";
import { hush, isMuted, watch } from "./voice";

export type Line = { side: Side; text: string; done: boolean; names: Record<Side, string> };
type Step = { room: Room; me: { code: string; ownerKey: string }; bar: (buttons: ReactNode) => ReactNode };
export type Floor = [number, number] | null;
/** Timed from every word, so there's no arguing with it. */
export function Hogged({ floor, a, b }: { floor?: Floor; a: string; b: string }) {
  if (!floor) return null;
  const [x, y] = floor;
  return (
    <figure className="hogged">
      <figcaption>{Math.abs(x - y) < 6 ? "You both hogged the floor" : `${x > y ? a : b} hogged the floor`}</figcaption>
      <div><span className="a" style={{ flexGrow: x }}>{a} {x}%</span><span className="b" style={{ flexGrow: y }}>{b} {y}%</span></div>
    </figure>
  );
}

export const HONEST = "Two AI voices, so you don’t need a microphone. Everything else is live, right now.";

let last = -1;
const nextClip = (): Clip => CLIPS[(last = last < 0 ? Math.floor(Math.random() * CLIPS.length) : (last + 1) % CLIPS.length)]!;
const tail = (text: string) => (text.length > 110 ? `…${text.slice(text.indexOf(" ", text.length - 105) + 1)}` : text);

/** A recorded argument goes through the same ears, the same search and the same checks as a real one. */
export function LiveRun({ me, bar, flat, onLine, onAside, onFloor }: Step & { onFloor: (floor: Floor) => void; flat: boolean; onLine: (line: Line | null) => void; onAside: (words: string) => void }) {
  const pass = useAction(api.voice.listenPass);
  const wrapUp = useAction(api.voice.wrapUp);
  const [clip] = useState(nextClip);
  const [text, setText] = useState("");
  const [go, setGo] = useState(() => (navigator.userActivation?.hasBeenActive ? 1 : 0)); // browsers want one tap before any sound
  const [state, setState] = useState<"waiting" | "opening" | "on" | "thinking">(go ? "opening" : "waiting");
  const [ears, setEars] = useState("AssemblyAI");
  const [error, setError] = useState("");
  const heard = useRef("");

  useEffect(() => {
    if (!go) return;
    const left = new AbortController();
    let line: Listening | null = null, over = false;
    const finish = async () => {
      if (over || left.signal.aborted) return;
      over = true;
      setState("thinking");
      const words = (line ? await line.stop() : "") || heard.current;
      if (left.signal.aborted) return;
      onFloor(line?.floor() ?? null);
      await wrapUp({ ...me, transcript: words }).catch((e: unknown) => { setError(sayError(e)); setState("waiting"); });
    };
    const begin = async () => {
      setError(""); setText(""); heard.current = ""; setState("opening"); hush();
      try {
        line = await listen(async (backup) => { const p = await pass({ ...me, backup }); setEars(p.via === "assemblyai" ? "AssemblyAI" : "ElevenLabs"); return p; }, (t) => { heard.current = t; setText(t); }, () => void finish(), left.signal,
          { url: `/live/${clip.id}.mp3`, quiet: isMuted, watch, over: () => setTimeout(() => void finish(), 500) });
        if (left.signal.aborted) return void line.stop();
        setState("on");
      } catch (e) {
        if (left.signal.aborted) return;
        setError(e instanceof NeedsTap ? "" : sayError(e)); setState("waiting");
      }
    };
    const t = setTimeout(() => void begin(), 60);
    return () => { clearTimeout(t); left.abort(); void line?.stop(); };
  }, [go]); // eslint-disable-line react-hooks/exhaustive-deps

  const said = bubbles(text), now = said.at(-1);
  // The newest words come before their speaker does. Until then, it's whoever didn't speak last.
  const before = said.findLast((l) => l.side !== "other")?.side;
  const side: Side = now && now.side !== "other" ? now.side : before === "a" ? "b" : "a", words = now ? tail(now.text) : "";
  useEffect(() => { onLine(words ? { side, text: words, done: state === "thinking", names: clip.names } : null); }, [side, words, state, clip, onLine]);
  useEffect(() => { onAside(state === "thinking" ? "Right. What are you two actually arguing about?" : state === "waiting" ? "" : "Go on, then. I’m listening."); return () => onAside(""); }, [state, onAside]);
  return (
    <>
      <section className={flat ? "body live" : "body"}>
        {flat && <ol className="lines" aria-live="off">{said.slice(-3).map((l, i) => <li key={i} className={l.side}><span className="who">{clip.names[l.side === "b" ? "b" : "a"]}</span>{tail(l.text)}</li>)}</ol>}
      </section>
      {bar(<>
        <p className="livenote"><b className="livedot">Live</b> {state === "on" ? `${ears} is hearing this now, and working out who’s who.` : state === "thinking" ? "Claude is working out the question." : HONEST}</p>
        {error && <p className="error" role="alert">{error}</p>}
        {state === "waiting" && <button className="btn big" onClick={() => { wake(); setGo((n) => n + 1); }}>{error ? "Try again" : "Play the argument"}</button>}
      </>)}
    </>
  );
}

/** What it made of them. It carries on by itself, because nobody here can correct it. */
export function LiveCheck({ room, me, bar, run, floor, own }: Step & { own: { you: string; them: string } | null; floor?: Floor; run: (job: Promise<unknown>) => void }) {
  const open = useMutation(api.argue.openVote);
  const again = useMutation(api.argue.again);
  const { question, a, b } = room, clear = Boolean(question && a && b), { a: aName, b: bName } = own ? { a: "You", b: "Them" } : CLIPS[0].names;
  const sent = useRef(false);
  const lookUp = () => { if (!sent.current) { sent.current = true; run(open({ ...me, question, a, b, aName, bName }).then((said) => { if (said) sent.current = false; return said; }).catch((e: unknown) => { sent.current = false; throw e; })); } };
  useEffect(() => {
    if (!clear) return;
    const t = setTimeout(lookUp, own ? 3500 : 1800);
    return () => clearTimeout(t);
  }, [clear]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <section className="body check livecheck">
        {clear ? <><p className="small">Worked out from what {own ? "you typed" : "it just heard"}</p><h1>{question}</h1><div className="two"><p className="tag a"><b>{own ? "You say" : aName}</b> {a}{own && <small>“{own.you}”</small>}</p><p className="tag b"><b>{own ? "They say" : bName}</b> {b}{own && <small>“{own.them}”</small>}</p></div><Hogged floor={floor} a={aName} b={bName} /></> : <h1>{own ? "That doesn’t sound like two sides of one thing." : "It couldn’t make that one out. It happens to people too."}</h1>}
      </section>
      {bar(clear ? <><button className="btn ghost" onClick={() => run(again(me))}>{own ? "That’s not it" : "Play it again"}</button><button className={`btn big ${own ? "filling" : ""}`} onClick={lookUp}>Look it up</button></> : <button className="btn big" onClick={() => run(again(me))}>{own ? "Try again" : "Play it again"}</button>)}
    </>
  );
}
