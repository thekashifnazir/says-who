import usePresence from "@convex-dev/presence/react";
import { useAction, useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { api } from "../convex/_generated/api";
import { EXAMPLES, MAX_CHAT, ready as readyMade, type Row } from "../shared/chat";
import { RIVAL, TOPICS } from "../shared/jury";
import { LADDERS, losers, owed, step as stepOf, TAUNTS, TOP, turnAt, type Side, type Taunt } from "../shared/nerve";
import { drawCard } from "./card";
import { Search } from "./Crowd";
import { Cloud, Sound, type Mood } from "./Internet";
import { keepName, lastName, playerKey } from "./keys";
import { listen, type Listening } from "./listen";
import { outcomeOf, site } from "./Reveal";
import { sfx } from "./studio/sfx";
import { Show } from "./studio/Show";
import { quoted, sayError, unmarked, type Room } from "./types";
import { hush, useClip } from "./voice";

const TRY = EXAMPLES.map((e) => e.says);

const Frame = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <main className={`dare ${className}`}><header><p className="brand"><a className="plainlink" href="/" aria-label="Says Who? Home">Says Who?</a></p><Sound /></header>{children}</main>
);

function useJob() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (job: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true); setError("");
    try { await job(); } catch (e) { setError(sayError(e)); }
    setBusy(false);
  };
  return { busy, run, setError, error: error && <p className="error" role="alert">{error}</p> };
}

/** Written to follow a name, so "you" needs its own grammar. */
const youDo = (does: string) => does.replace(/^(\w+)/, (w) => ({ is: "are", says: "say", sings: "sing", makes: "make", buys: "buy", cooks: "cook" })[w] ?? w).replace(/\btheir\b/, "your");
const wouldDo = (does: string, you: boolean) => { const base = youDo(does).replace(/^are\b/, "be"); return you ? base : base.replace(/\byour\b/, "their"); };
const doing = (name: string, does: string) => (name === "You" ? `You ${youDo(does)}` : `${name} ${does}`);

function Ladders({ pick, onPick }: { pick: number; onPick: (n: number) => void }) {
  const { steps } = LADDERS[pick]!;
  return (
    <fieldset className="forfeits"><legend>What are you playing for?</legend>
      <div>{LADDERS.map((l, n) => <button key={l.name} type="button" className="btn" aria-pressed={pick === n} onClick={() => onPick(n)}><span aria-hidden="true">{l.icon}</span> {l.name}</button>)}</div>
      <p>Starts at <b>{steps[0]}</b>. Could end up at <b>{steps[TOP]}</b>.</p>
    </fieldset>
  );
}

