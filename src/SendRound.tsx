import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { useJob } from "./bits";
import { playerKey } from "./keys";
import { guestUrl } from "./types";

/** Your friend gets the same person, and has to find a name of their own. The link works from the moment you press this. */
export function SendRound({ code, the }: { code: string; the: string }) {
  const share = useMutation(api.guests.share), { run, error, setError } = useJob(), [copied, setCopied] = useState(false), url = guestUrl(code), sends = "share" in navigator && matchMedia("(pointer: coarse)").matches;
  const who = the.replace(/^your\b/, "my"), text = `I’ve forgotten ${who}’s name, so I’m sending them round to you. See if you can get it out of them:`;
  // The phone only lets us share from inside the tap, so the two go off together.
  const send = () => void run(async () => {
    const open = share({ code, key: playerKey() });
    try { if (sends) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); setCopied(true); setTimeout(() => setCopied(false), 2500); } }
    catch (e) { if (!(e instanceof DOMException && e.name === "AbortError")) setError(`Here’s the link: ${url}`); }
    await open;
  });
  return <><button type="button" className="btn main huge" onClick={send}>{copied ? "Link copied ✓" : "Send them round to a friend"}</button><p className="sr" role="status">{copied ? "Copied" : ""}</p>{error}</>;
}
