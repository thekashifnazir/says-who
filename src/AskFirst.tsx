import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Voice } from "./icons";
import { useTrouble } from "./bits";
import { keepTyping, mic as heardLast } from "./keys";
import { LINES } from "./lesson";
import { cool, micTrouble, warm, worked } from "./listen";
import { hush } from "./mumble";
import { pic } from "./pic";
import { doneAsking, isAsking, micNow, micWords, noMic, watchReady, type Mic } from "./ready";
import { heard, speak } from "./speak";
import { setMuted, useMuted } from "./voice";
import "./askfirst.css";

/** One of these in the page, waiting. It shows when somebody's about to open their first door. */
export const AskFirst = () => (useSyncExternalStore(watchReady, isAsking, isAsking) ? <Asking /> : null);

const HELLO = "ready hello";
function Asking() {
  const box = useRef<HTMLDialogElement>(null), muted = useMuted(), [played, setPlayed] = useState(false), [mic, setMic] = useState<Mic | null>(null), [asked, setAsked] = useState(false), [busy, setBusy] = useState(false);
  const tell = useTrouble();
  const look = () => micNow().then(setMic), words = mic && micWords(mic, asked, navigator.userAgent), phone = matchMedia("(pointer: coarse)").matches;
  useEffect(() => {
    box.current?.showModal(); void look();
    // They may go and change it while they're here.
    let status: PermissionStatus | undefined, gone = false; const again = () => void look();
    navigator.permissions?.query({ name: "microphone" as PermissionName }).then((s) => { if (!gone) { status = s; s.addEventListener("change", again); } }, () => {});
    return () => { gone = true; status?.removeEventListener("change", again); };
  }, []);
  const leave = (typing: boolean) => { hush(); keepTyping(typing); doneAsking(true); };
  const play = () => { if (muted) setMuted(false); setPlayed(true); heard(HELLO, { line: 0, coming: false, clips: [pic("/learn/hello.mp3")] }); void speak({ code: HELLO, person: "neighbour", mode: "solo" }, 0, LINES.hello.text, "warm"); };
  // The phone's own question comes up now, not halfway through a round. Then the microphone's let go of till they press the button.
  const ask = async () => { setBusy(true); hush(); await warm(); const now = await micNow(), got = await worked(); cool(); setBusy(false); if (got || now === "yes") return leave(false); tell(micTrouble()); setAsked(true); setMic(now); };
  // They've no choice but to type, so say why, and don't take it as what they like. Next time it might work.
  const without = () => { const why = mic === "no" ? "blocked" : "none"; tell(why); heardLast.refused = noMic(why); leave(false); };
  return (
    <dialog ref={box} className="ask-first" aria-label="Before you open the door" onCancel={(e) => { e.preventDefault(); hush(); doneAsking(false); }}>
      <h2 tabIndex={-1} autoFocus>Somebody’s at the door, and you’ve forgotten their name. Get them talking.</h2>
      <div className="hear">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z" /><path d="M15.500 9a4 4 0 010 6M18.500 6.500a8 8 0 010 11" /></svg>
        <p><b>{muted ? "Your sound’s off. He talks." : "Sound on. He talks."}</b></p>
        <button type="button" className="btn" onClick={play}>{muted ? "Turn it on" : "Hear him"}</button>
        {played && phone && <p className="silent"><span>Can’t hear him? Check it’s not on silent.</span></p>}
      </div>
      {words?.mic && <div className="hear"><Voice /><p><b>{words.mic}</b>{words.small && <span>{words.small}</span>}</p></div>}
      <button type="button" className="btn main huge" disabled={!words || busy} aria-live="polite" onClick={() => { if (words?.does === "ask") void ask(); else if (words?.does === "type") without(); else leave(false); }}>{busy ? "Say yes…" : words?.main ?? "I’m ready"}</button>
      {words?.type && <button type="button" className="rather" disabled={busy} onClick={() => leave(true)}>I’d rather type</button>}
    </dialog>
  );
}
