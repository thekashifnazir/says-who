import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { playerKey } from "./keys";
import { Sure } from "./Solo";
import { loud, sayError, type Mine, type Room } from "./types";

/** One job at a time: pick a side, then say how sure you are. */
export function Vote({ room, mine, join }: { room: Room; mine: Mine; join?: () => Promise<unknown> }) {
  const cast = useMutation(api.votes.cast);
  const [error, setError] = useState("");
  const vote = mine?.vote ?? null;
  async function send(side: "a" | "b", stake: 1 | 2 | 3) {
    setError("");
    try {
      if (!mine) await join?.();
      await cast({ code: room.code, key: playerKey(), side, stake });
    } catch (e) {
      setError(sayError(e));
    }
  }
  return (
    <div className="vote">
      <div className="sides" role="group" aria-label="Pick a side">
        {(["a", "b"] as const).map((s) => (
          <button key={s} className={`side ${s}`} aria-pressed={vote?.side === s} onClick={() => void send(s, vote?.stake ?? 1)}>
            {room.aName && <span className="who">{s === "a" ? room.aName : room.bName} says</span>}
            <span className={`claim ${loud(room.a, room.b)}`}>{s === "a" ? room.a : room.b}</span>
            <span className="picked">{vote?.side === s ? "That’s your pick ✓" : "Tap to pick"}</span>
          </button>
        ))}
      </div>
      {vote && !room.opinion && (
        <Sure picked={vote.stake} onPick={(n) => void send(vote.side, n)} />
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
