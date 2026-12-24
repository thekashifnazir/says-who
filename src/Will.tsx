import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { Cloud } from "./Internet";
import { playerKey } from "./keys";
import { loud, quoted, sayError, type Mine, type Room } from "./types";

type Will = NonNullable<Room["will"]>;
const claim = (room: Room, s: "a" | "b") => (s === "a" ? room.a : room.b);
const speaker = (room: Room, s: "a" | "b") => (s === "a" ? room.aName : room.bName);

/** Who changed the most minds. The biggest side doesn't win, the best talker does. */
export function willResult(will: Will) {
  const toA = will.movers.filter((m) => m.to === "a").length;
  const toB = will.movers.length - toA;
  return { toA, toB, winner: toA === toB ? null : toA > toB ? ("a" as const) : ("b" as const) };
}

/** The big screen: a pitch each, a second vote, then who moved. */
export function WillStage({ room, mine }: { room: Room; mine: Mine }) {
  const will = room.will!;
  if (will.turn === "a" || will.turn === "b") {
    const name = speaker(room, will.turn);
    return (
      <section className={`body pitch ${will.turn}`}>
        <p className="who">{name ? `${name}, change their minds` : "Whoever’s on this side, change their minds"}</p>
        <h2 className={loud(claim(room, will.turn))}>{claim(room, will.turn)}</h2>
        <div className="fuse" key={will.turn} role="img" aria-label="Twenty seconds"><span style={{ animationDuration: "20s" }} /></div>
      </section>
    );
  }
  if (will.turn === "vote") {
    return (
      <section className="body">
        <h2 className="shout">Stay or switch?</h2>
        {mine?.vote ? <Again room={room} mine={mine} /> : <div className="sides">{(["a", "b"] as const).map((s) => <div key={s} className={`side ${s}`}><span className={`claim ${loud(room.a, room.b)}`}>{claim(room, s)}</span></div>)}</div>}
        <div className="fuse" role="img" aria-label="Fifteen seconds"><span style={{ animationDuration: "15s" }} /></div>
      </section>
    );
  }
  const { winner } = willResult(will);
  const name = winner && speaker(room, winner);
  const all = will.after.a + will.after.b || 1;
  return (
    <section className="body reveal">
      <h2 className={`ruling ${winner ?? ""}`}>{winner ? (name ? `${name} wins by force of will.` : `${quoted(claim(room, winner))} wins by force of will.`) : will.movers.length ? "Dead even." : "Nobody budged."}</h2>
      <div className="tug" role="img" aria-label={`Before: ${will.before.a} to ${will.before.b}. After: ${will.after.a} to ${will.after.b}.`}>
        <div className="a" style={{ flexGrow: Math.max(will.after.a / all, 0.12) }}><strong>{will.after.a}</strong><span>{room.a}</span><small>was {will.before.a}</small></div>
        <div className="b" style={{ flexGrow: Math.max(will.after.b / all, 0.12) }}><strong>{will.after.b}</strong><span>{room.b}</span><small>was {will.before.b}</small></div>
      </div>
      {will.movers.length > 0 && <p className="mine">Changed sides: {will.movers.flatMap((m) => room.players.find((p) => p.id === m.playerId) ?? []).map((p) => `${p.face} ${p.name}`).join(", ")}</p>}
    </section>
  );
}

function Again({ room, mine }: { room: Room; mine: NonNullable<Mine> }) {
  const again = useMutation(api.will.again);
  const [error, setError] = useState("");
  const now = mine.vote!.second ?? mine.vote!.side;
  return (
    <>
      <div className="sides" role="group" aria-label="Stay or switch">
        {(["a", "b"] as const).map((s) => (
          <button key={s} className={`side ${s}`} aria-pressed={now === s} onClick={() => { setError(""); again({ code: room.code, key: playerKey(), side: s }).catch((e: unknown) => setError(sayError(e))); }}>
            <span className={`claim ${loud(room.a, room.b)}`}>{claim(room, s)}</span>
            <span className="picked">{s === mine.vote!.side ? (now === s ? "Staying put ✓" : "Stay after all") : now === s ? "Switched ✓" : "Switch to this"}</span>
          </button>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}

export function WillPhone({ room, mine }: { room: Room; mine: NonNullable<Mine> }) {
  const will = room.will!;
  if (will.turn === "a" || will.turn === "b") {
    return <><Cloud mood="looking" /><h1>{speaker(room, will.turn) || "This side"} gets the last word.</h1><p className={`tag ${will.turn}`}>{claim(room, will.turn)}</p><p>Listen. You can change your mind in a moment.</p></>;
  }
  if (will.turn === "vote") return mine.vote ? <><h1>Stay or switch?</h1><Again room={room} mine={mine} /></> : <><h1>You sat this one out.</h1><p>Watch who cracks.</p></>;
  const { winner } = willResult(will);
  const moved = will.movers.find((m) => m.playerId === mine.playerId);
  return (
    <>
      <h1 className={`ruling ${winner ?? ""}`}>{winner ? `${speaker(room, winner) || quoted(claim(room, winner))} wins.` : will.movers.length ? "Dead even." : "Nobody budged."}</h1>
      <p className="mine">{moved ? "They got you. You switched." : mine.vote ? "You stood your ground." : "You sat this one out."}</p>
      <p>No points for this one. Only glory.</p>
      <Cloud mood={moved ? "pleased" : "smug"} />
    </>
  );
}
