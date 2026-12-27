import { useConvexConnectionState, useMutation } from "convex/react";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { api } from "../convex/_generated/api";
import { CAUGHT, LAST } from "../shared/game";
import { TITLE } from "../shared/title";
import { mic, playerKey, prefersTyping } from "./keys";
import { micTrouble, warm } from "./listen";
import { micNow, noMic, type Trouble } from "./ready";
import { Twisted } from "./Twisted";
import { sayError, shareUrl, type Go, type Scene } from "./types";
import { setMuted, useMuted } from "./voice";

/** Pieces every screen uses. */

const SceneContext = createContext<(scene: Scene) => void>(() => {});
export const SetScene = SceneContext.Provider;
/** Each screen says what the doorstep behind it should be doing. */
export function useScene(scene: Scene) {
  const set = useContext(SceneContext), now = JSON.stringify(scene);
  useLayoutEffect(() => set(JSON.parse(now) as Scene), [set, now]); // before it's painted, or the page jumps
}

/** Moves the reading place to whatever's just turned up, if what you pressed has gone. */
export function useArrive<T extends HTMLElement>(when: unknown = true) {
  const ref = useRef<T>(null);
  useEffect(() => { if (when && (!document.activeElement || document.activeElement === document.body)) ref.current?.focus({ preventScroll: true }); }, [when]);
  return ref;
}

/** People copy the address bar, so give it the address that has a preview. Reloading that one lands back here. */
export function useShareableAddress(code: string, when = true) {
  useEffect(() => { if (when && location.href !== shareUrl(code)) history.replaceState(null, "", shareUrl(code)); }, [code, when]);
}

/** Have we lost the server? A blip of a second doesn't count. */
export function useOffline(): boolean {
  const { hasEverConnected, isWebSocketConnected } = useConvexConnectionState(), [off, setOff] = useState(false), [net, setNet] = useState(navigator.onLine);
  useEffect(() => {
    const look = () => setNet(navigator.onLine);
    addEventListener("online", look); addEventListener("offline", look);
    return () => { removeEventListener("online", look); removeEventListener("offline", look); };
  }, []);
  const lost = !isWebSocketConnected;
  useEffect(() => {
    if (!lost) return setOff(false);
    const t = setTimeout(() => setOff(true), !net ? 300 : hasEverConnected ? 1500 : 8000);
    return () => clearTimeout(t);
  }, [lost, net, hasEverConnected]);
  return off;
}
export const NO_SIGNAL = "No signal. Hang on.";
export const Signal = () => (useOffline() ? <p className="error" role="alert">{NO_SIGNAL}</p> : null);

/** One job at a time, and any trouble gets said out loud. */
export function useJob() {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const running = useRef(false);
  const run = async (job: () => Promise<unknown>): Promise<boolean> => {
    if (running.current) return false;
    running.current = true; setBusy(true); setError("");
    let worked = true;
    try { await job(); } catch (e) { worked = false; setError(sayError(e)); }
    running.current = false; setBusy(false);
    return worked;
  };
  return { busy, run, setError, error: error && <p className="error" role="alert">{error}</p> };
}

export function Sound() {
  const muted = useMuted();
  return (
    <button className="sound" aria-pressed={!muted} aria-label="Sound" title={muted ? "Sound off" : "Sound on"} onClick={() => setMuted(!muted)}>
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 19V5L7.500 9.500z" fill="currentColor" />{muted ? <path d="M16 9.500l5 5M21 9.500l-5 5" /> : <path d="M15.500 9a4 4 0 010 6M18.500 6.500a8 8 0 010 11" />}
      </svg>
    </button>
  );
}

/** In a round there's only what's on the left, and the menu. The sound's in there too. */
export const Top = ({ go, menu, children }: { go: Go; menu?: ReactNode; children?: ReactNode }) => (menu ? <header className="top round">{children}{menu}</header> : (
  <header className="top"><a className="brand" href="/" onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go("/"); }}>{TITLE}</a>{children}<Sound /></header>
));

const WORRY = ["Suspects nothing", "One eyebrow up", "One more and you’re rumbled", "You’re rumbled"];
/** Three marks, and the same thing in words. His own eyebrows do most of the work, so it's only here while one's up, or has just gone down. */
export function Suspicion({ level, wondering = false, spared = false, he = "he" }: { level: number; wondering?: boolean; /** They let your last one go. */ spared?: boolean; he?: string }) {
  const was = useRef(level), [fell, setFell] = useState<number | null>(null); // the eyebrow that's just come down
  useEffect(() => {
    const before = was.current;
    was.current = level;
    if (level >= before) return setFell(null);
    setFell(level);
    const t = setTimeout(() => setFell(null), 2600);
    return () => clearTimeout(t);
  }, [level]);
  const [free, setFree] = useState(false); // long enough to read, then it's back to how things are
  useEffect(() => {
    setFree(spared);
    if (!spared) return;
    const t = setTimeout(() => setFree(false), 5000);
    return () => clearTimeout(t);
  }, [spared]);
  if (level < 1 && fell === null && !free) return null;
  return (
    <p className={`worry pop ${level === CAUGHT - 1 && fell === null ? "close" : ""}`} aria-live="polite">
      <span aria-hidden="true">{Array.from({ length: CAUGHT }, (_, i) => <svg key={i} viewBox="0 0 24 14" className={i < level ? "up" : i === fell ? "down" : free && i === level ? "twitch" : ""}><path d="M3 11Q12 -1 21 8" /></svg>)}</span>
      {fell !== null ? <em>Calming down</em> : free ? `${he === "he" ? "He" : "She"} let that one go` : wondering && level < 2 ? "Wondering why you ask" : WORRY[Math.min(level, CAUGHT)]}
    </p>
  );
}

