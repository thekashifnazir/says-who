import { useAction } from "convex/react";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "../convex/_generated/api";
import { CAUGHT, MAX_WORDS } from "../shared/game";
import { TITLE } from "../shared/title";
import { keepTyping, mic, playerKey, prefersTyping } from "./keys";
import { listen, warm, type Listening } from "./listen";
import { hush } from "./mumble";
import { sayError, type Go, type Scene } from "./types";
import { setMuted, useMuted } from "./voice";

/** Pieces every screen uses. */

const SceneContext = createContext<(scene: Scene) => void>(() => {});
export const SetScene = SceneContext.Provider;
/** Each screen says what the doorstep behind it should be doing. */
export function useScene(scene: Scene) {
  const set = useContext(SceneContext), now = JSON.stringify(scene);
  useEffect(() => set(JSON.parse(now) as Scene), [set, now]);
}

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

export const Top = ({ go, children }: { go: Go; children?: ReactNode }) => (
  <header className="top"><a className="brand" href="/" onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go("/"); }}>{TITLE}</a>{children}<Sound /></header>
);

const WORRY = ["Suspects nothing", "One eyebrow up", "Both eyebrows up", "You’re rumbled"];
/** Three marks, and the same thing in words. */
export function Suspicion({ level }: { level: number }) {
  const was = useRef(level), [fell, setFell] = useState<number | null>(null); // the eyebrow that's just come down
  useEffect(() => {
    const before = was.current;
    was.current = level;
    if (level >= before) return setFell(null);
    setFell(level);
    const t = setTimeout(() => setFell(null), 2600);
    return () => clearTimeout(t);
  }, [level]);
  return (
    <p className="worry" aria-live="polite">
      <span aria-hidden="true">{Array.from({ length: CAUGHT }, (_, i) => <svg key={i} viewBox="0 0 24 14" className={i < level ? "up" : i === fell ? "down" : ""}><path d="M3 11Q12 -1 21 8" /></svg>)}</span>
      {fell !== null ? <em>Calming down</em> : WORRY[Math.min(level, CAUGHT)]}
    </p>
  );
}

/** Your partner, coming up the path. One pair of feet at a time. */
export function Path({ left, partner, here, whose = "your" }: { left: number; partner: number; here: boolean; whose?: "your" | "their" }) {
  const arrived = `${whose === "your" ? "Your" : "Their"} partner’s here`;
  const steps = 9, taken = here ? steps : Math.floor(partner * steps);
  const call = here ? `${arrived}.` : left > 0 && left <= 10 ? "Ten seconds." : left > 10 && left <= 30 ? "Thirty seconds." : left > 30 && left <= 60 ? `A minute till ${whose} partner’s here.` : "";
  return (
    <div className={`path ${left <= 15 ? "near" : ""}`}>
      <p><b role="timer" aria-live="off" aria-label={`${left} seconds left`}>{left}</b><span>{here ? arrived : `seconds till ${whose} partner’s here`}</span></p>
      <svg viewBox="0 0 200 22" aria-hidden="true">
        {Array.from({ length: steps }, (_, i) => <g key={i} className={i < taken ? "done" : ""} transform={`translate(${6 + i * 19} ${i % 2 ? 15 : 7})`}><ellipse cx="7" cy="0" rx="5.500" ry="3.400" /><circle cx="-1" cy="0" r="2.200" /></g>)}
        <path className="doorway" d="M182 21V4q0-3 3-3h10q3 0 3 3v17z" />
      </svg>
      <span className="sr" aria-live="polite">{call}</span>
    </div>
  );
}

const tidy = (text: string) => text.replace(/^Speaker \w+: /gm, "").replace(/\s+/g, " ").trim().slice(0, MAX_WORDS);
type Turn = { gone: AbortController; line: Listening | null; heard: string; done: boolean; sending: boolean };

