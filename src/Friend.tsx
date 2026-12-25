import usePresence from "@convex-dev/presence/react";
import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { SECONDS, type GameView } from "../shared/game";
import { Path, TalkBox, Top, useJob, useScene, useWarm } from "./bits";
import { playerKey } from "./keys";
import { useLeft } from "./Play";
import { CLOSED, PEOPLE_IDS, shareUrl, WHO, type Go } from "./types";

/** Who's your friend going to be? */
export function PickFriend({ go }: { go: Go }) {
  const invite = useMutation(api.games.invite), { busy, run, error } = useJob();
  useScene({ ...CLOSED, look: "none" });
  return (
    <section className="plain">
      <Top go={go} />
      <h1>Play a friend</h1>
      <p>They play the person at your door and hide the name. You get it out of them.</p>
      <h2>Who’ll they be?</h2>
      {error}
      <div className="people">{PEOPLE_IDS.map((id) => (
        <button key={id} className="btn person" disabled={busy} onClick={() => void run(async () => { const { code } = await invite({ key: playerKey(), person: id }); go(`/d/${code}`); })}><b>{WHO[id].title}</b><span>{WHO[id].about}</span></button>
      ))}</div>
    </section>
  );
}

/** Before the friend's here: you send the link, they say yes. */
export function SendLink({ game, go }: { game: GameView; go: Go }) {
  const join = useMutation(api.games.join), { busy, run, error } = useJob(), [copied, setCopied] = useState(false), warm = useWarm();
  const { code, person, role } = game, url = shareUrl(code), who = WHO[person].the;
  useScene({ ...CLOSED, look: "none" });
  const text = "I’ve forgotten your name. Don’t let me get it out of you.";
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* the link's on the page to copy by hand */ } };
  if (role !== "you") return (
    <section className="plain">
      <Top go={go} />
      <h1>Your friend’s forgotten your name.</h1>
      <p>You’re playing {who.replace(/^your/, "their")}. You’ll get a secret name. Chat for {SECONDS} seconds, and don’t give it away.</p>
      {error}
      <button className="btn main huge" disabled={busy} onClick={() => void run(async () => { await warm(); await join({ code, key: playerKey() }); })}>{busy ? "Coming…" : "Knock on their door"}</button>
    </section>
  );
  return (
    <section className="plain">
      <Top go={go} />
      <h1>Send this to a friend.</h1>
      <p>They’ll be {who}. The clock starts when they open it and knock.</p>
      <div className="row">
        {"share" in navigator && <button className="btn main huge" onClick={() => void navigator.share({ url, text }).catch(() => {})}>Send the link</button>}
        <button className={`btn huge ${"share" in navigator ? "" : "main"}`} onClick={() => void copy()}>{copied ? "Copied ✓" : "Copy the link"}</button>
      </div>
      <p className="sr" role="status">{copied ? "Copied" : ""}</p>
      <p className="url">{url}</p>
      <p className="waiting" role="status">Waiting for them to knock<i aria-hidden="true"><b /><b /><b /></i></p>
    </section>
  );
}

const DODGES = ["Ha! You know me, same as ever.", "You’ve gone a funny colour. You all right?", "Oh, everybody calls me something different.", "Funny you should ask. Is that a new doormat?", "You’re having me on. Six years, isn’t it?", "My lips are sealed. So’s this parcel.", "I’d tell you, but where’s the fun in that?", "Depends who’s asking.", "Same as it says on my post.", "Ooh, is that the kettle?", "It’s spelt how it sounds.", "You first. What’s mine?"];

/** Says you're here, and whether the other phone still is. */
export function StillThere({ code, me }: { code: string; me: "you" | "them" }) {
  const here = usePresence(api.presence, code, `${me}|${playerKey()}`)?.some((p) => p.userId !== me && p.online);
  return <p className={`there ${here ? "on" : ""}`} role="status">{here === undefined ? "" : here ? "Your friend’s here" : "Your friend’s wandered off"}</p>;
}

/** The friend's side: a secret name, and somebody fishing for it. */
export function Hider({ game, go }: { game: GameView; go: Go }) {
  const reply = useMutation(api.games.reply), { busy, run, error } = useJob(), left = useLeft(game);
  const { code, name } = game, here = game.phase === "introduce", key = playerKey();
  const asked = game.lines.findLast((l) => l.who === "you"), last = game.lines.at(-1), yours = game.lines.filter((l) => l.who === "them");
  const from = (yours.length * 3) % DODGES.length; // three new ones after every reply
  const send = (words: string) => run(() => reply({ code, key, words }));
  useScene({ ...CLOSED, look: "none" });
  return (
    <section className="plain hider">
      <Top go={go} />
      <div className="tells"><Path left={left} partner={here ? 1 : 1 - left / SECONDS} here={here} whose="their" /></div>
      <div className="secret"><span>Your secret name</span><strong>{name}</strong><p>Don’t let them get it out of you.</p></div>
      <div className="ask" aria-live="polite"><span>{asked ? "They said" : "They’re at the door"}</span><p className={asked && asked.text.length > 110 ? "long" : ""}>{here ? "“Er… this is…”" : asked ? asked.text : "Say hello. You’ve known them for six years."}</p>{last?.who === "them" && <small>You said: {last.text}</small>}</div>
      <StillThere code={code} me="them" />
      {error}
      {here ? <p className="waiting">They’re about to introduce you. Look hopeful.</p> : <>
        <div className="dodges" role="group" aria-label="Ready-made dodges">{[0, 1, 2].map((i) => DODGES[(from + i) % DODGES.length]!).map((d) => <button key={d} className="btn" disabled={busy} onClick={() => void send(d)}>{d}</button>)}</div>
        <TalkBox label="Hold to talk" placeholder="Your reply" send="Say it" wait={busy ? "One second…" : undefined} onSay={send} />
      </>}
    </section>
  );
}