const SAID = 9000; // milliseconds
/** Just the seconds. Your partner coming up the path is the rest of the clock. A pause sign on it means it's waiting for whoever's talking. */
export function Clock({ left, stopped = false, here = false, whose = "your", green = false, children }: { /** They're new, so it says what it's counting. */ green?: boolean; left: number; stopped?: boolean; /** Your partner's arrived, so it only shows at the very end. */ here?: boolean; whose?: "your" | "their"; children?: ReactNode }) {
  const arrived = `${whose === "your" ? "Your" : "Their"} partner’s here`, quiet = here && left > LAST;
  const [long, setLong] = useState(green);
  useEffect(() => { const t = setTimeout(() => setLong(false), SAID); return () => clearTimeout(t); }, []);
  const call = here ? (quiet ? `${arrived}. Take your time.` : "Ten seconds.") : left > 0 && left <= 10 ? "Ten seconds." : left > 10 && left <= 30 ? "Thirty seconds." : left > 30 && left <= 60 ? `A minute till ${whose} partner’s here.` : "";
  return (
    <div className={`clock ${left <= (here ? LAST : 15) ? "near" : ""} ${quiet ? "quiet" : ""}`}>
      {!quiet && <b role="timer" aria-live="off" aria-label={`${left} seconds left${stopped ? ", stopped while they talk" : ""}`}>{stopped && <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.500 2v8M8.500 2v8" /></svg>}{left}</b>}
      {green && !quiet && <small key={String(long)} className="pop" aria-hidden="true">{long && !here ? `secs till ${whose} partner’s here` : "secs"}</small>}
      {children}
      <span className="sr" aria-live="polite">{call}</span>
      <Twisted />
    </div>
  );
}

/** Has the browser already said yes to the microphone? If it has to ask, holding the button makes no sense. */
export async function allowedAlready() {
  try { return (await navigator.permissions.query({ name: "microphone" as PermissionName })).state === "granted"; } catch { return false; }
}

const told = new Set<Trouble>();
/** Lets us know why a microphone didn't start: one word, once a visit, and never any sound. */
export function useTrouble() {
  const tell = useMutation(api.voice.trouble);
  return (why: Trouble | null) => { if (!why || told.has(why)) return; told.add(why); void tell({ key: playerKey(), why }).catch(() => {}); };
}
/**
 * Call it from the tap that starts a game. If the browser has to ask about the microphone, it waits for the answer,
 * so nobody loses seconds to a pop-up. It won't wait for ever.
 */
export function useWarm() {
  const tell = useTrouble();
  return async () => {
    if (prefersTyping()) return;
    mic.refused = "";
    const ready = warm().then(() => tell(micTrouble()));
    if (await allowedAlready()) return;
    if (await Promise.race([ready, new Promise((r) => setTimeout(() => r("late"), 12_000))]) === "late") return tell("unanswered");
    const why = micTrouble(), now = await micNow();
    if (now === "no" || now === "none" || why === "none") mic.refused = noMic(now === "no" ? "blocked" : "none"); // or they only waved the question away, so the button can ask again
  };
}


/** Three strikes and the door shuts. Always there, so you know there's something to lose. */
export function Strikes({ level, why, he = "he" }: { he?: string; level: number; /** What you did, in a word or two. */ why: string }) {
  const was = useRef(level), [stamp, setStamp] = useState(0), [gone, setGone] = useState(false);
  useEffect(() => {
    const before = was.current; was.current = level;
    if (level === before) return;
    setStamp(level > before ? level : 0); setGone(level < before);
    const t = setTimeout(() => { setStamp(0); setGone(false); }, 2400);
    return () => clearTimeout(t);
  }, [level]);
  return (
    <>
      <p className={`strikes ${level === CAUGHT - 1 ? "close" : ""}`} role="img" aria-label={`${level} of ${CAUGHT} strikes`}>{Array.from({ length: CAUGHT }, (_, i) => <svg key={i} viewBox="0 0 20 20" className={i < level ? "on" : ""}><path d="M4 4l12 12M16 4L4 16" /></svg>)}</p>
      {stamp > 0 && <div key={stamp} className="struck" role="alert"><b>{stamp >= CAUGHT ? "Strike three!" : stamp === 2 ? "Strike two!" : "Strike one!"}</b><span>{why}{stamp === 2 ? " One more and the door shuts." : ""}</span></div>}
      {gone && <div className="struck off" role="status"><b>One strike gone!</b><span>Chatting about the paper calmed {he === "he" ? "him" : "her"} down.</span></div>}
    </>
  );
}