/** Say it, type it, or paste the chat. Then agree the wording and what you're playing for. */
export function NewDare({ go }: { go: (path: string) => void }) {
  const read = useAction(api.dare.read), hear = useAction(api.voice.hear), send = useMutation(api.dare.send);
  const { busy, run, error, setError } = useJob();
  const [how, setHow] = useState<"type" | "say" | "chat">("type");
  const [mine, setMine] = useState(""), [theirs, setTheirs] = useState(""), [chat, setChat] = useState("");
  const [row, setRow] = useState<Row | null>(null);
  const [name, setName] = useState(lastName()), [toName, setToName] = useState("");
  const [ladder, setLadder] = useState(0);
  const title = useRef<HTMLHeadingElement>(null);
  const mic = useRef<Listening | null>(null), leaving = useRef<AbortController | null>(null), heard = useRef("");
  const [ears, setEars] = useState<"off" | "opening" | "on">("off"), [text, setText] = useState("");
  useEffect(() => () => { leaving.current?.abort(); void mic.current?.stop(); }, []);
  useEffect(() => { if (row) { title.current?.focus(); scrollTo(0, 0); } }, [row !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  const understand = (from: { mine: string; theirs: string } | { chat: string }) => run(async () => {
    const found = ("mine" in from && readyMade(from.mine, from.theirs)) || (await read({ key: playerKey(), from }));
    if (!found) return setError("chat" in from ? "Couldn’t find two sides of something you could look up in that. Try “I say this, but Jo says that”." : "That’s not one the web would know. It needs two sides of something you could look up, or run a poll on.");
    setRow(found);
    if (found.aName) setName(found.aName);
    if (found.bName) setToName(found.bName);
  });
  const done = async () => {
    const line = mic.current;
    if (!line) return;
    mic.current = null;
    setEars("off");
    const words = (await line.stop()) || heard.current;
    if (words.trim().length < 8) return setError("Didn’t catch that. Try again, or type it.");
    void understand({ chat: words.slice(-MAX_CHAT) });
  };
  const finish = useRef(done); finish.current = done;
  async function talk() {
    setHow("say"); setError(""); setText(""); heard.current = ""; setEars("opening"); hush();
    const gone = (leaving.current = new AbortController());
    try {
      const line = await listen((backup) => hear({ key: playerKey(), backup }), (t) => { heard.current = t; setText(t); }, () => void finish.current(), gone.signal);
      if (gone.signal.aborted) return void line.stop();
      mic.current = line; setEars("on");
      setTimeout(() => { if (mic.current === line) void finish.current(); }, 30_000);
    } catch (e) {
      if (gone.signal.aborted) return;
      setEars("off"); setHow("type");
      setError(e instanceof DOMException ? "We can’t use the microphone here. Type it instead." : sayError(e));
    }
  }
  const swap = () => { if (row) { setRow({ ...row, a: row.b, b: row.a, aName: row.bName, bName: row.aName }); setName(row.bName || name); setToName(row.aName); } };
  const start = (roxy: boolean) => row && void run(async () => {
    if (name.trim()) keepName(name.trim());
    go(`/d/${await send({ key: playerKey(), name: name.trim() || (roxy ? "You" : ""), toName: roxy ? "" : toName, question: row.question, mine: row.a, theirs: row.b, ladder, ...(roxy ? { roxy } : {}) })}`);
  });

  if (row) return (
    <Frame>
      <form onSubmit={(e) => { e.preventDefault(); start(false); }}>
        <h1 ref={title} tabIndex={-1}>{row.question}</h1>
        <div className="pair"><Said side="a" who="You say" what={row.a} /><Said side="b" who={toName ? `${toName} says` : "They say"} what={row.b} /></div>
        <p className="fixes">{how !== "type" && <button type="button" className="plainlink" onClick={swap}>I’m the other one</button>}<button type="button" className="plainlink" onClick={() => { setRow(null); setHow("type"); }}>That’s not it</button></p>
        <div className="names">
          <label className="field">Your name<input value={name} maxLength={14} autoComplete="given-name" onChange={(e) => setName(e.target.value)} /></label>
          <label className="field">Their name<input value={toName} maxLength={14} autoComplete="off" onChange={(e) => setToName(e.target.value)} /></label>
        </div>
        <Ladders pick={ladder} onPick={setLadder} />
        {error}
        <button className="btn big main" disabled={busy || !name.trim()}>{busy ? "One second…" : toName.trim() ? `Take on ${toName.trim()}` : "Send the challenge"}</button>
        <button type="button" className="btn big" disabled={busy} onClick={() => start(true)}>Nobody about? Play {RIVAL.name}, an AI</button>
      </form>
    </Frame>
  );
  if (how === "say") return (
    <Frame>
      <h1>{busy ? "Working out the question…" : ears === "on" ? "Go on, then." : "Opening the mic…"}</h1>
      <Host mood="looking">{text ? "Mm-hm. Got both sides in? Tap “That’s it”." : "Say both sides. “I say this, but Jo says that.”"}</Host>
      <p className="hearing" aria-live="off">{text.replace(/^Speaker \w+: /gm, "") || "Listening…"}</p>
      {error}
      <button className="btn big main" disabled={ears !== "on" || busy} onClick={() => void done()}>That’s it</button>
      <button className="btn big" onClick={() => { leaving.current?.abort(); void mic.current?.stop(); mic.current = null; setEars("off"); setHow("type"); }}>Type it instead</button>
      <p className="small">AssemblyAI turns it into words. We don’t keep the sound.</p>
    </Frame>
  );
  const ready = how === "chat" ? chat.trim().length > 12 : mine.trim().length > 1 && theirs.trim().length > 1;
  return (
    <Frame>
      <form onSubmit={(e) => { e.preventDefault(); void understand(how === "chat" ? { chat: chat.slice(-MAX_CHAT) } : { mine, theirs }); }}>
        <h1>What are you arguing about?</h1>
        {how === "chat" ? (
          <label className="field">Paste the messages<textarea rows={7} autoFocus value={chat} placeholder={"Dan: Edinburgh’s further west than Bristol\nPriya: No chance. It’s on the EAST coast"} onChange={(e) => setChat(e.target.value)} /></label>
        ) : (
          <>
            <button type="button" className="btn big say" onClick={() => void talk()}><span aria-hidden="true">🎙️</span> Say it out loud</button>
            <label className="field a">You say<textarea rows={2} maxLength={160} value={mine} placeholder={TRY[0]![0]} onChange={(e) => setMine(e.target.value)} /></label>
            <label className="field b">They say<textarea rows={2} maxLength={160} value={theirs} placeholder={TRY[0]![1]} onChange={(e) => setTheirs(e.target.value)} /></label>
            {!mine && !theirs && <div className="tricks"><span>Just trying it?</span>{TRY.map(([you, them]) => <button key={you} type="button" className="btn" onClick={() => { setMine(you); setTheirs(them); }}>{you}</button>)}</div>}
          </>
        )}
        {error}
        <button className="btn big main" disabled={!ready || busy}>{busy ? "Working out the question…" : "Next"}</button>
        <button type="button" className="btn big" onClick={() => { setHow(how === "chat" ? "type" : "chat"); setError(""); }}>{how === "chat" ? "Type it instead" : "Paste the chat instead"}</button>
        {how === "chat" && <p className="small">Only the bit you’re arguing about. Claude reads it to find the two sides, and we don’t keep it.</p>}
      </form>
    </Frame>
  );
}

let nth = Math.floor(Math.random() * TOPICS.length);
/** On your own: pick a side and you're straight in. */
export function PlayRoxy({ go }: { go: (path: string) => void }) {
  const send = useMutation(api.dare.send);
  const { busy, run, error } = useJob();
  const [n, setN] = useState(nth);
  const [ladder] = useState(() => Math.floor(Math.random() * LADDERS.length));
  const t = TOPICS[n]!;
  const pick = (s: Side) => void run(async () => { sfx.lock(); go(`/d/${await send({ key: playerKey(), name: "You", toName: "", question: t.question, mine: t[s], theirs: t[s === "a" ? "b" : "a"], ladder, roxy: true })}`); nth = (n + 1) % TOPICS.length; });
  return (
    <Frame>
      <h1>{t.question}</h1>
      <Host mood="smug">Pick a side. Roxy takes the other one.</Host>
      <div className="pair picks" role="group" aria-label="Pick a side">{(["a", "b"] as const).map((s) => <button key={s} className={`said1 ${s}`} disabled={busy} onClick={() => pick(s)}><span>I say</span><strong>{t[s]}</strong><em>Pick this</em></button>)}</div>
      {error}
      <p className="lede">There’s a line on a real web page that settles it. It goes up blacked out. <b>Raise</b> to see a bit more, or <b>back down</b>.</p>
      <button className="btn big" disabled={busy} onClick={() => setN((nth = (n + 1) % TOPICS.length))}>Another question</button>
      <button className="btn big" onClick={() => go("/d")}>Use my own argument</button>
      <p className="small">{RIVAL.name}’s an AI. She plays from memory and never sees the proof.</p>
    </Frame>
  );
}

const Said = ({ side, who, what, gunged }: { side: "a" | "b"; who: string; what: string; gunged?: boolean }) => (
  <p className={`said1 ${side} ${gunged ? "gunged" : ""}`}><span>{who}</span><strong>{what}</strong>
    {gunged && <svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H200V20C196 34 190 34 187 22C183 12 176 14 174 30C172 52 162 52 160 30C158 16 148 14 145 24C142 36 134 36 131 24C127 12 118 14 116 36C114 60 103 60 101 36C99 18 90 14 86 24C82 34 75 32 72 22C68 12 60 14 58 28C56 46 46 46 44 28C42 14 33 12 29 24C25 38 17 38 14 26C10 16 4 20 0 28Z" /></svg>}
  </p>
);

/** It knows, and it isn't telling. */
const Host = ({ mood, children }: { mood: Mood; children: string }) => <div className="internet host"><Cloud mood={mood} /><p className="bubble">{children}</p></div>;

/** The proof's in here. It shakes while it's still looking, and opens once. */
function Envelope({ state }: { state: "looking" | "sealed" | "opening" }) {
  return (
    <div className={`envelope ${state}`} role="img" aria-label={state === "opening" ? "The envelope opens" : "A sealed envelope"}>
      <svg viewBox="0 0 300 200" aria-hidden="true">
        <path className="back" d="M6 40H294V194H6Z" />
        <rect className="page" x="30" y="50" width="240" height="135" />
        <path className="front" d="M6 40L150 138L294 40V194H6Z" />
        <path className="flap" d="M6 40H294L150 140Z" />
        <g className="seal"><circle cx="150" cy="124" r="33" /><text x="150" y="140">?</text></g>
      </svg>
    </div>
  );
}

const shareUrl = (code: string) => `${location.origin}${location.hostname.endsWith(".convex.site") ? "/api" : ""}/d/${code}`;

export function DareRoom({ code, go }: { code: string; go: (path: string) => void }) {
  const room = useQuery(api.rooms.view, { code });
  const mine = useQuery(api.votes.mine, { code, key: playerKey() });
  const opened = useMutation(api.dare.opened);
  const open = useMutation(api.dare.open);
  const dare = room?.dare ?? null, me = mine?.playerId;
  const role: Props["role"] | null = !dare || mine === undefined ? null : me === dare.from ? "from" : me && me === dare.to ? "to" : "other";
  const noticed = role === "other" && dare !== null && !dare.opened;
  useEffect(() => { if (noticed) void opened({ code, key: playerKey() }).catch(() => {}); }, [noticed, opened, code]);
  const [flat, setFlat] = useState(false); // no 3D on this machine
  const due = Boolean(dare?.to) && room?.phase === "vote" && room.search?.step === "done";
  useEffect(() => { if (due) void open({ code }).catch(() => {}); }, [due, open, code]);

  if (room === undefined || (dare && !role)) return <Frame><p aria-busy="true">Fetching the envelope…</p></Frame>;
  if (!room || !dare || !role) return <Frame><h1>That link’s run out.</h1><p>They last a week. You can always start the argument again.</p><button className="btn big main" onClick={() => go("/d")}>Start a new one</button></Frame>;
  const props = { room, dare, role, code, go };
  return (
    <Frame className={`${room.phase === "proof" ? "open" : ""} onset`}>
      <Telly room={room} flat={flat} onNo3D={() => setFlat(true)} />
      {room.phase === "proof" ? <Opened {...props} me={me} flat={flat} />
        : dare.playing ? <Nerve {...props} me={me} />
        : dare.to ? <Waiting {...props} />
        : role === "from" ? <Sealed {...props} />
        : <Asked {...props} name={room.players.find((p) => p.id === me)?.name ?? ""} vote={mine?.vote?.side ?? null} />}
    </Frame>
  );
}

/** The same studio on both phones: the pair of you at your podiums, the envelope between you, and gunge for whoever's wrong. */
function Telly({ room, flat, onNo3D }: { room: Room; flat: boolean; onNo3D: () => void }) {
  const beat = room.reveal?.beat ?? -1, step = room.search?.step, looking = step !== "done", { side, settled } = outcomeOf(room);
  const envelope = beat < 0 ? (looking ? "looking" : "sealed") : "opening";
  const dare = room.dare!, roxy = room.bName === RIVAL.name;
  // Once it's open she has a word to say about it, picked from the round so it doesn't change on a refresh.
  const last = roxy && beat >= 2 && settled ? `${losers(settled.outcome, dare.folded).includes("b") ? (dare.folded ? "fold" : "lost") : "won"}-${1 + (room.roundId.charCodeAt(room.roundId.length - 1) % 3)}` : "";
  const clip = beat < 0 && dare.playing ? (dare.said ?? "") : last, [kind, n] = clip.split("-"), said = clip ? TAUNTS[kind as Taunt]?.[Number(n) - 1] : "";
  useClip(said ? `/roxy/${clip}.mp3` : null, `${room.roundId}${dare.rung}${clip}`);
  const words = beat >= 2 ? (side ? "Told you I knew." : settled ? "Ha! Both of you." : "Don’t look at me.") : beat >= 0 ? "Here it comes…" : dare.playing ? ["Somebody blink.", "Ooh. It’s on.", "One of you’s bluffing.", "I can’t look.", "Nowhere left to go."][dare.rung]! : dare.to ? "Bear with me…" : step === "failed" ? "I dropped it. Sorry." : looking ? "Let me look…" : "I know who’s right. I’m not telling.";
  // No 3D on this machine? A still from the same studio, with the same names on the podiums.
  if (flat) {
    const gunged = beat >= 2 && settled ? (side ? (side === "a" ? "b" : "a") : "ab") : "";
    return (
      <div className="telly stills">
        <div className={`set ${beat >= 2 && settled ? "won" : ""}`}><img src={`/studio/tv${gunged && `-${gunged}`}.webp`} alt="" /><b className="plate1 a">{room.aName}</b><b className="plate1 b">{room.bName || "?"}</b></div>
        {said ? <p className="taunt" key={dare.rung}>{said}</p> : <p className="aside">{words}</p>}
        {beat < 1 && !dare.playing && <Envelope state={envelope} />}
      </div>
    );
  }
  return (
    <div className="telly">
      <Show room={room} line={null} cut={beat >= 2} moment={null} away={false} shown aside={said ? "" : words} players={EMPTY} onNo3D={onNo3D} />
      {beat < 1 && !dare.playing && <Envelope state={envelope} />}
      {said && <p className="taunt" key={dare.rung}>{said}</p>}
    </div>
  );
}
const EMPTY: Room["players"] = [];

type Props = { room: Room; dare: NonNullable<Room["dare"]>; role: "from" | "to" | "other"; code: string; go: (path: string) => void };
const them = (room: Room) => room.bName || "them";
const Stakes = ({ dare }: { dare: Props["dare"] }) => <p className="stakes">Loser <strong>{stepOf(dare.ladder, dare.rung)}</strong>. And it only goes up.</p>;

/** The line, with whatever's come off it so far. The bars are all much the same, because even the length would be a clue. */
function Blackout({ clue }: { clue: NonNullable<Props["dare"]["clue"]> }) {
  const hidden = clue.words.filter((w) => w === null).length;
  return (
    <figure className="clipping blackout">
      <blockquote aria-label={`${clue.words.map((w) => w ?? "blank").join(" ")}`}>{clue.words.map((w, i) => <span key={i} aria-hidden="true">{w === null ? <i style={{ width: `${2.2 + ((i * 7) % 5) * 0.35}em` }} /> : w === "…" ? w : <mark>{w}</mark>} </span>)}</blockquote>
      <figcaption><span>From <b>{clue.site}</b></span><span>{hidden} still hidden</span></figcaption>
    </figure>
  );
}

/** Raise, or back down. That's all there is. */
/** Says you're here, and tells you who else is. */
function Here({ code, me, them, name }: { code: string; me: string; them: string; name: string }) {
  const here = usePresence(api.presence, code, `${me}|${playerKey()}`)?.some((p) => p.userId === them && p.online);
  return <p className={`here ${here ? "on" : ""}`}>{name}{here ? "’s here" : "’s not looking"}</p>;
}

function Nerve({ room, dare, role, code, me }: Props & { me: string | undefined }) {
  const raise = useMutation(api.dare.raise), back = useMutation(api.dare.backDown), openAnyway = useMutation(api.dare.openAnyway);
  const { busy, run, error } = useJob();
  const { rung, ladder } = dare, turn = turnAt(rung), mine = role === (turn === "a" ? "from" : "to"), playing = role !== "other";
  const nameOf = (s: Side) => (s === "a" ? room.aName : room.bName), other = nameOf(role === "from" ? "b" : "a");
  const [quiet, setQuiet] = useState(false);
  const was = useRef(rung), title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (rung !== was.current) { was.current = rung; sfx.raise(rung); if (mine) { try { navigator.vibrate?.(60); } catch { /* fine */ } title.current?.focus({ preventScroll: true }); } } }, [rung, mine]);
  useEffect(() => { setQuiet(false); if (mine || !dare.moved) return; const t = setTimeout(() => setQuiet(true), Math.max(0, dare.moved + 121_000 - Date.now())); return () => clearTimeout(t); }, [rung, mine, dare.moved]);
  const key = { code, key: playerKey() }, top = rung >= TOP;
  return (
    <>
      <p className="lede ask">{room.question}</p>
      {dare.clue && <Blackout clue={dare.clue} />}
      <div className="rungs" role="img" aria-label={`Raised ${rung} of ${TOP} times`}>{LADDERS[ladder]!.steps.map((_, i) => <i key={i} className={i <= rung ? "on" : ""} />)}</div>
      <p className="stakes now" aria-live="polite">Loser <strong>{stepOf(ladder, rung)}</strong></p>
      <h1 ref={title} tabIndex={-1} className="go">{mine ? (rung === 0 ? "You first. Still sure?" : `${other} raised. Still sure?`) : playing ? `${nameOf(turn)}’s thinking…` : `${nameOf(turn)} to go.`}</h1>
      {playing && me && dare.to && other !== RIVAL.name && <Here code={code} me={me} them={role === "from" ? dare.to : dare.from} name={other} />}
      {error}
      {mine && <div className="nerve">
        <button className="btn big main" disabled={busy} onClick={() => void run(() => raise({ ...key, rung }))}>{top ? "Open it" : "Raise"}<small>{top ? "All or nothing" : `Loser ${stepOf(ladder, rung + 1)}`}</small></button>
        <button className="btn big" disabled={busy} onClick={() => void run(() => back(key))}>Back down<small>You {youDo(stepOf(ladder, owed(rung, true)))}</small></button>
      </div>}
      {!mine && playing && <p>You say <b>{role === "from" ? room.a : room.b}</b>. {quiet ? <button className="btn" disabled={busy} onClick={() => void run(() => openAnyway(key))}>They’ve gone quiet. Open it</button> : ""}</p>}
      {!playing && room.votesIn > 0 && <p>{room.votesIn} of you {room.votesIn === 1 ? "has" : "have"} backed somebody.</p>}
    </>
  );
}

/** You sent it. It's shut, and you can't peek either. */
function Sealed({ room, dare, code }: Props) {
  const askRoxy = useMutation(api.dare.askRoxy);
  const { busy, run, error } = useJob();
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const [fixing, setFixing] = useState(false);
  const step = room.search?.step, looking = step !== "done" && step !== "failed", empty = dare.noWinner;
  const url = shareUrl(code);
  async function share() {
    const text = `I say “${room.a}”. You say “${room.b}”. There’s a line on a real web page that settles it, and it’s blacked out. Let’s see who backs down first.`;
    if (navigator.share) return void navigator.share({ text, url }).catch(() => {}); // they changed their mind
    try { await navigator.clipboard.writeText(`${text} ${url}`); setCopied("yes"); } catch { setCopied("no"); }
  }
  if (fixing || step === "failed" || empty) return <Reword room={room} code={code} all onDone={() => setFixing(false)} why={fixing ? "" : empty ? room.search?.lines ? "Real pages say both, so nobody’d win that one. Try being more exact." : "It couldn’t find a line that settles that one. Try asking it another way." : "The search fell over. That’s on us. Have another go."} />;
  return (
    <>
      <h1>{looking ? "Finding the proof…" : "Found it. Now send it."}</h1>
      <p className="lede" role="status">{dare.opened ? `Somebody’s looking at your link. Waiting for ${them(room)}.` : `When ${room.bName || "the other person"}’s in, the line goes up blacked out. Then see who backs down first.`}</p>
      <div className="pair"><Said side="a" who="You say" what={room.a} /><Said side="b" who={room.bName ? `${room.bName} says` : "They say"} what={room.b} /></div>
      <Stakes dare={dare} />
      {error}
      <button className="btn big main" onClick={() => void share()}>Send it to {them(room)}</button>
      <button className="btn big" disabled={busy} onClick={() => void run(() => askRoxy({ code, key: playerKey() }))}>Nobody about? Play Roxy, an AI</button>
      <p role="status">{copied === "yes" ? "Copied. Paste it into the chat." : copied === "no" ? <>Send this link: <a href={url}>{url}</a></> : room.votesIn > 0 ? `${room.votesIn} ${room.votesIn === 1 ? "person has" : "people have"} picked a side.` : ""}</p>
      <button className="plainlink" onClick={() => setFixing(true)}>Change the wording</button>
    </>
  );
}

/** You've been sent one. */
function Asked({ room, dare, code, name: called, vote }: Props & { name: string; vote: "a" | "b" | null }) {
  const take = useMutation(api.dare.take);
  const join = useMutation(api.presence.join);
  const cast = useMutation(api.votes.cast);
  const { busy, run, error } = useJob();
  const [name, setName] = useState(called || room.bName || lastName());
  const [fixing, setFixing] = useState(false), [watching, setWatching] = useState(Boolean(vote));
  const lock = (e: FormEvent) => { e.preventDefault(); void run(async () => { keepName(name.trim()); await take({ code, key: playerKey(), name }); sfx.lock(); }); };
  const back = (side: "a" | "b") => void run(async () => { if (!called) { keepName(name.trim()); await join({ code, key: playerKey(), name }); } await cast({ code, key: playerKey(), side, stake: 1 }); });
  const field = <label className="field">Your name<input value={name} maxLength={14} autoComplete="given-name" onChange={(e) => setName(e.target.value)} /></label>;
  if (fixing) return <Reword room={room} code={code} onDone={() => setFixing(false)} why="" />;
  if (watching) return (
    <>
      <h1>{vote ? "You’ve backed a side." : "Who’s right?"}</h1>
      <p className="lede">{room.question}</p>
      {!called && !vote && field}
      <div className="pair picks" role="group" aria-label="Back a side">{(["a", "b"] as const).map((s) => <button key={s} className={`said1 ${s}`} aria-pressed={vote === s} disabled={busy || !name.trim()} onClick={() => back(s)}><span>{s === "a" ? room.aName : room.bName || "The other one"} says</span><strong>{room[s]}</strong><em>{vote === s ? "Your pick ✓" : "Back them"}</em></button>)}</div>
      {error}
      <p className="lede" role="status">{vote ? `It starts here when ${room.bName || "the other person"}’s in.` : ""}</p>
      <button className="plainlink" onClick={() => setWatching(false)}>Actually, it’s me they’re arguing with</button>
    </>
  );
  return (
    <>
      <h1>{room.aName} says you’re wrong.</h1>
      <p className="lede">{room.question}</p>
      <div className="pair"><Said side="a" who={`${room.aName} says`} what={room.a} /><Said side="b" who="You say" what={room.b} /></div>
      <p className="lede">There’s a line on a real web page that settles it. It’s blacked out. <b>Raise</b> to see a bit more, or <b>back down</b>.</p>
      <Stakes dare={dare} />
      <form onSubmit={lock}>
        {field}
        {error}
        <button className="btn big main" disabled={busy || !name.trim()}>I’m in. It’s {quoted(room.b)}</button>
      </form>
      <p className="fixes"><button className="plainlink" onClick={() => setFixing(true)}>That’s not what I said</button><button className="plainlink" onClick={() => setWatching(true)}>I’m only here to watch</button></p>
    </>
  );
}

function Reword({ room, code, all = false, why, onDone }: { room: Room; code: string; all?: boolean; why: string; onDone: () => void }) {
  const reword = useMutation(api.dare.reword);
  const { busy, run, error } = useJob();
  const [f, setF] = useState({ question: room.question, a: room.a, b: room.b });
  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); void run(async () => { await reword({ code, key: playerKey(), ...f }); onDone(); }); }}>
        <h1>{why || (all ? "Put it another way." : "What did you say, then?")}</h1>
        {all ? <><label className="field">The question<input value={f.question} maxLength={200} onChange={(e) => setF({ ...f, question: e.target.value })} /></label><label className="field a">You say<input value={f.a} maxLength={80} onChange={(e) => setF({ ...f, a: e.target.value })} /></label></> : <p className="lede">{room.question}</p>}
        <label className="field b">{all ? "They say" : "You say"}<input value={f.b} maxLength={80} autoFocus={!all} onChange={(e) => setF({ ...f, b: e.target.value })} /></label>
        {error}
        <button className="btn big main" disabled={busy || !f.question.trim() || !f.a.trim() || !f.b.trim()}>{busy ? "Looking again…" : "Seal it again"}</button>
        {!why && <button type="button" className="btn big" onClick={onDone}>Leave it as it is</button>}
      </form>
    </>
  );
}

