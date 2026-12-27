import { useAction } from "convex/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { MAX_WORDS } from "../shared/game";
import { allowedAlready, NO_SIGNAL, useTrouble } from "./bits";
import { Keys, Voice } from "./icons";
import { keepTyping, mic, playerKey, prefersTyping } from "./keys";
import { cool, listen, type Listening } from "./listen";
import { hush } from "./mumble";
import { noMic, whyNot } from "./ready";
import { sayError } from "./types";
import "./round.css";

/** Saying things: out loud, or typed. */

const PAUSE = 700, ENDED = 60; // milliseconds without a new word before it's probably the end, and when it's already got its full stop
const tidy = (text: string) => text.replace(/^Speaker \w+: /gm, "").replace(/\s+/g, " ").trim().slice(0, MAX_WORDS);
type Turn = { gone: AbortController; line: Listening | null; heard: string; done: boolean; sending: boolean };

/** The microphone, one turn at a time. It keeps what you say while it's still connecting. */
function useEars(said: (words: string) => void, refused: (why: string) => void, live?: (words: string) => void, ahead?: (words: string) => void) {
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hear = useAction(api.voice.hear), tell = useTrouble();
  const [ears, setEars] = useState<"off" | "opening" | "on" | "closing">("off"), [text, setText] = useState("");
  const turn = useRef<Turn | null>(null), latest = useRef({ said, refused, live, ahead });
  latest.current = { said, refused, live, ahead };
  const off = () => { turn.current = null; setEars("off"); setText(""); };
  const finish = async () => {
    const t = turn.current;
    if (!t || t.sending) return;
    t.done = true; setEars("closing");
    clearTimeout(pause.current); if (t.heard) latest.current.ahead?.(tidy(t.heard));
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
      const line = await listen((backup) => hear({ key: playerKey(), backup }), (w) => { t.heard = w; if (turn.current !== t) return; setText(tidy(w)); latest.current.live?.(tidy(w)); clearTimeout(pause.current); pause.current = setTimeout(() => { if (turn.current === t && !t.done) latest.current.ahead?.(tidy(w)); }, /[.?!]$/.test(w.trim()) ? ENDED : PAUSE); }, () => void finish(), t.gone.signal);
      if (turn.current !== t) return void line.stop();
      t.line = line;
      if (t.done) return void finish();
      setEars("on");
      setTimeout(() => { if (turn.current === t) void finish(); }, 25_000);
    } catch (e) {
      if (turn.current !== t) return;
      off();
      const why = whyNot(e); tell(why);
      latest.current.refused(e instanceof DOMException || e instanceof TypeError ? noMic(why) : `${sayError(e)} You can type it instead.`);
    }
  };
  const cancel = () => { const t = turn.current; if (!t) return; off(); t.gone.abort(); void t.line?.stop(); };
  const drop = useRef(cancel); drop.current = cancel;
  useEffect(() => () => { drop.current(); cool(); }, []);
  return { ears, text, start, finish, cancel };
}

