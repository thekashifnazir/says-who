import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { sayError } from "./App";
import { voterKey } from "./keys";
import { Proof } from "./Proof";
import type { RoomView } from "./types";

export function Sides({ room }: { room: RoomView }) {
  const cast = useMutation(api.rooms.castVote);
  const [error, setError] = useState("");
  const pick = (side: "a" | "b") => {
    setError("");
    cast({ code: room.code, voterKey: voterKey(), side }).catch((e: unknown) => setError(sayError(e)));
  };
  return (
    <div className="sides" role="group" aria-label="Pick a side">
      {(["a", "b"] as const).map((s) => (
        <button key={s} className={`side ${s}`} aria-pressed={room.myVote === s} onClick={() => pick(s)}>
          <span className="who">{s === "a" ? room.aName : room.bName} says</span>
          <span className="claim">{s === "a" ? room.a : room.b}</span>
          <span className="picked">{room.myVote === s ? "You’re with them ✓" : "Tap to back them"}</span>
        </button>
      ))}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

export function Phone({ room }: { room: RoomView }) {
  return (
    <main className="phone">
      <p className="brand">Says Who? <span className="code">{room.code}</span></p>
      {(room.phase === "talk" || room.phase === "check") && (
        <section className="wait">
          <h1>You’re in.</h1>
          <p>{room.phase === "talk" ? "They’re still arguing. You’ll pick a side in a moment." : "Getting the wording right. Nearly there."}</p>
          {room.transcript && <p className="heard" aria-live="off">{room.transcript}</p>}
        </section>
      )}
      {room.phase === "vote" && (
        <section>
          <h1 className="question">{room.question}</h1>
          <Sides room={room} />
          <p className="small" aria-live="polite">{room.myVote ? "You can switch until the proof goes up." : "Who’s right?"}</p>
        </section>
      )}
      {room.phase === "proof" && <Proof room={room} />}
    </main>
  );
}
