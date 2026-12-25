import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../convex/_generated/api";
import { Cloud } from "./Internet";
import { playerKey } from "./keys";
import { signed } from "./Solo";
import { loud, quoted, sayError, type Mine, type Room } from "./types";

type Will = NonNullable<Room["will"]>;
type Side = "a" | "b";
const claim = (room: Room, s: Side) => (s === "a" ? room.a : room.b);
/** The person doing the talking: a player if they're in the room, or the name the host typed. */
export function speaker(room: Room, s: Side) {
  const player = room.players.find((p) => p.id === room.will?.speakers[s]);
  return player ? player.name : s === "a" ? room.aName : room.bName;
}

/** Who changed the most minds. The biggest side doesn't win, the best talker does. */
export function willResult(will: Will) {
  const won = (s: Side) => will.movers.filter((m) => m.to === s && m.playerId !== will.speakers[s]).length; // your own mind doesn't count
  const toA = won("a");
  const toB = won("b");
  return { toA, toB, winner: toA === toB ? null : toA > toB ? ("a" as const) : ("b" as const) };
}
const deadEven = (will: Will) => { const { toA } = willResult(will); return toA ? `Dead even: ${toA} ${toA === 1 ? "mind" : "minds"} each.` : "Nobody was won over."; };
/** What each talker earned. Changing your own mind doesn't pay. */
const earned = (will: Will, s: Side) => 100 * willResult(will)[s === "a" ? "toA" : "toB"];

/** Burns down in step with the server. Open the page half way through a turn and it starts half way down. */
export function Fuse({ seconds, until }: { seconds: number; until?: number | null }) {
  const [gone] = useState(() => (until && performance.now() < 15_000 ? Math.min(seconds, Math.max(0, seconds - (until - Date.now()) / 1000)) : 0));
  return <div className="fuse" role="img" aria-label={`${Math.round(seconds - gone)} seconds`}><span style={{ animationDuration: `${seconds}s`, animationDelay: `${-gone}s` }} /></div>;
}

/** The big screen: a pitch each, a second vote, then who moved. */
export function WillStage({ room, mine }: { room: Room; mine: Mine }) {
  const will = room.will!;
  if (will.turn === "a" || will.turn === "b") {
    const name = speaker(room, will.turn);
    const face = room.players.find((p) => p.id === will.speakers[will.turn as Side])?.face;
    return (
      <section className={`body pitch ${will.turn}`}>
        {will.devil && <p className="who">You all agree. How dull.</p>}
        <h2>{face} {name}, you’re up.</h2>
        <p className={`who ${claim(room, will.turn).length > 60 ? "wordy" : ""}`}>{will.devil ? "Argue the other side" : "Your side"}: {quoted(claim(room, will.turn))}. {will.speakers[will.turn] ? "100 points for every mind you change." : "No points, because you’re not playing. Do it for love."}</p>
        <Fuse key={will.turn} seconds={20} until={room.until} />
      </section>
    );
  }
  if (will.turn === "vote") {
    return (
      <section className="body">
        <h2 className="shout">Stay or switch?</h2>
        {mine ? <Again room={room} mine={mine} /> : <div className="sides">{(["a", "b"] as const).map((s) => <div key={s} className={`side ${s}`}><span className={`claim ${loud(room.a, room.b)}`}>{claim(room, s)}</span></div>)}</div>}
        <Fuse seconds={15} until={room.until} />
      </section>
    );
  }
  const { winner } = willResult(will);
  const name = winner && speaker(room, winner);
  const all = will.after.a + will.after.b || 1;
  return (
    <section className="body reveal">
      <h2 className={`ruling ${winner ?? ""}`}>{winner ? will.proofNext ? `${name || quoted(claim(room, winner))} changed the most minds.` : `${name || quoted(claim(room, winner))} wins by force of will.` : will.movers.length ? deadEven(will) : "Nobody budged."}</h2>
      <div className="tug" role="img" aria-label={`Before: ${will.before.a} to ${will.before.b}. After: ${will.after.a} to ${will.after.b}.`}>
        {(["a", "b"] as const).map((s) => (
          <div key={s} className={s} style={{ flexGrow: Math.max(will.after[s] / all, 0.12) }}>
            <strong>{will.after[s]}</strong><span>{claim(room, s)}</span>
            <small>was {will.before[s]}{earned(will, s) > 0 && will.speakers[s] ? `. ${speaker(room, s)} earns ${earned(will, s)}` : ""}</small>
          </div>
        ))}
      </div>
      {will.proofNext && <p className="mine">But are they right?</p>}
      {will.movers.length > 0 && <p className="mine">Changed sides: {will.movers.flatMap((m) => room.players.find((p) => p.id === m.playerId) ?? []).map((p) => `${p.face} ${p.name}`).join(", ")}</p>}
    </section>
  );
}