const BEAT = 900; // milliseconds after the time runs out when keys don't count, because they were meant for the last question
const HOLD = 350; // milliseconds. Any quicker and it was a tap
const QUIET = 2500; // milliseconds without a new word, after a tap, and it's sent for them
type TalkProps = {
  onSay: (words: string, typed?: boolean) => Promise<boolean>;
  /** The words so far, while they're still holding the button. */
  onLive?: (words: string) => void;
  /** What they've probably finished saying: they've stopped for a moment, or just let go. He can be thinking about it already. */
  onAhead?: (words: string) => void;
  /** They've got one more go, so whoever's typing gets their place back. */
  more?: boolean;
  label: string; placeholder: string; send: string;
  /** Not your turn yet, and why. */
  wait?: string;
  /** Show the box and the button together, where there's nothing else to do. */
  both?: boolean;
  /** What they're being asked. When it changes halfway through a chat, the box is emptied for the name. */
  stage?: "chat" | "name";
  /** They're new here, so the button's hard to miss till they press it. */
  nudge?: boolean;
  /** They chose to move on, so they're ready and every key counts. */
  chose?: boolean;
  /** Seconds left. Whatever you've got gets sent just before it runs out. */
  hurry?: number;
  /** What they were halfway through typing when the time ran out. */
  onCut?: (words: string) => void;
  onListening?: (on: boolean) => void;
  /** They've let go, and the last words are on their way. */
  onHearing?: (on: boolean) => void;
  /** The start of a sentence to put in the box, for them to finish. */
  begin?: { words: string };
  /** Typing rather than talking. */
  onTyping?: (on: boolean) => void;
  /** Something's been typed. */
  onStir?: () => void;
};
/** Hold to talk, tap to talk, press Space to talk, or type. */
export function TalkBox({ onSay, onLive, onAhead, more = false, label, placeholder, send, wait, both = false, stage = "chat", nudge = false, chose = false, hurry, onCut, onListening, onHearing, begin, onTyping, onStir }: TalkProps) {
  const [typing, setTyping] = useState(() => Boolean(mic.refused) || prefersTyping()), [draft, setDraft] = useState(""), [note, setNote] = useState(mic.refused);
  useEffect(() => { mic.refused = ""; }, []); // said once is enough
  const pressed = useRef(0), touched = useRef(false), moved = useRef(false), box = useRef<HTMLInputElement>(null), deaf = useRef(0), typed = useRef(-1e9), part = useRef(stage), typedLast = useRef(false);
  const swap = (to: boolean, chosen = true) => { cancel(); if (to) cool(); if (chosen) keepTyping(to); setTyping(to); setNote(""); moved.current = to; };
  useEffect(() => { onTyping?.(typing); }, [typing]); // eslint-disable-line react-hooks/exhaustive-deps
  // Never on top of their own words. It has to happen inside the tap, or a phone won't bring its keyboard up.
  const begun = useRef(""), only = draft === begun.current;
  useLayoutEffect(() => {
    if (!begin || stage === "name") return;
    if (!draft.trim() || only) { begun.current = begin.words; setDraft(begin.words); }
    const el = box.current; el?.focus();
    requestAnimationFrame(() => { if (!el) return; el.setSelectionRange(el.value.length, el.value.length); el.scrollLeft = el.scrollWidth; });
  }, [begin]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (typing && moved.current) box.current?.focus(); }, [typing]);
  const { ears, text, start, finish, cancel } = useEars(
    (words) => { typedLast.current = false; if (words) void onSay(words); else setNote("Didn’t catch that. Have another go."); },
    (why) => { if (both) { setNote(why); box.current?.focus(); } else { swap(true, false); setNote(why); } },
    onLive, onAhead,
  );
  // Time's up. It's the same box, so whoever's typing keeps their place and their keyboard.
  useLayoutEffect(() => {
    if (part.current === stage) return;
    part.current = stage;
    cancel();
    if (!chose) deaf.current = performance.now() + BEAT;
    if (draft.trim() && !only) onCut?.(draft.trim());
    setDraft(""); setNote("");
  }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (more && typedLast.current) box.current?.focus(); }, [more]);
  const live = ears === "opening" || ears === "on", [tapped, setTapped] = useState(false);
  // They tapped rather than held, so there's nothing to let go of. Once they've gone quiet, it's sent.
  useEffect(() => { if (!tapped || ears !== "on" || !text) return; const t = setTimeout(() => void finish(), QUIET); return () => clearTimeout(t); }, [tapped, ears, text]); // eslint-disable-line react-hooks/exhaustive-deps
  const hearing = ears === "closing"; useEffect(() => { onHearing?.(hearing); }, [hearing]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { onListening?.(live); }, [live]); // eslint-disable-line react-hooks/exhaustive-deps

  const down = () => {
    if (wait || ears === "closing") return;
    setNote(""); setTapped(false);
    if (live) { pressed.current = 0; void finish(); return; }
    pressed.current = performance.now();
    const mine = pressed.current;
    void allowedAlready().then((ok) => { if (!ok && pressed.current === mine) pressed.current = 0; }); // the question gets in the way of holding, so treat it as a tap
    void start();
  };
  const up = () => { if (pressed.current && performance.now() - pressed.current > HOLD) void finish(); else if (live) setTapped(true); pressed.current = 0; };
  const keys = useRef({ down, up }); keys.current = { down, up };
  const talks = both || !typing;
  useEffect(() => {
    if (!talks || typing) return; // Space only talks for people who talk
    const elsewhere = (e: KeyboardEvent) => e.target instanceof Element && Boolean(e.target.closest("input, textarea, a, summary, dialog, button:not(.talk)"));
    const on = (e: KeyboardEvent) => { if (e.code !== "Space" || elsewhere(e)) return; e.preventDefault(); const now = performance.now(); if (!e.repeat && now > deaf.current && now - typed.current > 1500) keys.current.down(); };
    const off = (e: KeyboardEvent) => { if (e.code !== "Space" || elsewhere(e)) return; e.preventDefault(); keys.current.up(); };
    addEventListener("keydown", on); addEventListener("keyup", off);
    return () => { removeEventListener("keydown", on); removeEventListener("keyup", off); };
  }, [talks, typing]);

  const queued = useRef(false);
  const submit = async () => {
    const words = draft.trim(), asked = stage;
    // Sent while somebody else was still talking? It goes as soon as they've finished. It used to do nothing, and leave you stood there.
    if (words && !only && wait) { queued.current = true; return; }
    if (!words || only || performance.now() < deaf.current) return;
    queued.current = false;
    setNote(""); setDraft("");
    typedLast.current = true;
    if (!(await onSay(words, true)) && part.current === asked) setDraft((now) => now || words);
  };
  useEffect(() => { if (!wait && queued.current) { queued.current = false; const t = setTimeout(() => void submit(), Math.max(0, deaf.current - performance.now()) + 20); return () => clearTimeout(t); } }, [wait]); // eslint-disable-line react-hooks/exhaustive-deps
  const late = hurry !== undefined && hurry <= 1;
  useEffect(() => { if (!late) return; if (live) void finish(); else if (draft.trim()) void submit(); }, [late]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`talkbox ${both ? "both" : ""}`}>
      {note && <p className="error" role="alert">{note}</p>}
      {talks && (
        <>
          {live && <p className="heard" aria-live="off">{text || (ears === "opening" ? "Opening the microphone…" : "Listening…")}</p>}
          <div className={`say ${nudge && !live && !wait ? "nudge" : ""}`}><button type="button" className={`btn talk ${live ? "live" : ""}`} aria-disabled={Boolean(wait) || ears === "closing"}
            onPointerDown={(e) => { if (e.button) return; touched.current = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* it's already let go */ } down(); }}
            onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}
            onClick={() => { if (touched.current) { touched.current = false; return; } down(); pressed.current = 0; if (!live) setTapped(true); }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.500" y="2" width="7" height="12" rx="3.500" /><path d="M5 11a7 7 0 0014 0M12 18v4" /></svg>
            {wait ?? (ears === "closing" ? "Got it…" : live ? tapped ? "Tap to send" : "Let go to send" : label)}
          </button>
          {!both && ears === "off" && <button type="button" className="swap" aria-label="Type instead" title="Type instead" onClick={() => swap(true)}><Keys /></button>}</div>
        </>
      )}
      {!talks || both ? (
        <form className={`typebox ${both ? "" : "one"}`} onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <input ref={box} value={draft} maxLength={MAX_WORDS} placeholder={placeholder} aria-label={placeholder} autoComplete="off" enterKeyHint="send" onKeyDown={() => { typed.current = performance.now(); }} onChange={(e) => { queued.current = false; if (performance.now() > deaf.current) setDraft(e.target.value); onStir?.(); }} />
          {both || draft.trim() ? <button className="btn main" disabled={!draft.trim() || only} aria-disabled={Boolean(wait)}>{wait && !both && wait !== NO_SIGNAL ? "Wait…" : send}</button>
            : <button type="button" className="swap" aria-label="Use my voice" title="Use my voice" onClick={() => swap(false)}><Voice /></button>}
        </form>
      ) : null}
    </div>
  );
}
