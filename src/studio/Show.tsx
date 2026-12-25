import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { MOODS } from "../Internet";
import { loud, says, type Player, type Room } from "../types";
import { useLine, useTalking } from "../voice";
import { speaker, willResult } from "../Will";
import type { Line } from "../Live";
import type { Moment } from "../../shared/lines";
import type { Slots } from "./arrange";
import type { Beat, Side } from "./layout";
import { sfx } from "./sfx";
import { calm, Studio } from "./Studio";

const SIDES = ["a", "b"] as const;
const LONG_ENOUGH = 3300;

/** For a few seconds the whole screen is the winner jumping about and the loser getting gunged. Then the proof and the scores. */
export function useCutaway(room: Room, on: boolean) {
  const [showing, setShowing] = useState<string | null>(null);
  const seen = useRef(""), alone = useRef(false);
  alone.current = room.reveal?.results.length === 0;
  const beat = room.reveal?.beat ?? -1, key = `${room.roundId}`, outcome = room.reveal?.verdict?.outcome;
  const start = on && beat === 2 && !calm() && (outcome === "a" || outcome === "b" || outcome === "both_wrong");
  useLayoutEffect(() => { // before anything's drawn, or the scores flash up first
    if (!start || seen.current === key) return;
    seen.current = key;
    setShowing(key);
  }, [start, key]);
  useEffect(() => {
    if (!showing) return;
    const t = setTimeout(() => setShowing(null), alone.current ? 2300 : LONG_ENOUGH);
    return () => clearTimeout(t);
  }, [showing]);
  return showing === key && beat >= 2;
}

/** What the studio should be doing, worked out from where the round has got to. */
function direct(room: Room, line: Line | null, cut: boolean): { beat: Beat; talker: Side | null; winner: Side | null; gunge: string } {
  const quiet = { talker: null, winner: null, gunge: "" };
  if (room.phase === "vote") return { ...quiet, beat: "vote" };
  if (room.phase === "final") return { ...quiet, beat: "party" };
  if (room.phase === "will" && room.will) {
    const { turn, proofNext } = room.will;
    if (turn === "a" || turn === "b") return { ...quiet, beat: "talk", talker: turn };
    const { winner } = willResult(room.will);
    if (turn === "vote" || proofNext || !winner) return { ...quiet, beat: "vote" };
    return { talker: null, beat: "rest", winner, gunge: winner === "a" ? "b" : "a" };
  }
  if (room.phase === "proof") {
    const beat = room.reveal?.beat ?? 0, outcome = room.reveal?.verdict?.outcome;
    if (beat < 2) return { ...quiet, beat: beat === 0 ? "lock" : "page" };
    const winner = outcome === "a" || outcome === "b" ? outcome : null;
    return { talker: null, beat: cut ? "verdict" : "rest", winner, gunge: winner ? (winner === "a" ? "b" : "a") : outcome === "both_wrong" ? "ab" : "" };
  }
  return { ...quiet, beat: "talk", talker: line && !line.done ? line.side : null };
}

/** The studio, behind everything on the big screen from the first word to the last score. */
export function Show({ room, line, cut, moment, away, shown, aside, players, onRemove, onNo3D }: { room: Room; line: Line | null; cut: boolean; moment: Moment | null; /** The cloud is down in the bar, so nobody sees two of it. */ away: boolean; shown: boolean; /** Said without a voice, while the sound is being listened to. */ aside: string; /** Who's sitting in the front row. */ players: Player[]; onRemove?: (id: Player["id"]) => void; onNo3D: () => void }) {
  const slots = useRef<Slots>({ names: new Map() });
  const { beat, talker, winner, gunge } = direct(room, line, cut);
  const who = players.map((p) => `${p.id}|${p.face}|${p.name}`).join("\n");
  const guests = useMemo(() => (who ? who.split("\n").map((g) => { const [id = "", face = "", ...name] = g.split("|"); return { id, face, name: name.join("|") }; }) : []), [who]);
  const said = useLine(away ? null : moment, `${room.roundId}${moment}`), talking = useTalking();
  const words = away ? "" : aside || said;
  const [asking, setAsking] = useState("");

  useEffect(() => { if (beat === "lock") sfx.lock(); else if (beat === "page") sfx.proof(); else if (beat === "verdict" || (beat === "rest" && room.phase === "will")) sfx.right(); }, [beat, room.phase]);

  const picks = room.phase === "proof" && beat === "lock";
  const claims = room.phase === "vote" || picks || (room.phase === "will" && room.will?.turn === "vote");
  const claim = (s: Side) => (s === "a" ? room.a : room.b);
  // On the podium: whoever's arguing that side, or the answer itself if it's short.
  const plate = (s: Side) => (line ? line.names[s] : (room.phase === "will" && speaker(room, s)) || (s === "a" ? room.aName : room.bName) || (claim(s).length <= 18 ? claim(s) : ""));
  const names = { a: plate("a"), b: plate("b") };
  const bubble = (s: Side) => {
    if (line) return line.side === s && <p key={line.text}><b>{names[s]}</b>{line.text}</p>;
    if (!claims) return null;
    const backers = picks ? (room.reveal?.results ?? []).filter((r) => r.side === s).flatMap((r) => room.players.find((p) => p.id === r.playerId) ?? []) : [];
    const ai = picks && room.reveal?.ai?.side === s;
    return (
      <div className={`says ${loud(room.a, room.b)}`}>
        {(s === "a" ? room.aName : room.bName) && <b>{says(s === "a" ? room.aName : room.bName)}</b>}
        <span className="claim">{claim(s)}</span>
        {picks && ((room.reveal?.results.length ?? 0) > 0 || ai) && <small>{backers.length || ai ? [...backers.slice(0, 6).map((p) => `${p.face} ${p.name}`), ...(backers.length > 6 ? [`+${backers.length - 6} more`] : []), ...(ai ? ["🤖 Claude Haiku"] : [])].join(", ") : "Nobody backed this."}</small>}
      </div>
    );
  };
  return (
    <Studio away={!shown} mode="talk" beat={beat} talker={talker} winner={winner} gunge={gunge} hostTalking={talking} hostAway={away} hostLook={aside || picks || beat === "page" ? "looking" : moment ? MOODS[moment] : line && !line.done ? "looking" : "smug"} guests={guests} done={line?.done} names={names} slots={slots} onNo3D={onNo3D}>
      <div aria-live={line ? "polite" : "off"}>
        {SIDES.map((s) => <div key={s} className={`argues ${s}`} ref={(el) => { slots.current[s === "a" ? "sayA" : "sayB"] = el; }}>{bubble(s)}</div>)}
      </div>
      {words && beat !== "lock" && beat !== "page" && <div className="hostsays" ref={(el) => { slots.current.bubble = el; }}><p key={words}>{words}</p></div>}
      <ul className="guests" aria-label="In the audience">
        {guests.map((g) => (
          <li key={g.id} ref={(el) => { if (el) slots.current.names!.set(g.id, el); else slots.current.names!.delete(g.id); }}>
            {!onRemove ? g.name : asking === g.id ? <button onClick={() => { setAsking(""); onRemove(g.id as Player["id"]); }}>Remove?</button> : <button aria-label={`${g.name}. Tap to remove from the room`} onClick={() => setAsking(g.id)}>{g.name}</button>}
          </li>
        ))}
      </ul>
    </Studio>
  );
}
