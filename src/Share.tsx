import { useMutation } from "convex/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "../convex/_generated/api";
import type { CardView } from "../shared/game";
import { secs } from "./best";
import { drawCard } from "./card";
import { ClipBox } from "./ClipBox";
import { Chain, Door, Film, Post, Send } from "./icons";
import { cardUrl, invitation } from "./invitation";
import { playerKey } from "./keys";
import { guestUrl } from "./types";
import "./clip.css";
import "./share.css";

/** A phone sends the picture, the words and the link in one go. Some browsers can say what they'd share and then can't share it, so ask about both. */
const sends = (file: File) => "share" in navigator && matchMedia("(pointer: coarse)").matches && Boolean(navigator.canShare?.({ files: [file] }));
const cancelled = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

/** Somebody you made up can go round to a friend. `took` is how long you needed, if you got it. */
export type Dare = { code: string; the: string; took: number | null };
export const dareText = ({ the, took }: Dare) => { const who = the.replace(/^your\b/, "my"); return took ? `I forgot ${who}’s name, and got it out of them in ${secs(took)}. I’m sending them round to you. Beat that:` : `I’ve forgotten ${who}’s name, so I’m sending them round to you. See if you can get it out of them:`; };

/**
 * One button, and then everything there is to send. Some apps keep the picture and drop the words, and some do the opposite, so
 * the link's in the words, and there's always the link by itself.
 */
export function Share({ card, mine, clip = null, dare = null }: { card: CardView; mine: boolean; /** How it ended, if this phone could film it. It goes with the same words and link. */ clip?: File | null; dare?: Dare | null }) {
  const [file, setFile] = useState<File | null>(null), [watching, setWatching] = useState(false), [open, setOpen] = useState(false), [done, setDone] = useState<"" | "dared" | "copied" | "saved" | "filed">(""), [note, setNote] = useState(""), timer = useRef(0), box = useRef<HTMLDialogElement>(null);
  const sendRound = useMutation(api.guests.share), { asked } = card, url = cardUrl(card.code), text = invitation(card, mine);
  // The picture's drawn straight away, because phones only share what's ready when you tap.
  useEffect(() => { let gone = false; void drawCard(card).then((f) => { if (!gone) setFile(f); }).catch(() => {}); return () => { gone = true; clearTimeout(timer.current); }; }, [card.code, asked]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) box.current?.showModal(); }, [open]);
  const show = (what: typeof done) => { setNote(""); setDone(what); clearTimeout(timer.current); timer.current = window.setTimeout(() => setDone(""), 2500); };
  const send = async (what: File) => {
    try { await navigator.share({ files: [what], text: `${text} ${url}` }); }
    catch (e) { if (!cancelled(e)) await navigator.share({ text: `${text} ${url}` }).catch((again: unknown) => { if (!cancelled(again)) setNote(`It wouldn’t send from here. The link’s ${url}`); }); }
  };
  const save = (what: File, as: "saved" | "filed") => { const a = document.createElement("a"), at = URL.createObjectURL(what); a.href = at; a.download = what.name; a.click(); setTimeout(() => URL.revokeObjectURL(at), 5000); show(as); };
  const copy = async () => { try { await navigator.clipboard.writeText(url); show("copied"); } catch { setNote(`Here’s the link: ${url}`); } };
  /** Your friend gets the same person, and has to find a name of their own. The link works from the moment you press this. */
  const darePal = async (d: Dare) => {
    const theirs = guestUrl(d.code), words = dareText(d), opening = sendRound({ code: d.code, key: playerKey() }); // the phone only lets us share from inside the tap, so the two go off together
    try { if ("share" in navigator && matchMedia("(pointer: coarse)").matches) await navigator.share({ text: words, url: theirs }); else { await navigator.clipboard.writeText(`${words} ${theirs}`); show("dared"); } }
    catch (e) { if (!cancelled(e)) setNote(`Here’s the link: ${theirs}`); }
    await opening.catch(() => setNote("They won’t go round just now. Try again."));
  };
  const row = (icon: ReactNode, words: string, onClick: () => void, first = false) => <button key={words} type="button" className={`btn ${first ? "bold" : ""}`} onClick={onClick}>{icon}<span>{words}</span></button>;
  const rows = [
    dare && ((first: boolean) => row(<Door />, done === "dared" ? "Copied ✓" : dare.took ? `Dare a friend to beat ${secs(dare.took)}` : "Dare a friend", () => void darePal(dare), first)),
    clip && ((first: boolean) => row(<Film />, "The clip", () => setWatching(true), first)),
    file && ((first: boolean) => row(<Post />, done === "filed" ? "Saved ✓" : sends(file) ? "The card" : "Save the card", () => (sends(file) ? void send(file) : save(file, "filed")), first)),
    (first: boolean) => row(<Chain />, done === "copied" ? "Copied ✓" : "Copy the link", () => void copy(), first),
  ].filter((r) => r !== null);
  return <>
    <button type="button" className="btn bold sharing" aria-haspopup="dialog" onClick={() => setOpen(true)}><Send /><span>{dare ? "Dare a friend" : "Share"}</span></button>
    {open && <dialog ref={box} className="sends" aria-label="Share" onClose={(e) => { if (e.target === e.currentTarget) setOpen(false); }} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div>
        {rows.map((r, i) => r(i === 0))}
        {asked && <p className="onit">On the card{clip ? " and in the clip" : ""}: “{asked}”</p>}
        <p className="note" role="status">{note || (done && <span className="sr">{done === "dared" || done === "copied" ? "Copied" : "Saved"}</span>)}</p>
        <button type="button" className="link" onClick={() => box.current?.close()}>Close</button>
      </div>
      {clip && watching && <ClipBox clip={clip} label={sends(clip) ? "Send it" : done === "saved" ? "Saved ✓" : "Save it"} onSend={() => (sends(clip) ? void send(clip) : save(clip, "saved"))} onClose={() => setWatching(false)} />}
    </dialog>}
  </>;
}
