import type { Player, Room } from "./types";

const HECKLES = { clap: "👏", laugh: "😂", eyeroll: "🙄" } as const;

/** Everyone in the room, along the bottom of the big screen. */
export function Crowd({ room, online }: { room: Room; online: Set<string> }) {
  if (room.players.length === 0) return <p className="crowd-empty">Nobody’s in yet. Scan the code to join.</p>;
  const voting = room.phase === "vote";
  const waiting = voting ? room.players.filter((p) => !p.voted && online.has(p.id)) : [];
  return (
    <footer className="crowd">
      {voting && <p className="waiting" aria-live="polite">{waiting.length === 0 ? "Everyone’s picked." : `Waiting for ${names(waiting)}`}</p>}
      <ul>
        {room.players.map((p) => (
          <li key={p.id} className={[online.has(p.id) ? "" : "away", voting && !p.voted ? "undecided" : ""].join(" ")}>
            {p.heckle && <span key={p.heckle.count} className="heckle" aria-hidden="true">{HECKLES[p.heckle.kind]}</span>}
            <span className="face" aria-hidden="true">{p.face}</span>
            <span className="name">{p.name}{voting && p.voted ? " ✓" : ""}</span>
          </li>
        ))}
      </ul>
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
  const at = { searching: 0, reading: 1, checking: 2, done: 3, failed: 3 }[s.step];
  const steps = [
    s.sites.length ? `Found ${s.sites.length} ${s.sites.length === 1 ? "site" : "sites"} to read` : "Finding places to look",
    at > 1 ? `Picked out ${s.lines} ${s.lines === 1 ? "line" : "lines"}${s.thrownOut && at === 2 ? `, threw out ${s.thrownOut}` : ""}` : "Reading them for a line that settles it",
    "Checking each line a second time",
  ];
  return (
    <div className="search">
      <p className="small">{room.demo ? "Replaying a saved check" : "Looking for proof while you pick"}</p>
      <ol>
        {steps.map((text, i) => (
          <li key={i} className={i < at ? "done" : i === at ? "now" : ""}>{text}</li>
        ))}
      </ol>
      {s.sites.length > 0 && <p className="sites">{s.sites.join(" · ")}</p>}
      {s.step === "done" && <p className="ready">Ready when you are.</p>}
    </div>
  );
}