/** The microphone, one turn at a time. It keeps what you say while it's still connecting. */
function useEars(said: (words: string) => void, refused: (why: string) => void) {
  const hear = useAction(api.voice.hear);
  const [ears, setEars] = useState<"off" | "opening" | "on" | "closing">("off"), [text, setText] = useState("");
  const turn = useRef<Turn | null>(null), latest = useRef({ said, refused });
  latest.current = { said, refused };
  const off = () => { turn.current = null; setEars("off"); setText(""); };
  const finish = async () => {
    const t = turn.current;
    if (!t || t.sending) return;
    t.done = true; setEars("closing");
    if (!t.line) return; // still connecting. start() comes back here when it's ready
    t.sending = true;
    const words = tidy((await t.line.stop()) || t.heard);
    if (turn.current !== t) return;
    off();
    latest.current.said(words);
  };
  const start = async () => {
    if (turn.current) return;
    const t: Turn = (turn.current = { gone: new AbortController(), line: null, heard: "", done: false, sending: false });
    hush(); setText(""); setEars("opening");
    try {
      const line = await listen((backup) => hear({ key: playerKey(), backup }), (w) => { t.heard = w; if (turn.current === t) setText(tidy(w)); }, () => void finish(), t.gone.signal);
      if (turn.current !== t) return void line.stop();
      t.line = line;
      if (t.done) return void finish();
      setEars("on");
      setTimeout(() => { if (turn.current === t) void finish(); }, 25_000);
    } catch (e) {
      if (turn.current !== t) return;
      off();
      latest.current.refused(e instanceof DOMException || e instanceof TypeError ? NO_MIC : `${sayError(e)} You can type it instead.`);
    }
  };
  const cancel = () => { const t = turn.current; if (!t) return; off(); t.gone.abort(); void t.line?.stop(); };
  const drop = useRef(cancel); drop.current = cancel;
  useEffect(() => () => drop.current(), []);
  return { ears, text, start, finish, cancel };
}

/** Has the browser already said yes to the microphone? If it has to ask, holding the button makes no sense. */
async function allowedAlready() {
  try { return (await navigator.permissions.query({ name: "microphone" as PermissionName })).state === "granted"; } catch { return false; }
}

const NO_MIC = "No microphone here, so type it instead. It’s just as good.";
/**
 * Call it from the tap that starts a game. If the browser has to ask about the microphone, it waits for the answer,
 * so nobody loses seconds to a pop-up. It won't wait for ever.
 */
export function useWarm() {
  const hear = useAction(api.voice.hear);
  return async () => {
    if (prefersTyping()) return;
    const ready = warm((backup) => hear({ key: playerKey(), backup }));
    if (await allowedAlready()) return;
    await Promise.race([ready, new Promise((r) => setTimeout(r, 12_000))]);
    try { mic.refused = (await navigator.permissions.query({ name: "microphone" as PermissionName })).state === "denied"; } catch { /* we'll find out when they press it */ }
  };
}

