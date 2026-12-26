import { ready } from "./ready";
import usePresence from "@convex-dev/presence/react";
import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { type GameView } from "../shared/game";
import { NO_SIGNAL, Path, Signal, Top, useArrive, useJob, useOffline, useScene, useShareableAddress, useWarm } from "./bits";
import { useClock } from "./clock";
import { playerKey } from "./keys";
import { pic } from "./pic";
import { Menu } from "./Menu";
import { useAsking } from "./partner";
import { useTheirVoice } from "./speak";
import { useMumbling } from "./mumble";
import { TalkBox } from "./Talk";
import { CLOSED, PEOPLE_IDS, shareUrl, themOf, WHO, type Go } from "./types";

/** Who's your friend going to be? */
export function PickFriend({ go }: { go: Go }) {
  const invite = useMutation(api.games.invite), { busy, run, error } = useJob(), title = useArrive<HTMLHeadingElement>();
  useScene({ ...CLOSED, look: "none" });
  return (
    <section className="plain pick">
      <Top go={go} />
      <h1 ref={title} tabIndex={-1}>Who’ll your friend be?</h1>
      <p>They hide the name. You get it out of them.</p>
      <Signal />{error}
      <div className="faces">{PEOPLE_IDS.map((id) => (
        <button key={id} data-who={id} className="btn face" disabled={busy} onClick={() => void run(async () => { const { code } = await invite({ key: playerKey(), person: id }); go(`/d/${code}`); })}>
          <i aria-hidden="true" style={{ backgroundImage: `url(${pic(`/studio/${id}-open-laptop.webp`)})` }} /><span><b>{WHO[id].title}</b>{WHO[id].about}</span>
        </button>
      ))}</div>
    </section>
  );
}

/** Before the friend's here: you send the link, they say yes. */
export function SendLink({ game, go }: { game: GameView; go: Go }) {
  const join = useMutation(api.games.join), { busy, run, error } = useJob(), [copied, setCopied] = useState(false), warm = useWarm(), title = useArrive<HTMLHeadingElement>();
  const { code, person, role } = game, url = shareUrl(code), who = themOf(game).the, mine = role === "you";
  useShareableAddress(code);
  // You see your own shut door, with them behind the glass. They see who they're going to be.
  useScene({ ...CLOSED, look: "game", person, open: !mine });
  const text = "I’ve forgotten your name. Don’t let me get it out of you.", shares = "share" in navigator;
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* the link's on the page to copy by hand */ } };
  if (!mine) return (
    <section className="play">
      <Top go={go} />
      <div className="pitch small"><h1 ref={title} tabIndex={-1}>Your friend’s forgotten your name.</h1><p>You’re {who.replace(/^your/, "their")}. You’ll get a secret name. Don’t give it away.</p></div>
      <div className="gap" />
      <div className="knock"><Signal />{error}<button className="btn main huge" disabled={busy} onClick={() => void run(async () => { if (!(await ready())) return; await warm(); await join({ code, key: playerKey() }); })}>{busy ? "Coming…" : "Knock on their door"}</button></div>
    </section>
  );
  return (
    <section className="play">
      <Top go={go} />
      <div className="pitch small"><h1 ref={title} tabIndex={-1}>Send this to a friend.</h1><p>They’ll be {who}. The clock starts when they knock.</p></div>
      <div className="gap" />
      <div className="controls">
        <Signal />
        <p className="waiting" role="status">Waiting for their knock<i aria-hidden="true"><b /><b /><b /></i></p>
        <div className="row">
          {shares && <button className="btn bold huge" onClick={() => void navigator.share({ url, text }).catch(() => {})}>Send the link</button>}
          <button className={`btn ${shares ? "" : "main huge"}`} onClick={() => void copy()}>{copied ? "Copied ✓" : shares ? "Copy it" : "Copy the link"}</button>
        </div>
        <p className="sr" role="status">{copied ? "Copied" : ""}</p>
        <p className="url">{url}</p>
      </div>
    </section>
  );
}

/** Short, so all three fit under a thumb. */
const DODGES = ["You know me!", "Same as ever.", "Is that a new doormat?", "My lips are sealed.", "Depends who’s asking.", "Ooh, is that the kettle?", "You first.", "Same as on my post.", "You’ve gone a funny colour.", "You’re having me on.", "Nice try.", "It’s spelt how it sounds."];

/** Says you're here, and whether the other phone still is. */
export function StillThere({ code, me }: { code: string; me: "you" | "them" }) {
  // Two seconds apart, so two missed and they're gone. A closed tab on a phone doesn't get to say goodbye.
  const here = usePresence(api.presence, code, `${me}|${playerKey()}`, 2000)?.some((p) => p.userId !== me && p.online);
  return <p className={`there ${here ? "on" : here === false ? "gone" : ""}`} role="status">{here === undefined ? "" : here ? "Your friend’s here" : "Your friend’s left"}</p>;
}

/** The friend's side: they are the person at the door, with a secret name and somebody fishing for it. */
export function Hider({ game, go }: { game: GameView; go: Go }) {
  const reply = useMutation(api.games.reply), { busy, run, error } = useJob(), { left, partner, stopped } = useClock(game), talking = useMumbling(), offline = useOffline(), ask = useArrive<HTMLDivElement>();
  const { code, name, person } = game, here = game.phase === "introduce", key = playerKey();
  const asked = game.lines.findLast((l) => l.who === "you"), yours = game.lines.filter((l) => l.who === "them"), last = yours.at(-1);
  const from = (yours.length * 3) % DODGES.length; // three new ones after every reply
  const send = (words: string) => run(() => reply({ code, key, words }));
  const words = here ? (stopped && game.aside ? game.aside.text.replaceAll("...", "…").replaceAll("'", "’") : "“Er… this is…”") : asked ? asked.text : "Say hello. You’ve known them for six years.";
  useTheirVoice(game);
  useAsking(game);
  useScene({ look: "game", person, open: true, mood: last?.mood ?? "warm", talking, listening: false, suspicion: 0, partner, ending: null, reading: false });
  return (
    <section className="play hider">
      <Top go={go} menu={<Menu game={game} go={go} />} />
      <div className="tells">
        <div className="when"><Path left={left} partner={partner} here={here} whose="their" /><StillThere code={code} me="them" /></div>
        <div className="secret"><span>Your secret name</span><strong className={name && name.length > 7 ? "long" : ""}>{name}</strong><span>Don’t let them get it.</span></div>
      </div>
      <div ref={ask} tabIndex={-1} className={`ask ${words.length > 110 ? "long" : ""}`} aria-live="polite"><span>{here && stopped ? "Their partner said" : asked || here ? "They said" : "They’re at the door"}</span><p>{words}</p></div>
      <div className="gap" />
      <div className="controls">
        <Signal />{error}
        {here ? <p className="waiting">They’re about to introduce you. Look hopeful.</p> : <>
          {last && <p className="sr">You said: {last.text}</p>}
          <div className="dodges" role="group" aria-label="Ready-made dodges">{[0, 1, 2].map((i) => DODGES[(from + i) % DODGES.length]!).map((d) => <button key={d} className="btn" disabled={busy} onClick={() => void send(d)}>{d}</button>)}</div>
          <TalkBox label="Hold or tap to talk" placeholder="Your reply" send="Say it" wait={offline ? NO_SIGNAL : busy ? "One second…" : undefined} onSay={send} />
        </>}
      </div>
    </section>
  );
}
