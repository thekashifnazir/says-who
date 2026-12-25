import { useAction } from "convex/react";
import { useState, type FormEvent } from "react";
import { api } from "../convex/_generated/api";
import { sayError, type Room } from "./types";
import type { ReactNode } from "react";

const TRY = [
  ["Tomatoes are a vegetable", "No, a tomato’s a fruit"],
  ["Edinburgh’s further west than Bristol", "Don’t be daft, Bristol is"],
  ["Hot water can freeze faster than cold", "That’s impossible"],
] as const;
let typed = { you: "", them: "" }; // still there if it couldn't make sense of it

/** What they typed, in their own words. It stays in this browser. */
export const words = () => typed;

/** An argument you're having with somebody who isn't here. Type both sides, and it goes through the real thing. */
export function OwnTalk({ me, bar }: { room: Room; me: { code: string; ownerKey: string }; bar: (buttons: ReactNode) => ReactNode }) {
  const wrapUp = useAction(api.voice.wrapUp);
  const [f, setF] = useState(typed);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const change = (next: typeof typed) => { typed = next; setF(next); };
  const ready = f.you.trim().length > 1 && f.them.trim().length > 1;
  async function settle(e: FormEvent) {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    const flat = (s: string) => s.replace(/\s+/g, " ").trim();
    try { await wrapUp({ ...me, transcript: `Speaker A: ${flat(f.you)}\nSpeaker B: ${flat(f.them)}` }); } catch (x) { setError(sayError(x)); setBusy(false); }
  }
  return (
    <form className="step" onSubmit={(e) => void settle(e)}>
      <section className="body check own">
        <h1>What are you arguing about?</h1>
        <p>Type both sides. It’ll search the web for the line that settles it.</p>
        <div className="two">
          <label className="field a">You say<textarea rows={2} maxLength={160} autoFocus value={f.you} placeholder={TRY[0][0]} onChange={(e) => change({ ...f, you: e.target.value })} /></label>
          <label className="field b">They say<textarea rows={2} maxLength={160} value={f.them} placeholder={TRY[0][1]} onChange={(e) => change({ ...f, them: e.target.value })} /></label>
        </div>
        <div className="tricks"><span>Stuck?</span>{TRY.map(([you, them]) => <button key={you} type="button" className="btn" onClick={() => change({ you, them })}>{you}</button>)}</div>
        {error && <p className="error" role="alert">{error}</p>}
      </section>
      {bar(<button className="btn big" disabled={!ready || busy}>{busy ? "Working out the question…" : "Settle it"}</button>)}
    </form>
  );
}
