import { useQuery } from "convex/react";
import { useState, type ReactNode } from "react";
import { api } from "../convex/_generated/api";
import { signed } from "./Solo";
import type { Player, Room } from "./types";

const HECKLES = { clap: "👏", laugh: "😂", eyeroll: "🙄" } as const;

/** Always at the bottom of the big screen: who's here, who we're waiting for, and the next button. */
export function Bar({ room, online, onRemove, internet, crowd = true, children }: { crowd?: boolean; internet: ReactNode; room: Room; online: Set<string>; onRemove?: (id: Player["id"]) => void; children: ReactNode }) {
  const [asking, setAsking] = useState<string | null>(null);
  const noise = new Map(useQuery(api.presence.heckles, { code: room.code })?.map((h) => [h.playerId, h]));
  const voting = room.phase === "vote";
  const beat = room.reveal?.beat ?? -1;
  const waiting = voting ? room.players.filter((p) => !p.voted && online.has(p.id)) : [];
  const won = new Map(room.reveal?.results.map((r) => [r.playerId, r.points]));
  const players = voting ? [...room.players].sort((x, y) => Number(x.voted) - Number(y.voted)) : beat >= 3 ? [...room.players].sort((x, y) => y.score - x.score) : room.players;
  const settled = beat >= 3 || room.will?.turn === "done";
  const line = settled ? "" : room.players.length === 0 ? "Nobody’s in yet. Scan the code to join."
    : !voting ? "" : waiting.length === 0 ? "Everyone’s picked." : room.votesIn >= room.players.length && !room.opinion ? `How sure? Waiting for ${names(waiting)}` : `Waiting for ${names(waiting)}`;
  return (
    <footer className="bar">
      {crowd && <div className={`crowd ${players.length > 5 ? "packed" : ""}`}>
        {line && <p className="waiting" aria-live="polite">{line}</p>}
        <ul>
          {players.slice(0, 10).map((p) => {
            const points = won.get(p.id) ?? 0, heckle = noise.get(p.id);
            return (
              <li key={p.id} className={[online.has(p.id) ? "" : "away", voting && !p.voted ? "undecided" : ""].join(" ")}>
                {heckle && <span key={heckle.count} className="heckle" aria-hidden="true">{HECKLES[heckle.kind]}</span>}
                {onRemove ? <button className="face" aria-label={`${p.name}. Tap to remove from the room`} onClick={() => setAsking(asking === p.id ? null : p.id)}>{p.face}</button> : <span className="face">{p.face}</span>}
                {onRemove && asking === p.id
                  ? <button className="kick" onClick={() => { setAsking(null); onRemove(p.id); }}>Remove?</button>
                  : <span className="name">{p.name}{voting && p.voted ? " ✓" : ""}</span>}
                {room.number > 1 || settled ? <span className="score">{signed(p.score)}{beat >= 3 && points !== 0 && <em>{points > 0 ? ` +${points}` : ` −${-points}`}</em>}</span> : null}
              </li>
            );
          })}
          {players.length > 10 && <li className="more">+{players.length - 10} more</li>}
        </ul>
      </div>}
      {internet}
      <div className="actions">{children}</div>
    </footer>
  );
}

function names(list: Player[]) {
  const n = list.map((p) => p.name);
  if (n.length > 3) return `${n.slice(0, 2).join(", ")} and ${n.length - 2} more`;
  return n.length > 1 ? `${n.slice(0, -1).join(", ")} and ${n.at(-1)}` : n[0];
}

/** The search, as it happens. It says where we're looking, never who's winning. */
export function Search({ room }: { room: Room }) {
  const s = room.search;
  if (!s) return null;
  if (s.step === "failed") return <div className="search failed" role="status"><p><strong>The search fell over.</strong> No points will be lost.</p></div>;
  if (room.saved && !room.demo) return <div className="search"><p>We checked this one earlier, so there’s no waiting. An AI has picked a side from memory too.</p></div>;
  const at = { searching: 0, reading: 1, checking: 2, done: 3 }[s.step];
  const steps = [
    s.sites.length ? `Found ${s.sites.length} ${s.sites.length === 1 ? "site" : "sites"} to read` : "Finding places to look",
    at > 1 ? `Picked out ${s.lines} ${s.lines === 1 ? "line" : "lines"}` : s.taste ? "Looking for a poll" : "Reading for a line that settles it",
    at === 3 && s.lines === 0 ? "None of them settles it" : "Checking each line a second time",
  ];
  return (
    <div className="search">
      <p className="small">{room.demo ? "Replaying a saved check" : s.taste ? "No right answer, so let’s see what most people say" : s.again ? "No clear answer there. Asking the big names" : "The internet is looking it up"}</p>
      <ol>{steps.map((text, i) => <li key={i} className={i === 2 && at === 3 && s.lines === 0 ? "" : i < at ? "done" : i === at ? "now" : ""}>{text}</li>)}</ol>
      {s.sites.length > 0 && <p className="sites">{s.sites.join(" · ")}</p>}
    </div>
  );
}