/** Both in, still looking. */
function Waiting({ room, code, role }: Props) {
  const reword = useMutation(api.dare.reword);
  const { busy, run, error } = useJob();
  const failed = room.search?.step === "failed";
  return (
    <>
      <h1>{failed ? "The search fell over." : "Finding the line…"}</h1>
      <p className="lede">{room.question}</p>
      {failed ? role !== "other" && <><p>That’s on us, not on either of you.</p>{error}<button className="btn big main" disabled={busy} onClick={() => void run(() => reword({ code, key: playerKey(), question: room.question, a: room.a, b: room.b }))}>Look again</button></> : <Search room={room} />}
    </>
  );
}

function Opened({ room, dare, role, me, code, go, flat }: Props & { me: string | undefined; flat: boolean }) {
  const payUp = useMutation(api.dare.paid);
  const [told, setTold] = useState("");
  const [card, setCard] = useState<File | null>(null);
  const beat = room.reveal?.beat ?? 0;
  const { v, side, settled, heading } = outcomeOf(room);
  const first = settled?.proofs[0], both = settled?.outcome === "both_wrong";
  const wrong = (["a", "b"] as const).filter((s) => settled && (both || (side !== null && s !== side)));
  const nameOf = (s: "a" | "b") => (s === "a" ? room.aName : room.bName), idOf = (s: "a" | "b") => (s === "a" ? dare.from : dare.to);
  const isMe = (s: "a" | "b") => idOf(s) === me;
  const { folded } = dare, pays = settled ? losers(settled.outcome, folded) : [], does = dare.forfeit ?? stepOf(dare.ladder, owed(dare.rung, Boolean(folded)));
  const forfeit = pays.length > 1 ? `Neither of you was right, so you both owe one: “${does}”.` : pays[0] ? `${doing(nameOf(pays[0]), does)}.` : "";
  const F = folded ? (isMe(folded) ? "You" : nameOf(folded)) : "", were = F === "You" ? "were" : "was";
  const twist = !folded || !settled ? "" : dare.rung === 0 && side !== folded ? `${F} didn’t even put up a fight. Probably wise.` : side === folded ? `${F} backed down, and ${were} right all along.` : `Good job ${F === "You" ? "you" : F} backed down, or ${F === "You" ? "you’d" : `${F} would`} ${wouldDo(stepOf(dare.ladder, dare.rung), F === "You")}.`;
  const tale = !folded || side !== folded ? "" : `${nameOf(folded)} backed down, and was right all along.`; // for the picture, which anybody might read
  const bluff = dare.gut === undefined || room.bName !== RIVAL.name ? "" : dare.gut < 50 ? (dare.rung > 1 ? `Roxy was bluffing. From memory, she was ${100 - dare.gut}% sure ${room.aName === "You" ? "you" : room.aName} had it right.` : `From memory, Roxy only gave herself ${dare.gut}%.`) : `Roxy was ${dare.gut}% sure of herself, from memory.`;
  const lost = role !== "other" && pays.some(isMe), won = role !== "other" && pays.length === 1 && !lost;
  const backed = side ? (room.reveal?.results ?? []).filter((r) => r.side === side).length : 0, crowd = room.reveal?.results.length ?? 0;
  const sung = useRef(false);
  useEffect(() => { if (beat < 2 || sung.current || !settled) return; sung.current = true; if (lost) { sfx.wrong(); sfx.splat(); } else if (flat) sfx.right(); }, [beat, lost, settled, flat]);
  // Drawn before it's wanted: phones only let you share straight after a tap.
  useEffect(() => {
    if (beat < 3 || !first || card) return;
    void drawCard({ question: room.question, ruling: heading, side, quote: unmarked(first.quote), site: site(first.url), forfeit: `${tale} ${forfeit}`.trim() }).then(setCard).catch(() => {});
  }, [beat, first, card]); // eslint-disable-line react-hooks/exhaustive-deps
  async function post() {
    const text = `${heading} ${first ? `“${unmarked(first.quote)}” ${site(first.url)}.` : ""} ${tale} ${forfeit}`.replace(/\s+/g, " ").trim(), url = shareUrl(code);
    if (card && navigator.canShare?.({ files: [card] })) return void navigator.share({ files: [card], text: `${text} ${url}` }).catch(() => {});
    if (navigator.share) return void navigator.share({ text, url }).catch(() => {});
    if (card) { const a = document.createElement("a"); a.href = URL.createObjectURL(card); a.download = card.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    try { await navigator.clipboard.writeText(`${text} ${url}`); setTold(card ? "Picture saved and the words copied. Paste them in the chat." : "Copied. Paste it in the chat."); } catch { setTold(card ? "Picture saved. Drop it in the chat." : `Here’s the link: ${url}`); }
  }
  if (beat === 0) return <><p className="lede">{room.question}</p><h1>Here it comes.</h1></>;
  return (
    <>
      <p className="lede">{room.question}</p>
      <div className={first ? "result" : ""}>
      {first && (
        <figure className="clipping">
          <blockquote cite={first.url}><mark>{unmarked(first.quote)}</mark>{first.also && <><br /><mark>{first.also}</mark></>}</blockquote>
          {room.reveal?.picture && <img className="page" src={room.reveal.picture} alt={`The line, lit up on the page at ${site(first.url)}`} />}
          <figcaption><a href={first.url} target="_blank" rel="noreferrer">See it on {site(first.url)}</a></figcaption>
        </figure>
      )}
      <div className="said-so">
        <div aria-live="polite">{(beat >= 2 || !settled) && <>
          <h1 className={`ruling ${side ?? ""}`}>{heading}</h1>
          {v?.outcome === "cant_settle" && <><p>{v.proofs.length > 1 ? "Real pages say both, so nobody owes anybody anything." : `${v.reason} So nobody owes anybody anything.`}</p>{v.proofs.slice(0, 2).map((p) => <figure key={p.url} className="clipping more"><blockquote cite={p.url}><mark>{p.quote}</mark></blockquote><figcaption><a href={p.url} target="_blank" rel="noreferrer">{site(p.url)}</a></figcaption></figure>)}</>}
          {twist && <p className="twist">{twist}</p>}
          {settled?.poll && <p>It’s a matter of taste, so it goes to whichever more people picked when somebody asked them.</p>}
          {settled && <div className="pair"><Said side="a" who={room.aName} what={room.a} gunged={wrong.includes("a")} /><Said side="b" who={room.bName} what={room.b} gunged={wrong.includes("b")} /></div>}
          {settled && <p className="checks"><span>✓ Word for word on the page</span><span>✓ A second look agreed</span>{room.reveal?.checkedAt && <span>✓ Looked up on {new Date(room.reveal.checkedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</span>}</p>}
        </>}
        {beat >= 3 && settled && <>
          {crowd > 1 && side && <p>{backed} of {crowd} backed {nameOf(side)}.</p>}
          {forfeit && <p className="stakes"><strong>{forfeit}</strong>{pays.map((s) => { const id = idOf(s); return id && dare.paid.includes(id) ? <span key={s} className="done"> {nameOf(s)} says it’s done ✓</span> : null; })}</p>}
          {bluff && <p>{bluff}</p>}
        </>}</div>
      {beat >= 3 && <div className="after">
        {settled && <button className="btn big main" onClick={() => void post()}>{won ? "Rub it in" : lost ? "Own up in the chat" : "Post the proof"}</button>}
        {lost && !dare.paid.some((id) => id === me) && <button className="btn big" onClick={() => void payUp({ code, key: playerKey() }).catch(() => {})}>I’ve done it</button>}
        <button className="btn big" onClick={() => go(room.bName === RIVAL.name && room.aName === "You" ? "/play" : "/d")}>{room.bName === RIVAL.name ? "Another round" : "Start another one"}</button>
        <p role="status">{told}</p>
      </div>}
      </div>
      </div>
    </>
  );
}
