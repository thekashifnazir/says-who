import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { playerKey } from "./keys";
import { loud, sayError, type Mine, type Room } from "./types";

const SURE = [[1, "Just a guess"], [2, "Pretty sure"], [3, "Swear on it"]] as const;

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
        <div className="sure" role="group" aria-label="How sure are you?">
          <p>How sure are you?</p>
          {SURE.map(([n, label]) => (
            <button key={n} className="btn" aria-pressed={vote.stake === n} onClick={() => void send(vote.side, n)}>
              {label}<small>+{n * 100} or −{n * 50}</small>
            </button>
          ))}
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
