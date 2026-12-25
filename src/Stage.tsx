import usePresence from "@convex-dev/presence/react";
import { useAction, useMutation, useQuery } from "convex/react";
import QRCode from "qrcode";
import * as Sentry from "@sentry/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api } from "../convex/_generated/api";
import { DEMO } from "../shared/demo";
import type { Moment } from "../shared/lines";
import { Bar, Search } from "./Crowd";
import { Cloud, Internet, Sound } from "./Internet";
import { dropLive, isLive, keepLive, playerKey, type Alone } from "./keys";
import { Hogged, HONEST, LiveCheck, LiveRun, type Floor, type Line } from "./Live";
import { wake, bubbles, listen, type Listening } from "./listen";
import { OwnTalk, words } from "./Own";
import { Reveal } from "./Reveal";
import { Jury, RivalRound, RivalTalk } from "./Rival";
import { Show, useCutaway } from "./studio/Show";
import { loud, sayError, says, type Player, type Room } from "./types";
import { Vote } from "./Vote";
import { hush } from "./voice";
import { QUIZ, TARGET } from "../shared/scoring";
import { FinalStage } from "./Final";
import { Fuse, willResult, WillStage } from "./Will";

type Me = { code: string; ownerKey: string };
/** Each step draws its middle, and says which button belongs in the bar at the bottom. */
type Step = { room: Room; me: Me; run: (job: Promise<unknown>) => void; bar: (buttons: ReactNode) => ReactNode };
const SMALL = "(max-width: 48rem)";

