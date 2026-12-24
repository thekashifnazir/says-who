import { useEffect, useState } from "react";
import type { Mine, Room } from "./types";

function site(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "the page"; }
}

/** 0: who picked what. 1: the line. 2: who's right. 3: the scores. */
export function useBeat(key: string): number {
  const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [beat, setBeat] = useState(still ? 3 : 0);
  useEffect(() => {
    if (still) return;
    setBeat(0);
    const timers = [2200, 5200, 7200].map((ms, i) => setTimeout(() => setBeat(i + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, [key, still]);
  return beat;
}

export function outcomeOf(room: Room) {
  const v = room.reveal?.verdict ?? null;
  const side = v?.outcome === "a" || v?.outcome === "b" ? v.outcome : null;
  const heading = !v ? "Our search fell over."
    : side ? `${side === "a" ? room.aName : room.bName}, you’re right.`
    : v.outcome === "both_wrong" ? "You’re both wrong."
    : "Can’t settle this one.";
  return { v, side, heading };
}

/** The big screen's version. The line itself is the star. */
export function Reveal({ room }: { room: Room }) {
  const beat = useBeat(room.roundId);
  const { v, side, heading } = outcomeOf(room);
  const results = room.reveal?.results ?? [];
  const player = new Map(room.players.map((p) => [p.id, p]));
  const settled = v && v.outcome !== "cant_settle";
  const board = [...room.players].sort((x, y) => y.score - x.score).slice(0, 8);
  return (
    <section className="reveal">
      <p className="question-small">{room.question}</p>
      {beat === 0 && (
        <div className="picks">
          {(["a", "b"] as const).map((s) => {
            const backers = results.filter((r) => r.side === s);
            return (
              <div key={s} className={`camp ${s}`}>
                <p className="claim">{s === "a" ? room.a : room.b}</p>
                <ul>{backers.map((r) => <li key={r.playerId}>{player.get(r.playerId)?.face} {player.get(r.playerId)?.name}{r.stake === 3 ? " swears on it" : ""}</li>)}</ul>
                {backers.length === 0 && <p>Nobody backed this.</p>}
              </div>
            );
          })}
        </div>
      )}
      {beat >= 1 && settled && v.proofs.map((p, i) => (
        <figure key={p.url + i} className={i === 0 ? "clipping" : "clipping more"}>
          <blockquote cite={p.url}><mark>{p.quote}</mark></blockquote>
          <figcaption><a href={p.url} target="_blank" rel="noreferrer">{site(p.url)}</a><span>{p.title}</span></figcaption>
        </figure>
      ))}
      {beat >= (settled ? 2 : 1) && (
        <div aria-live="polite">
          <h1 className={`ruling ${side ?? ""}`}>{heading}</h1>
          {!v && <p>That one’s on us, not on either of you. No points lost.</p>}
          {v?.outcome === "cant_settle" && <p>{v.reason} So nobody scores, and nobody can say we made it up.</p>}
          {settled && <p className="checks"><span>✓ Word for word on the page</span><span>✓ A second look agreed</span><span>{v.reason}</span></p>}
        </div>
      )}
      {beat >= 3 && board.length > 0 && (
        <ol className="board">
          {board.map((p) => {
            const won = results.find((r) => r.playerId === p.id)?.points ?? 0;
            return <li key={p.id}><span>{p.face} {p.name}</span><strong>{p.score}</strong><span className="won">{won > 0 ? `+${won}` : won < 0 ? `−${-won}` : ""}</span></li>;
          })}
        </ol>
      )}
    </section>
  );
}

/** Phones look up first, then find out how they did. */
export function PhoneReveal({ room, mine }: { room: Room; mine: Mine }) {
  const beat = useBeat(room.roundId);
  const { v, side, heading } = outcomeOf(room);
  if (beat < 2) return <section className="wait"><h1>Look up.</h1><p>It’s on the big screen.</p></section>;
  const result = room.reveal?.results.find((r) => r.playerId === mine?.playerId);
  const me = room.players.find((p) => p.id === mine?.playerId);
  const settled = v && v.outcome !== "cant_settle";
  const verdict = !result ? "You sat that one out."
    : !settled ? "Nobody scores."
    : side === result.side ? `You called it. +${result.points}`
    : result.points < 0 ? `You backed the wrong side. −${-result.points}` : "You backed the wrong side.";
  return (
    <section className="reveal">
      <h1 className={`ruling ${side ?? ""}`}>{heading}</h1>
      <p className="mine">{verdict}</p>
      {me && <p>{me.face} You’re on <strong>{me.score}</strong>.</p>}
      {settled && v.proofs[0] && (
        <figure className="clipping more">
          <blockquote cite={v.proofs[0].url}><mark>{v.proofs[0].quote}</mark></blockquote>
          <figcaption><a href={v.proofs[0].url} target="_blank" rel="noreferrer">Read it on {site(v.proofs[0].url)}</a></figcaption>
        </figure>
      )}
      {v?.outcome === "cant_settle" && <p>{v.reason}</p>}
    </section>
  );
}