const HOLD = 350; // milliseconds. Any quicker and it was a tap
type TalkProps = {
  onSay: (words: string) => Promise<boolean>;
  label: string; placeholder: string; send: string;
  /** Not your turn yet, and why. */
  wait?: string;
  /** Show the box and the button together. */
  both?: boolean;
  /** Seconds left. Whatever you've got gets sent just before it runs out. */
  hurry?: number;
  onListening?: (on: boolean) => void;
  children?: ReactNode;
};
/** Hold to talk, tap to talk, press Space to talk, or type. */
export function TalkBox({ onSay, label, placeholder, send, wait, both = false, hurry, onListening, children }: TalkProps) {
  const [typing, setTyping] = useState(() => mic.refused || prefersTyping()), [draft, setDraft] = useState(""), [note, setNote] = useState(mic.refused ? NO_MIC : "");
  useEffect(() => { mic.refused = false; }, []); // said once is enough
  const pressed = useRef(0), touched = useRef(false), moved = useRef(false), box = useRef<HTMLInputElement>(null);
  const swap = (to: boolean) => { cancel(); keepTyping(to); setTyping(to); setNote(""); moved.current = to; };
  useEffect(() => { if (typing && moved.current) box.current?.focus(); }, [typing]);
  const { ears, text, start, finish, cancel } = useEars(
    (words) => { if (words) void onSay(words); else setNote("Didn’t catch that. Have another go."); },
    (why) => { if (both) { setNote(why); box.current?.focus(); } else { swap(true); setNote(why); } },
  );
  const live = ears === "opening" || ears === "on";
  useEffect(() => { onListening?.(live); }, [live]); // eslint-disable-line react-hooks/exhaustive-deps

  const down = () => {
    if (wait || ears === "closing") return;
    setNote("");
    if (live) { pressed.current = 0; void finish(); return; }
    pressed.current = performance.now();
    const mine = pressed.current;
    void allowedAlready().then((ok) => { if (!ok && pressed.current === mine) pressed.current = 0; }); // the question gets in the way of holding, so treat it as a tap
    void start();
  };
  const up = () => { if (pressed.current && performance.now() - pressed.current > HOLD) void finish(); pressed.current = 0; };
  const keys = useRef({ down, up }); keys.current = { down, up };
  const talks = both || !typing;
  useEffect(() => {
    if (!talks) return;
    const elsewhere = (e: KeyboardEvent) => e.target instanceof Element && Boolean(e.target.closest("input, textarea, a, summary, dialog, button:not(.talk)"));
    const on = (e: KeyboardEvent) => { if (e.code !== "Space" || elsewhere(e)) return; e.preventDefault(); if (!e.repeat) keys.current.down(); };
    const off = (e: KeyboardEvent) => { if (e.code !== "Space" || elsewhere(e)) return; e.preventDefault(); keys.current.up(); };
    addEventListener("keydown", on); addEventListener("keyup", off);
    return () => { removeEventListener("keydown", on); removeEventListener("keyup", off); };
  }, [talks]);

  const submit = async () => {
    const words = draft.trim();
    if (!words || wait) return;
    setNote(""); setDraft("");
    if (!(await onSay(words))) setDraft((now) => now || words);
  };
  const late = hurry !== undefined && hurry <= 1;
  useEffect(() => { if (!late) return; if (live) void finish(); else if (draft.trim()) void submit(); }, [late]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`talkbox ${both ? "both" : ""}`}>
      {note && <p className="error" role="alert">{note}</p>}
      {talks && (
        <>
          {(live || ears === "closing") && <p className="heard" aria-live="off">{text || (ears === "opening" ? "Opening the microphone…" : "Listening…")}</p>}
          <button type="button" className={`btn talk ${live ? "live" : ""}`} aria-disabled={Boolean(wait) || ears === "closing"}
            onPointerDown={(e) => { if (e.button) return; touched.current = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* it's already let go */ } down(); }}
            onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}
            onClick={() => { if (touched.current) { touched.current = false; return; } down(); pressed.current = 0; }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.500" y="2" width="7" height="12" rx="3.500" /><path d="M5 11a7 7 0 0014 0M12 18v4" /></svg>
            {wait ?? (ears === "closing" ? "Got it…" : live ? "Let go, or tap, to send" : label)}
          </button>
        </>
      )}
      {!talks || both ? (
        <form className="typebox" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <input ref={box} value={draft} maxLength={MAX_WORDS} placeholder={placeholder} aria-label={placeholder} autoComplete="off" enterKeyHint="send" onChange={(e) => setDraft(e.target.value)} />
          <button className="btn main" disabled={!draft.trim() || Boolean(wait)}>{wait && !both ? "Wait…" : send}</button>
        </form>
      ) : null}
      <div className="quiet">
        {!both && <button type="button" className="link" onClick={() => swap(!typing)}>{typing ? "Talk instead" : "Type instead"}</button>}
        {children}
      </div>
    </div>
  );
}
