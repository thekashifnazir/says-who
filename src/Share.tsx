import { useEffect, useRef, useState } from "react";
import type { CardView } from "../shared/game";
import { drawCard } from "./card";
import { ClipBox } from "./ClipBox";
import { cardUrl, invitation } from "./invitation";
import "./clip.css";
import "./share.css";

/** A phone sends the picture, the words and the link in one go. */
const sends = (file: File) => matchMedia("(pointer: coarse)").matches && Boolean(navigator.canShare?.({ files: [file] }));
const cancelled = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

/**
 * Two buttons: one that sends the lot, where that's possible, and one that copies the link. Some apps keep the picture and drop
 * the words, and some do the opposite, so the link's in the words, and there's always the other button.
 * The picture's drawn straight away, because phones only share what's ready when you tap.
 */
export function Share({ card, mine, clip = null }: { card: CardView; mine: boolean; /** How it ended, if this phone could film it. It goes with the same words and link. */ clip?: File | null }) {
  const [file, setFile] = useState<File | null>(null), [watching, setWatching] = useState(false), [done, setDone] = useState<"" | "copied" | "saved">(""), [note, setNote] = useState(""), timer = useRef(0);
  const { asked } = card, url = cardUrl(card.code), text = invitation(card, mine);
  useEffect(() => { let gone = false; void drawCard(card).then((f) => { if (!gone) setFile(f); }).catch(() => {}); return () => { gone = true; clearTimeout(timer.current); }; }, [card.code, asked]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = (what: "copied" | "saved") => { setNote(""); setDone(what); clearTimeout(timer.current); timer.current = window.setTimeout(() => setDone(""), 2500); };
  const send = async (what: File) => {
    try { await navigator.share({ files: [what], text: `${text} ${url}` }); }
    catch (e) { if (!cancelled(e)) await navigator.share({ text: `${text} ${url}` }).catch((again: unknown) => { if (!cancelled(again)) setNote(`It wouldn’t send from here. The link’s ${url}`); }); }
  };
  const save = (what: File) => { const a = document.createElement("a"), at = URL.createObjectURL(what); a.href = at; a.download = what.name; a.click(); setTimeout(() => URL.revokeObjectURL(at), 5000); show("saved"); };
  const copy = async () => { try { await navigator.clipboard.writeText(url); show("copied"); } catch { setNote(`Here’s the link: ${url}`); } };
  return (
    <div className="share">
      {file && (sends(file) ? <button type="button" className="btn" onClick={() => void send(file)}>Share the card</button> : <button type="button" className="btn" onClick={() => save(file)}>{done === "saved" ? "Saved ✓" : "Save the card"}</button>)}
      {clip && <button type="button" className="btn" onClick={() => setWatching(true)}>{sends(clip) ? "Share the clip" : "Watch the clip"}</button>}
      {clip && watching && <ClipBox clip={clip} label={sends(clip) ? "Send it" : done === "saved" ? "Saved ✓" : "Save it"} onSend={() => (sends(clip) ? void send(clip) : save(clip))} onClose={() => setWatching(false)} />}
      <button type="button" className="btn" onClick={() => void copy()}>{done === "copied" ? "Copied ✓" : "Copy link"}</button>
      {asked && <p className="onit">On the card{clip ? " and in the clip" : ""}: “{asked}”</p>}
      <p className="note" role="status">{note || (done && <span className="sr">{done === "copied" ? "Copied" : "Saved"}</span>)}</p>
    </div>
  );
}