export function Stage({ room, ownerKey }: { room: Room; ownerKey: string }) {
  const [error, setError] = useState("");
  const [heard, setHeard] = useState<{ round: string; text: string } | null>(null); // stays in this browser, never saved
  const [floor, setFloor] = useState<{ round: string; share: Floor } | null>(null);
  const hogged = floor?.round === room.roundId ? floor.share : null;
  const remove = useMutation(api.presence.remove);
  const here = usePresence(api.presence, room.code, `host|${ownerKey}`);
  const mine = useQuery(api.votes.mine, { code: room.code, key: playerKey() }); // the host can play on this screen too
  const online = useMemo(() => new Set([...(here ?? []).filter((p) => p.online).map((p) => p.userId), ...(mine ? [mine.playerId] : []), ...room.players.filter((p) => p.scripted).map((p) => p.id)]), [here, mine, room.players]);
  const me = { code: room.code, ownerKey };
  const run = (job: Promise<unknown>) => { setError(""); job.then((said) => { if (typeof said === "string") setError(said); }).catch((e: unknown) => setError(sayError(e))); };
  const onRemove = (playerId: Player["id"]) => run(remove({ ...me, playerId }));
  const [alone, setAloneOn] = useState(() => isLive(room.code)); // one person, really settling something
  const live = alone !== null, own = alone === "own", rival = alone === "rival";
  const setAlone = (how: Alone | null) => { if (how) keepLive(room.code, how); else dropLive(room.code); setAloneOn(how); };
  const [aside, setAside] = useState("");
  const moment = live && (room.phase === "talk" || room.phase === "check" || (rival && room.phase === "vote")) ? null : momentOf(room);
  const [flat, setFlat] = useState(false); // no 3D on this machine
  const [line, setLine] = useState<Line | null>(null); // the argument, as it goes along
  const [small, setSmall] = useState(() => matchMedia(SMALL).matches);
  useEffect(() => { const m = matchMedia(SMALL), see = () => setSmall(m.matches); m.addEventListener("change", see); return () => m.removeEventListener("change", see); }, []);
  const cut = useCutaway(room, !flat);
  // On a phone there's only room for it when it's the whole point of the screen.
  const arguing = ((room.demo || alone === "clip") && room.phase === "talk") || (rival && room.phase === "vote");
  const studio = !flat && (!small || arguing || cut || (own && room.phase === "vote"));
  const seated = arguing || (room.quiz !== null && room.phase === "talk" && !small && room.players.length <= 7);
  const [listening, setListening] = useState(false);
  // It keeps its mouth shut while the microphone is on, or it would end up in the argument.
  // The cloud's on the set when there's room for it there, and in the bar when a board's in the way.
  const away = small || (room.phase === "talk" && !arguing && !listening) || (room.phase === "proof" && !cut) || room.phase === "final" || room.phase === "check" || room.will?.turn === "done";
  const internet = own && small && studio && room.phase === "vote" ? <Search room={room} /> : studio && !away ? (room.phase === "vote" && !room.quiz ? <Search room={room} /> : null) : listening ? <div className="internet"><Cloud mood="looking" /><p className="bubble">I’m listening. Make it good.</p></div> : moment && <Internet moment={moment} id={`${room.roundId}${moment}`} />;
  const bar = (buttons: ReactNode) => (
    <Bar crowd={!(studio && seated) && !(live && room.players.length === 0) && !(room.rival && room.phase === "vote")} internet={internet} room={room.rival ? { ...room, players: room.players.filter((p) => p.id === room.rival!.you || p.id === room.rival!.roxy) } : room} online={online} onRemove={room.demo || room.rival ? undefined : onRemove}>
      {error && <p className="error" role="alert">{error}</p>}
      {buttons}
    </Bar>
  );
  // On your own with a big enough screen? Here's your phone, for real, joined to this room.
  const [wide] = useState(() => matchMedia("(min-width: 64rem) and (min-height: 36rem)").matches);
  const beside = room.demo && wide;
  // Only got the one screen? Then you play on this one.
  const join = useMutation(api.presence.join);
  const joining = useRef(false);
  useEffect(() => {
    if (!room.demo || wide || mine !== null || joining.current) return;
    joining.current = true;
    join({ code: room.code, key: playerKey(), name: "You" }).catch(() => {});
  }, [room.demo, room.code, wide, mine, join]);
  const step = { room, me, run, bar };
  return (
    <main className={`stage ${room.phase} ${beside ? "beside" : ""} ${room.quiz ? "quiz" : ""} ${studio ? "studioed" : ""} ${cut ? "cut" : ""}`}>
      {!flat && <Show room={room} line={arguing ? line : null} cut={cut} moment={small ? null : moment} away={away} shown={studio} aside={listening ? "I’m listening. Make it good." : aside} players={studio && seated ? room.players.slice(0, 7) : NOBODY} onRemove={room.demo ? undefined : onRemove} onNo3D={() => setFlat(true)} />}
      <header>
        <p className="brand"><a className="plainlink" href="/" aria-label="Says Who? Home">Says Who?</a>{room.quiz && room.phase !== "talk" ? <span className="code">Question {room.number} of {room.quiz}</span> : room.number > 1 ? <span className="code">Round {room.number}</span> : null}</p>
        {["vote", "proof", "will"].includes(room.phase) && <h1 className="question">{room.question}</h1>}
        <div className="corner">{!room.quiz && !room.demo && !cut && room.versus.room + room.versus.internet > 0 && <p className="versus"><small>Rounds won</small><span>The room <strong>{room.versus.room}</strong></span><span>The internet <strong>{room.versus.internet}</strong></span></p>}{!beside && !room.rival && (!live || (own && room.phase === "vote" && !small)) && !(room.quiz && room.phase !== "vote") && <Invite code={room.code} />}<Sound /></div>
      </header>
      {room.phase === "talk" && (room.quiz ? <Lobby {...step} /> : own ? <OwnTalk key={room.roundId} {...step} /> : rival ? <RivalTalk key={room.roundId} {...step} /> : live ? <LiveRun key={room.roundId} {...step} flat={flat} onLine={setLine} onAside={setAside} onFloor={(share) => setFloor({ round: room.roundId, share })} /> : room.demo ? <DemoTalk key={room.roundId} {...step} flat={flat} onLine={setLine} /> : <Talk key={room.roundId} {...step} onListening={setListening} onHeard={(text, share) => { setHeard({ round: room.roundId, text }); setFloor({ round: room.roundId, share }); }} />)}
      {room.phase === "check" && live && <LiveCheck key={room.roundId} {...step} floor={hogged} own={own ? words() : null} />}
      {room.phase === "check" && !live && <Check key={room.roundId} {...step} said={heard?.round === room.roundId ? heard.text : undefined} floor={hogged} />}
      {room.phase === "vote" && room.rival && <RivalRound key={room.roundId} {...step} flat={!studio} onLine={setLine} />}
      {room.phase === "vote" && !room.rival && <Voting key={room.roundId} {...step} studio={studio} live={live} own={own} />}
      {room.phase === "proof" && <After {...step} studio={studio} cut={cut} alone={alone} setAlone={setAlone} />}
      {room.phase === "will" && <ByWill {...step} />}
      {room.phase === "final" && <Final {...step} />}
      {beside && <aside className="handset"><p className={room.phase === "vote" && room.votesIn <= room.players.filter((p) => p.scripted && p.voted).length ? "yourgo" : ""}>{room.phase === "vote" && room.votesIn <= room.players.filter((p) => p.scripted && p.voted).length ? "Your turn. Tap a side!" : "This is your phone. You’re playing too."}</p><div><iframe title="Your phone, joined to this room" src={`/r/${room.code}?beside`} /></div><Others room={room} /></aside>}
    </main>
  );
}

