import usePresence from "@convex-dev/presence/react";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { Search } from "./Crowd";
import { besideDemo, keepName, lastName, playerKey } from "./keys";
import { PhoneReveal } from "./Reveal";
import { sayError, type Mine, type Room } from "./types";
import { Vote } from "./Vote";
import { FinalPhone } from "./Final";
import { QUIZ } from "../shared/scoring";
import { Fuse, WillPhone } from "./Will";

export function Phone({ room }: { room: Room }) {
  const mine = useQuery(api.votes.mine, { code: room.code, key: playerKey() });
  return (
    <main className="phone">
      <p className="brand">Says Who? <span className="code">{room.code}</span></p>
      <p className="sr" role="status">{mine && (room.phase === "vote" ? "Pick a side." : room.will?.turn === "vote" ? "Vote again. You have fifteen seconds." : room.phase === "will" ? "Last pitches. Listen." : "")}</p>
      {mine === undefined ? <p aria-busy="true">Getting you in…</p> : mine === null ? <Join code={room.code} quiz={room.quiz !== null} /> : <Playing room={room} mine={mine} />}
    </main>
  );
}

function Join({ code, quiz }: { code: string; quiz: boolean }) {
  const join = useMutation(api.presence.join);
  const [name, setName] = useState(lastName());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const joined = useRef(false);
  useEffect(() => {
    if (!besideDemo || joined.current) return;
    joined.current = true;
    join({ code, key: playerKey(), name: "You" }).catch((x: unknown) => setError(sayError(x)));
  }, [join, code]);
  return (
    <form className="name" onSubmit={(e) => {
      e.preventDefault();
      setBusy(true);
      keepName(name.trim());
      join({ code, key: playerKey(), name }).catch((x: unknown) => { setError(sayError(x)); setBusy(false); });
    }}>
      <p className="lede">{quiz ? "Quick questions, no looking it up. Most points wins." : "Two people argue. You decide who’s right, and score if you are."}</p>
      <h1><label htmlFor="name">What’s your name?</label></h1>
      <input id="name" value={name} maxLength={14} autoComplete="given-name" placeholder="Your name" onChange={(e) => setName(e.target.value)} />
      <button className="btn big main" disabled={busy || !name.trim()}>I’m in</button>
      <p className="small">Your name shows on the big screen. It’s gone in a day.</p>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}

function Playing({ room, mine }: { room: Room; mine: NonNullable<Mine> }) {
  usePresence(api.presence, room.code, `${mine.playerId}|${playerKey()}`);
  const me = room.players.find((p) => p.id === mine.playerId);
  if (room.phase === "final") return <section className="wait"><FinalPhone room={room} mine={mine} /><Heckle code={room.code} /></section>;
  if (room.phase === "proof") return <><PhoneReveal room={room} mine={mine} /><Heckle code={room.code} /></>;
  if (room.phase === "will") return <section className="wait"><p className="asked">{room.question}</p><WillPhone room={room} mine={mine} /><Heckle code={room.code} /></section>;
  if (room.phase === "vote") {
    return (
      <section>
        <h1 className="question">{room.question}</h1>
        {room.quiz && <Fuse key={room.roundId} seconds={QUIZ.seconds} until={room.until} />}
        <Vote room={room} mine={mine} />
        {mine.vote && !room.quiz && <><Search room={room} /><Heckle code={room.code} /></>}
      </section>
    );
  }
  return (
    <section className="wait">
      <p className="big-face" aria-hidden="true">{me?.face}</p>
      <h1>{besideDemo ? "You’re in." : `You’re in, ${me?.name}.`}</h1>
      <p>{room.quiz ? "Waiting for everyone. The questions will come up right here." : room.phase === "check" ? "Getting the wording right. Nearly there." : room.demo ? "Listen to them argue. You’ll pick a side in a moment." : "Two people are about to argue. Listen, then pick who’s right."}</p>
      <p className="tag rules">{room.quiz ? "Most points wins." : "First to 1,000 wins."} A guess is free. Swear you’re right and it’s 300 up or 400 down.{!room.quiz && " Up to speak? 100 for each mind you change."}</p>
      <Heckle code={room.code} />
    </section>
  );
}

function Heckle({ code }: { code: string }) {
  const heckle = useMutation(api.presence.heckle);
  return (
    <div className="heckles" role="group" aria-label="Heckle">
      {([["clap", "👏", "Clap"], ["laugh", "😂", "Laugh"], ["eyeroll", "🙄", "Roll your eyes"]] as const).map(([kind, icon, label]) => (
        <button key={kind} aria-label={label} onClick={() => void heckle({ code, key: playerKey(), kind }).catch(() => {})}>{icon}</button>
      ))}
      <p className="small">Tap to heckle. It shows on the big screen.</p>
    </div>
  );
}
