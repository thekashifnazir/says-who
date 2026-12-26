import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { withA } from "../shared/known";
import { api } from "../convex/_generated/api";
import { Back } from "./Back";
import { playerKey } from "./keys";
import { capital, themOf } from "./types";
import "./street.css";

const nameOf = (person: "neighbour" | "gym" | "boss" | "guest", title?: string) => themOf({ person, guest: person === "guest" ? { title: title ?? "Somebody", they: "they" } as never : null });
const dayOf = (at: number) => { const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86_400_000); return days < 1 ? "Today" : days === 1 ? "Yesterday" : new Date(at).toLocaleDateString("en-GB", { weekday: "long" }); };

/** What the street knows about you: everything they'd pass on, who's heard it, and one button that gets rid of the lot. */
export function Street() {
  const [key] = useState(playerKey), file = useQuery(api.memory.file, { key }), forget = useMutation(api.memory.forgetMe);
  const [state, setState] = useState<"" | "asking" | "gone" | "stuck">("");
  const clear = () => { setState("asking"); forget({ key }).then(() => setState("gone"), () => setState("stuck")); };
  const notes = file?.notes ?? [];
  return (
    <main className="words known">
      <Back />
      <h1>What the street knows about you</h1>
      {!file ? <p className="st-plain" role="status">Listening at the hedge…</p> : notes.length === 0 ? (
        <p className="st-plain" role="status">{state !== "gone" ? "Nothing yet. Answer the door, and give them a day." : file.going ? "They’ve forgotten you. Supermemory’s copy is being deleted now." : "They’ve forgotten you, and Supermemory’s copy is gone too."}</p>
      ) : (
        <>
          <p className="st-plain">All true, and all things you did or said at the door. It’s gone in a week.</p>
          {file.muddle && <p className="st-muddle"><strong>Your story keeps changing.</strong> So was the name for {file.muddle.map(withA).join(", or ")}?</p>}
          <ul>
            {notes.map(({ id, at, from, title, says, to }) => (
              <li key={id} data-who={from}>
                <i aria-hidden="true">{from === "guest" ? "?" : ""}</i>
                <div>
                  <strong>{nameOf(from, title).title}</strong>
                  <q>{says.replace(/'/g, "’")}</q>
                  <small>{dayOf(at)}{to && `. ${capital(nameOf(to.person, to.title).the)} has heard`}</small>
                </div>
              </li>
            ))}
          </ul>
          <div className="st-end">
            <button type="button" className="btn st-forget" onClick={clear} disabled={state === "asking"}>{state === "asking" ? "Forgetting…" : "Make them forget"}</button>
            <p role={state === "stuck" ? "alert" : undefined}>{state === "stuck" ? "That didn’t go through, so they still know. Try again." : "Deletes all of this, here and at Supermemory. Your cards and chats stay till their week’s up."}</p>
          </div>
        </>
      )}
    </main>
  );
}