const NOBODY: Player[] = [];

/** What the internet has to say about where the round has got to. */
function momentOf(room: Room): Moment | null {
  if (room.phase === "final") return "winner";
  if (room.quiz && room.phase === "talk") return "lobby";
  if (room.quiz && room.phase === "vote") return room.number === room.quiz ? "lastone" : "ask";
  if (room.phase === "talk") return room.number === 1 && !room.demo ? "hello" : null;
  if (room.phase === "vote") return room.opinion ? "opinion" : room.search?.step === "done" ? "found" : room.search?.step === "failed" ? "failed" : "search";
  if (room.phase === "proof") {
    const outcome = room.reveal?.verdict?.outcome;
    if ((room.reveal?.beat ?? 0) < 2 || room.search?.step === "failed") return null;
    if (room.rival && (outcome === "a" || outcome === "b")) return outcome === "a" ? "soloright" : "solowrong";
    if ((outcome === "a" || outcome === "b") && room.reveal!.beat >= 3 && room.reveal!.results.length > 1) {
      const knew = room.reveal!.results.filter((r) => r.side === outcome).length * 2 - room.reveal!.results.length;
      if (knew !== 0) return knew > 0 ? "roomright" : "roomwrong";
    }
    return outcome === "a" || outcome === "b" ? "right" : outcome === "both_wrong" ? "bothwrong" : "cantsettle";
  }
  if (room.phase !== "will" || !room.will) return null;
  if (room.will.turn !== "done") return ({ a: "pitch", b: "otherside", vote: "again" } as const)[room.will.turn];
  return room.will.movers.length === 0 ? "nobody" : willResult(room.will).winner ? "moved" : "tied";
}

/** The rest of the room, on their own phones, plus a way in for a real one. */
function Others({ room }: { room: Room }) {
  const won = new Map(room.reveal && room.reveal.beat >= 3 ? room.reveal.results.map((r) => [r.playerId, r.points]) : []);
  return (
    <div className="others">
      {room.players.filter((p) => p.scripted).map((p) => {
        const points = won.get(p.id);
        const side = room.reveal?.results.find((r) => r.playerId === p.id)?.side;
        return <p key={p.id} className={`mini ${side ?? ""}`}><span>{p.face}</span><b>{p.name}</b><small>{points !== undefined ? (points > 0 ? `+${points}` : points < 0 ? `−${-points}` : "0") : side ? (side === "a" ? room.a : room.b) : p.voted ? "Locked in ✓" : room.phase === "vote" ? "Picking…" : "Listening"}</small></p>;
      })}
      <Invite code={room.code} />
    </div>
  );
}

function Invite({ code }: { code: string }) {
  const url = `${location.origin}/r/${code}`;
  const [image, setImage] = useState("");
  useEffect(() => {
    void QRCode.toDataURL(url, { margin: 1, width: 240, color: { dark: "#14213d", light: "#ffffff" } }).then(setImage);
  }, [url]);
  return (
    <div className="invite">
      <p>Scan to join<br /><strong>{code}</strong></p>
      {image && <img src={image} width={104} height={104} alt={`QR code to join room ${code}`} />}
    </div>
  );
}