function Again({ room, mine }: { room: Room; mine: NonNullable<Mine> }) {
  const again = useMutation(api.will.again);
  const [error, setError] = useState("");
  const first = mine.vote && !mine.vote.late ? mine.vote.side : null;
  const now = mine.vote ? (mine.vote.second ?? mine.vote.side) : null;
  return (
    <>
      <div className="sides" role="group" aria-label={first ? "Stay or switch" : "Pick a side"}>
        {(["a", "b"] as const).map((s) => (
          <button key={s} className={`side ${s}`} aria-pressed={now === s} onClick={() => { setError(""); again({ code: room.code, key: playerKey(), side: s }).catch((e: unknown) => setError(sayError(e))); }}>
            <span className={`claim ${loud(room.a, room.b)}`}>{claim(room, s)}</span>
            <span className="picked">{!first ? (now === s ? "That’s your pick ✓" : "Tap to pick") : s === first ? (now === s ? "Staying put ✓" : "Stay after all") : now === s ? "Switched ✓" : "Switch to this"}</span>
          </button>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}

export function WillPhone({ room, mine }: { room: Room; mine: NonNullable<Mine> }) {
  const will = room.will!;
  const talking = will.turn === "a" || will.turn === "b" ? will.turn : null;
  const myTurn = talking !== null && will.speakers[talking] === mine.playerId;
  useEffect(() => { if (myTurn) navigator.vibrate?.([200, 100, 200, 100, 400]); }, [myTurn]);
  if (talking) {
    const next = talking === "a" && will.speakers.b === mine.playerId;
    return myTurn
      ? <div className="up"><h1>You’re up!</h1>{will.devil && <p className="mine">Everyone agrees, so you’re arguing the other side.</p>}<p className={`tag ${talking}`}>{claim(room, talking)}</p><p className="mine">Say it out loud. 100 points for every mind you change.</p><Fuse seconds={20} until={room.until} /></div>
      : <><Cloud mood="looking" /><h1>{next ? "You’re next." : `Listen to ${speaker(room, talking)}.`}</h1><p>{next ? `You’ve got twenty seconds for ${quoted(claim(room, "b"))}. Think fast.` : "Are they changing your mind? You vote again in a moment."}</p><Fuse key={talking} seconds={20} until={room.until} /></>;
  }
  if (will.turn === "vote") return <><h1>{mine.vote && !mine.vote.late ? "Stay or switch?" : "Pick a side."}</h1><Again room={room} mine={mine} /><Fuse seconds={15} until={room.until} /></>;
  const { winner } = willResult(will);
  const moved = will.movers.find((m) => m.playerId === mine.playerId);
  const mySide = will.speakers.a === mine.playerId ? "a" : will.speakers.b === mine.playerId ? "b" : null;
  const me = room.players.find((p) => p.id === mine.playerId);
  const pay = mySide ? earned(will, mySide) : 0;
  return (
    <>
      <h1 className={`ruling ${winner ?? ""}`}>{winner ? (will.proofNext ? `${winner === mySide ? "You" : speaker(room, winner) || quoted(claim(room, winner))} changed the most minds.` : winner === mySide ? "You win!" : `${speaker(room, winner) || quoted(claim(room, winner))} wins.`) : will.movers.length ? deadEven(will) : "Nobody budged."}</h1>
      <p className="mine">{mySide ? (pay ? `You changed ${pay / 100} ${pay === 100 ? "mind" : "minds"}. +${pay}` : moved ? "You changed one mind. Your own." : "You didn’t change a single mind.") : moved ? "They got you. You switched." : mine.vote ? "You stood your ground." : "You sat this one out."}</p>
      {me && <p>{me.face} You’re on <strong>{signed(me.score)}</strong>.</p>}
      {will.proofNext && <p>Now for the proof. If you switched, your bet went with you.</p>}
      <Cloud mood={moved ? "pleased" : "smug"} />
    </>
  );
}