/** The quick quiz, before it starts. One button, then it runs itself. */
function Lobby({ room, me, run, bar }: Step) {
  const begin = useMutation(api.quiz.begin);
  const join = useMutation(api.presence.join);
  const mine = useQuery(api.votes.mine, { code: room.code, key: playerKey() });
  const nobody = room.players.length === 0;
  return (
    <>
      <section className="body lobby">
        <div><h1>{room.quiz} questions people get wrong.</h1>
        <ol className="rules3">
          <li><strong>Everyone scans the code.</strong> Your phone is your buzzer.</li>
          <li><strong>{QUIZ.seconds} seconds each.</strong> Pick a side, then bet on it.</li>
          <li><strong>The proof goes up.</strong> Then the next one, all by itself. Most points wins.</li>
        </ol></div>
        <Invite code={room.code} />
      </section>
      {bar(
        <>
          {!mine && <button className="btn ghost" onClick={() => run(join({ code: room.code, key: playerKey(), name: "Host" }))}>Play on this screen too</button>}
          <button className="btn big" disabled={nobody} onClick={() => run(begin(me))}>{nobody ? "Waiting for players" : "Start the quiz"}</button>
        </>,
      )}
    </>
  );
}

function DemoTalk({ me, run, bar, flat, onLine }: Step & { flat: boolean; onLine: (line: Line) => void }) {
  const open = useMutation(api.argue.openVote);
  useEffect(() => { new Image().src = "/pages/demo.webp"; }, []); // ready before it's needed, or it goes up half drawn
  const [shown, setShown] = useState(1);
  const done = shown >= DEMO.lines.length;
  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => setShown((n) => n + 1), 1700);
    return () => clearTimeout(t);
  }, [shown, done]);
  const { question, a, b, aName, bName } = DEMO;
  useEffect(() => onLine({ ...DEMO.lines[shown - 1]!, done, names: { a: aName, b: bName } }), [shown, done, onLine, aName, bName]);
  const vote = () => run(open({ ...me, question, a, b, aName, bName }));
  useEffect(() => { // it plays itself, for anyone who's only watching
    if (!done) return;
    const t = setTimeout(vote, 3000);
    return () => clearTimeout(t);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = <button className="btn big" disabled={!done} onClick={vote}>{done ? "Let the room vote" : "They’re still going…"}</button>;
  if (!flat) {
    return (
      <>
        <section className="body" />
        {bar(next)}
      </>
    );
  }
  return (
    <>
      <section className="body">
        <p className="small">A scripted argument, so you don’t need a microphone</p>
        <ol className="lines">
          {DEMO.lines.slice(0, shown).map((l, i) => ({ l, i })).slice(-3).map(({ l, i }) => (
            <li key={i} className={l.side}><span className="who">{l.side === "a" ? aName : bName}</span>{l.text}</li>
          ))}
        </ol>
      </section>
      {bar(next)}
    </>
  );
}

function Talk({ onHeard, onListening, ...step }: Step & { onHeard: (text: string, floor: Floor) => void; onListening: (on: boolean) => void }) {
  const { me, run, bar } = step;
  const giveUsOne = useMutation(api.argue.giveUsOne);
  const pass = useAction(api.voice.listenPass);
  const wrapUp = useAction(api.voice.wrapUp);
  const [state, setState] = useState<"idle" | "starting" | "on" | "thinking">("idle");
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState("");
  const mic = useRef<Listening | null>(null);
  const leaving = useRef(new AbortController());
  const gone = useRef(false);
  const finishRef = useRef<() => void>(() => {});

  useEffect(() => {
    gone.current = false;
    leaving.current = new AbortController();
    return () => { gone.current = true; leaving.current.abort(); void mic.current?.stop(); };
  }, []);
  useEffect(() => { onListening(state !== "idle"); return () => onListening(false); }, [state, onListening]);
  useEffect(() => {
    if (state !== "on") return;
    const t = setTimeout(() => finishRef.current(), 60_000);
    return () => clearTimeout(t);
  }, [state]);

  async function start() {
    setError("");
    setText("");
    setState("starting");
    hush();
    try {
      const m = await listen((backup) => pass({ ...me, backup }), setText, () => { mic.current = null; finishRef.current(); }, leaving.current.signal);
      if (gone.current) return void m.stop();
      mic.current = m;
      setState("on");
    } catch (e) {
      if (gone.current) return;
      // Fixed words only. Never what anybody said.
      if (!(e instanceof DOMException && e.name === "NotAllowedError")) Sentry.captureMessage("mic-failed", "warning");
      setState("idle");
      setTyping(true);
      setError(e instanceof DOMException ? "We can’t use the microphone here. Type it instead." : sayError(e));
    }
  }
  async function finish() {
    if (state !== "on" || gone.current) return;
    setState("thinking");
    const m = mic.current;
    mic.current = null;
    const heard = (m ? await m.stop() : "") || text;
    onHeard(heard, m?.floor() ?? null);
    try {
      await wrapUp({ ...me, transcript: heard });
    } catch (e) {
      setError(sayError(e));
      setState("idle");
      setTyping(true);
    }
  }
  finishRef.current = () => void finish();

  if (typing) return <Check {...step} said={text} trouble={error} onBack={() => { setError(""); setTyping(false); }} />;
  const said = bubbles(text);
  if (state !== "idle" && said.length > 0) {
    return (
      <>
        <section className="body live">
          <ol className="lines" aria-live="off">
            {said.slice(-3).map((l, i, list) => <li key={said.length - list.length + i} className={l.side}>{l.text.length > 150 ? `…${l.text.slice(-150)}` : l.text}</li>)}
          </ol>
        </section>
        {bar(<button className="btn big" disabled={state !== "on"} onClick={() => void finish()}>{state === "on" ? "We’re done" : "Working out who said what…"}</button>)}
      </>
    );
  }
  return (
    <>
      <section className="body">
        <h1>{state === "on" ? "Go on, then." : "Two of you argue. We’ll settle it."}</h1>
        {state === "on" ? <p className="heard" aria-live="off">Listening…</p> : (
          <ol className="rules3">
            <li><strong>Everyone else joins.</strong> Scan the code. Three or more is best.</li>
            <li><strong>Two of you argue.</strong> Out loud, near this screen’s microphone.</li>
            <li><strong>Change their minds.</strong> The room votes before and after. You get 100 points for each mind you change, even if you’re wrong.</li>
            <li><strong>The proof goes up.</strong> First to {TARGET.toLocaleString("en-GB")} points wins.</li>
          </ol>
        )}
        {state === "idle" && (
          <div className="starters">
            <p>Nothing to argue about? Have one of ours.</p>
            <button className="btn a" onClick={() => run(giveUsOne(me))}>One with a right answer</button>
            <button className="btn b" onClick={() => run(giveUsOne({ ...me, opinion: true }))}>One that’s just opinion</button>
          </div>
        )}
        <p className="small">AssemblyAI turns your voices into words, or ElevenLabs if it’s down. We don’t keep the sound. <a href="/privacy" target="_blank">Privacy</a></p>
      </section>
      {bar(
        <>
          {state === "idle" && <button className="btn ghost" onClick={() => setTyping(true)}>Type it instead</button>}
          {state === "on"
            ? <button className="btn big" onClick={() => void finish()}>We’re done</button>
            : <button className="btn big" disabled={state !== "idle"} onClick={() => void start()}>{state === "starting" ? "Starting…" : state === "thinking" ? "Working out who said what…" : "Turn on the mic and argue"}</button>}
        </>,
      )}
    </>
  );
}

/** The question and the two sides: checked after listening, or typed from scratch. */
function Check({ room, me, run, bar, said, trouble, onBack, floor }: Step & { floor?: Floor; said?: string; trouble?: string; onBack?: () => void }) {
  const open = useMutation(api.argue.openVote);
  const again = useMutation(api.argue.again);
  const [f, setF] = useState({ question: room.question, a: room.a, b: room.b, aName: "", bName: "" });
  const typing = Boolean(onBack);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const box = (k: keyof typeof f, label: string, max: number, placeholder: string, focus = false) => (
    <label className={`field ${k}`}>{label}<input value={f[k]} maxLength={max} placeholder={placeholder} autoFocus={focus} onChange={set(k)} /></label>
  );
  const back = said && <p className="heardback"><strong>We heard</strong> {said}</p>;
  const ready = f.question.trim() && f.a.trim() && f.b.trim();
  return (
    <form className="step" onSubmit={(e) => { e.preventDefault(); if (ready) run(open({ ...me, ...f })); }}>
      <section className="body check">
        <h1>{typing ? "What’s the argument?" : room.question ? "Have we got this right?" : said === "" ? "We didn’t hear anything." : "We heard you, but not an argument."}</h1>
        {trouble && <p className="error" role="alert">{trouble}</p>}
        {!typing && <p>{room.question ? "Fix anything we misheard. This is what we’ll look up." : said === "" ? "Check the microphone and argue again, or type it here." : "Have another go, with each of you taking a side. Or type it here."}</p>}
        {!room.question && back}
        {!typing && room.question && <Hogged floor={floor} a={f.aName || "First voice"} b={f.bName || "Second voice"} />}
        {box("question", "The question", 200, "Is Big Ben the bell or the tower?", true)}
        <div className="two">
          <fieldset className="a"><legend>One side</legend>{box("aName", "Name", 24, "Sam")}{box("a", "Says", 120, "The tower")}</fieldset>
          <fieldset className="b"><legend>The other</legend>{box("bName", "Name", 24, "Jo")}{box("b", "Says", 120, "The bell")}</fieldset>
        </div>
        {room.question && back}
      </section>
      {bar(
        <>
          <button type="button" className="btn ghost" onClick={() => (onBack ? onBack() : run(again(me)))}>{typing ? "Say it instead" : "Argue again"}</button>
          <button type="button" className="btn ghost" disabled={!ready} onClick={() => run(open({ ...me, ...f, opinion: true }))}>It’s just opinion</button>
          <button className="btn big" disabled={!ready}>Look it up</button>
        </>,
      )}
    </form>
  );
}

function Voting({ room, me, run, bar, studio, live, own }: Step & { studio: boolean; live: boolean; own: boolean }) {
  const reveal = useMutation(api.votes.reveal);
  const fight = useMutation(api.will.start);
  const join = useMutation(api.presence.join);
  const mine = useQuery(api.votes.mine, { code: room.code, key: playerKey() });
  const [here, setHere] = useState(false);
  const failed = room.search?.step === "failed";
  const ready = room.search?.step === "done" || failed;
  const pitch = !room.demo && room.votesIn >= 2; // with nobody to win over, go straight to the proof
  const auto = room.demo || live, people = room.players.filter((p) => !p.scripted);
  const sided = room.votesIn > room.players.length - people.length, sure = people.some((p) => p.voted); // you might be on the phone beside this, so it goes by the room
  useEffect(() => { // the demo and the live one carry on by themselves, sooner if you've picked
    if (!auto || !ready) return;
    const t = setTimeout(() => run(reveal(me)), own && people.length === 0 ? 250 : sure ? 1500 : sided ? 5000 : room.demo ? 8000 : 6000);
    return () => clearTimeout(t);
  }, [auto, ready, sided, sure]); // eslint-disable-line react-hooks/exhaustive-deps
  const playHere = !own && (here || live || Boolean(mine) || (room.demo && !matchMedia("(min-width: 64rem) and (min-height: 36rem)").matches));
  return (
    <>
      <section className="body">
        {playHere
          ? <Vote room={room} mine={mine} join={() => join({ code: room.code, key: playerKey(), name: "Host" })} />
          : <div className="sides">{(["a", "b"] as const).map((s) => (
              <div key={s} className={`side ${s}`}>{room.aName && <span className="who">{says(s === "a" ? room.aName : room.bName)}</span>}<span className={`claim ${loud(room.a, room.b)}`}>{s === "a" ? room.a : room.b}</span></div>
            ))}</div>}
        {room.quiz ? <Fuse key={room.roundId} seconds={QUIZ.seconds} until={room.until} /> : !studio && <Search room={room} />}
      </section>
      {bar(room.quiz ? <button className="btn ghost" onClick={() => run(reveal(me))}>Show the answer now</button> :
        <>
          {live && <p className="livenote"><b className="livedot">Live</b> {own ? "Searching the web for this, right now." : HONEST}</p>}
          {!playHere && !room.demo && !own && <button className="btn ghost" onClick={() => setHere(true)}>Pick on this screen</button>}
          {room.opinion ? <button className="btn big" disabled={room.votesIn === 0} onClick={() => run(fight(me))}>{room.votesIn ? "Now change their minds" : "Pick a side first"}</button>
            : <><button className={pitch ? "btn ghost" : "btn big"} disabled={!ready || (room.demo && !sided)} onClick={() => run(reveal(me))}>{room.demo && ready && !sided ? "Pick a side, or watch" : failed ? "See what happened" : ready && room.search?.lines === 0 ? "See the verdict" : ready ? pitch ? "Skip to the proof" : "Show the proof" : "Still looking…"}</button>{pitch && <button className="btn big" onClick={() => run(fight(me))}>Now change their minds</button>}</>}
        </>,
      )}
    </>
  );
}

function After({ room, me, run, bar, studio, cut, alone, setAlone }: Step & { studio: boolean; cut: boolean; alone: Alone | null; setAlone: (how: Alone | null) => void }) {
  const mine = useQuery(api.votes.mine, { code: room.code, key: playerKey() });
  const next = useMutation(api.argue.next);
  const fight = useMutation(api.will.start);
  const hurry = useMutation(api.quiz.next);
  const open_ = useMutation(api.argue.openVote);
  const done = (room.reveal?.beat ?? 0) >= 3;
  const outcome = room.reveal?.verdict?.outcome;
  const open = done && !room.reveal?.swayed && (room.reveal?.results.length ?? 0) > 0 && (!outcome || outcome === "cant_settle");
  return (
    <>
      <Reveal room={room} me={mine?.playerId} studio={studio} cut={cut} />
      {bar(done && (room.quiz ? <button className="btn big" onClick={() => run(hurry(me))}>{room.number >= room.quiz ? "Who won?" : "Next question"}</button> :
        <>
          {alone === "rival" ? <><button className="btn ghost" onClick={() => { setAlone(null); run(next(me)); }}>Play with friends</button>{won(room) ? <Crown me={me} run={run} /> : <button className="btn big" onClick={() => run(next(me))}>Argue with her again</button>}</> : alone === "own" ? <><button className="btn ghost" onClick={() => { setAlone(null); run(next(me)); }}>Play with friends</button>{outcome === "cant_settle" && <button className="btn" onClick={() => { const { question, a, b } = room; setAlone(null); run(next(me).then(() => open_({ ...me, question, a, b, aName: "", bName: "", opinion: true }))); }}>Let your friends vote on it</button>}<button className="btn big" onClick={() => run(next(me))}>Settle another</button></>
            : room.demo || alone ? <><button className="btn ghost" onClick={() => { setAlone("own"); run(next(me)); }}>Settle your own</button><button className="btn big" onClick={() => { wake(); setAlone("clip"); run(next(me)); }}>{alone ? "Watch another one" : "Now watch a real one, live"}</button></> : !open && won(room) ? <Crown me={me} run={run} /> : <button className={open ? "btn ghost" : "btn big"} onClick={() => run(next(me))}>Next argument</button>}
          {open && !alone && <button className="btn big" onClick={() => run(fight(me))}>Settle it by force of will</button>}
        </>
      ))}
    </>
  );
}

const won = (room: Room) => room.players.some((p) => p.score >= TARGET);

function Crown({ me, run }: Pick<Step, "me" | "run">) {
  const crown = useMutation(api.argue.crown);
  return <button className="btn big" onClick={() => run(crown(me))}>And the winner is…</button>;
}

function Final({ room, me, run, bar }: Step) {
  const again = useMutation(api.argue.newGame);
  return <><FinalStage room={room} />{bar(<button className="btn big" onClick={() => run(again(me))}>New game, same people</button>)}</>;
}

function ByWill({ room, me, run, bar }: Step) {
  const next = useMutation(api.argue.next);
  const skip = useMutation(api.will.skip);
  const reveal = useMutation(api.votes.reveal);
  const looked = room.search?.step === "done" || room.search?.step === "failed";
  const mine = useQuery(api.votes.mine, { code: room.code, key: playerKey() });
  const turn = room.will!.turn;
  return (
    <>
      {room.rival ? <Jury room={room} /> : <WillStage room={room} mine={mine} />}
      {bar(turn === "done"
        ? room.will!.proofNext ? <button className="btn big" disabled={!looked} onClick={() => run(reveal(me))}>{looked ? "So who’s right?" : "Still looking…"}</button> : won(room) ? <Crown me={me} run={run} /> : <button className="btn big" onClick={() => run(next(me))}>Next argument</button>
        : <button className="btn ghost" onClick={() => run(skip({ ...me, turn }))}>{turn === "vote" ? "Everyone’s decided" : "They’re done"}</button>)}
    </>
  );
}
