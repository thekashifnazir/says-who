import usePresence from "@convex-dev/presence/react";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../convex/_generated/api";
import { LADDERS, losers, owed, step as stepOf, TAUNTS, TOP, turnAt, type Side, type Taunt } from "../shared/nerve";
import { RIVAL } from "../shared/topics";
import { Blackout, Clues, Envelope, Frame, Said, Sure, useJob } from "./bits";
import { drawCard } from "./card";
import { keepName, lastName, playerKey } from "./keys";
import type { Slots } from "./studio/arrange";
import { sfx } from "./studio/sfx";
import { Studio } from "./studio/Studio";
import { quoted, site, unmarked, type Game } from "./types";
import { useClip, useTalking } from "./voice";

type Props = { game: Game; dare: Game["dare"]; role: "from" | "to" | "other"; me?: string; code: string; go: (path: string) => void };
const shareUrl = (code: string) => `${location.origin}${location.hostname.endsWith(".convex.site") ? "/api" : ""}/d/${code}`;
const nameOf = (game: Game, s: Side) => (s === "a" ? game.aName : game.bName);
const them = (game: Game) => game.bName || "them";

/** Written to follow a name, so "you" needs its own grammar. */
const youDo = (does: string) => does.replace(/^(\w+)/, (w) => ({ is: "are", says: "say", sings: "sing", makes: "make", buys: "buy", cooks: "cook", changes: "change" })[w] ?? w).replace(/\btheir\b/g, "your");
const doing = (name: string, does: string) => (name === "You" ? `You ${youDo(does)}` : `${name} ${does}`);
const wouldDo = (does: string, you: boolean) => { const base = youDo(does).replace(/^are\b/, "be"); return you ? base : base.replace(/\byour\b/g, "their"); };

export function PlayGame({ code, go }: { code: string; go: (path: string) => void }) {
  const game = useQuery(api.rooms.view, { code }), mine = useQuery(api.votes.mine, { code, key: playerKey() });
  const opened = useMutation(api.dare.opened), open = useMutation(api.dare.open);
  const dare = game?.dare ?? null, me = mine?.playerId;
  const role: Props["role"] | null = !dare || mine === undefined ? null : me === dare.from ? "from" : me && me === dare.to ? "to" : "other";
  const noticed = role === "other" && dare !== null && !dare.opened;
  useEffect(() => { if (noticed) void opened({ code, key: playerKey() }).catch(() => {}); }, [noticed, opened, code]);
  const due = Boolean(dare?.to) && !dare?.playing && !game?.open && game?.search?.step === "done";
  useEffect(() => { if (due) void open({ code }).catch(() => {}); }, [due, open, code]);

  if (game === undefined || (dare && !role)) return <Frame><p aria-busy="true">Fetching the envelope…</p></Frame>;
  if (!game || !dare || !role) return <Frame><h1>That link’s run out.</h1><p>They last a week. You can always start the argument again.</p><button className="btn big main" onClick={() => go("/d")}>Start a new one</button></Frame>;
  const props = { game, dare, role, me, code, go };
  return (
    <Frame className={`onset ${game.open ? "open" : ""}`}>
      <Telly game={game} />
      {game.open ? <Opened {...props} />
        : dare.playing ? <Nerve {...props} />
        : dare.to ? <Waiting {...props} />
        : role === "from" ? <Sealed {...props} />
        : <Asked {...props} name={game.players.find((p) => p.id === me)?.name ?? ""} backing={mine?.side ?? null} />}
    </Frame>
  );
}

function rulingOf(game: Game) {
  const v = game.reveal?.verdict ?? null, side = v?.outcome === "a" || v?.outcome === "b" ? v.outcome : null;
  const settled = v && v.outcome !== "cant_settle" ? v : null, who = side ? nameOf(game, side) : "";
  const heading = !v ? "" : side && v.poll ? `More people are with ${who === "You" ? "you" : who}.`
    : side ? (who === "You" ? "You’re right." : `${who}’s right.`)
    : v.outcome === "both_wrong" ? "You’re both wrong." : "It’s a draw.";
  return { v, side, settled, heading };
}

/** The same studio on both phones: the pair of you at your podiums, the envelope between you, and gunge for whoever's wrong. */
function Telly({ game }: { game: Game }) {
  const [flat, setFlat] = useState(false), slots = useRef<Slots>({}), talking = useTalking(); // flat: no 3D on this machine
  const { dare } = game, beat = game.reveal?.beat ?? -1, step = game.search?.step, looking = step !== "done", { side, settled } = rulingOf(game);
  // Roxy has a word to say about it at the end, picked from the round so it doesn't change on a refresh.
  const last = game.bName === RIVAL.name && beat >= 2 && settled ? `${losers(settled.outcome, dare.folded).includes("b") ? (dare.folded ? "fold" : "lost") : "won"}-${1 + (game.roundId.charCodeAt(game.roundId.length - 1) % 3)}` : "";
  const clip = beat < 0 && dare.playing ? (dare.said ?? "") : last, [kind, n] = clip.split("-"), said = clip ? TAUNTS[kind as Taunt]?.[Number(n) - 1] : "";
  useClip(said ? `/roxy/${clip}.mp3` : null, `${game.roundId}${dare.rung}${clip}`);
  const words = beat >= 2 ? (side ? "Told you I knew." : settled ? "Ha! Both of you." : "Don’t look at me.") : beat >= 0 ? "Here it comes…" : dare.playing ? ["Somebody blink.", "Ooh. It’s on.", "One of you’s bluffing.", "I can’t look.", "Nowhere left to go."][dare.rung]! : dare.to ? "Bear with me…" : step === "failed" ? "I dropped it. Sorry." : looking ? "Let me look…" : "I’m not telling.";
  const gunge = beat >= 2 && settled ? (side ? (side === "a" ? "b" : "a") : "ab") : "", names = { a: game.aName, b: game.bName || "?" };
  const show = beat >= 2 ? "verdict" : beat === 1 ? "page" : beat === 0 ? "lock" : "vote";
  useEffect(() => { if (show === "lock") sfx.lock(); else if (show === "page") sfx.proof(); else if (show === "verdict") { sfx.right(); if (gunge) sfx.splat(); } }, [show, gunge]);
  return (
    <div className={`telly ${flat ? "stills" : ""}`}>
      {flat
        ? <div className={`set ${gunge ? "won" : ""}`}><img src={`/studio/tv${gunge && `-${gunge}`}.webp`} alt="" /><b className="plate1 a">{names.a}</b><b className="plate1 b">{names.b}</b></div>
        : <Studio mode="talk" beat={show} winner={side} gunge={gunge} hostTalking={talking} hostLook={looking || beat === 1 ? "looking" : "smug"} names={names} slots={slots} onNo3D={() => setFlat(true)}>
            {!said && beat !== 0 && beat !== 1 && <div className="hostsays" ref={(el) => { slots.current.bubble = el; }}><p key={words}>{words}</p></div>}
          </Studio>}
      {said ? <p className="taunt" key={dare.rung}>{said}</p> : flat && <p className="aside">{words}</p>}
      {beat < 1 && !dare.playing && <Envelope state={beat === 0 ? "opening" : looking ? "looking" : "sealed"} />}
    </div>
  );
}

const Stakes = ({ dare }: { dare: Game["dare"] }) => <p className="stakes">Loser <strong>{stepOf(dare.ladder, dare.rung)}</strong>. Every raise makes it worse.</p>;

/** You sent it. It's shut, and you can't peek either. */
function Sealed({ game, dare, code }: Props) {
  const askRoxy = useMutation(api.dare.askRoxy), reword = useMutation(api.dare.reword);
  const { busy, run, error } = useJob();
  const [copied, setCopied] = useState<"yes" | "no" | null>(null), [fixing, setFixing] = useState(false);
  const step = game.search?.step, looking = step !== "done" && step !== "failed", url = shareUrl(code);
  async function share() {
    const text = `${game.question} I say “${game.a}”, you say “${game.b}”. ${step === "done" ? "There’s a line on a real web page that settles it, and it’s blacked out." : "It’s finding the line on a real web page that settles it."} How sure are you?`;
    if (navigator.share) return void navigator.share({ text, url }).catch(() => {}); // they changed their mind
    try { await navigator.clipboard.writeText(`${text} ${url}`); setCopied("yes"); } catch { setCopied("no"); }
  }
  if (fixing || step === "failed" || dare.noWinner) return <Reword game={game} code={code} all onDone={() => setFixing(false)} why={fixing ? "" : dare.noWinner ? (game.search?.lines ? "Real pages say both, so nobody’d win that one. Try being more exact." : "It couldn’t find a line that settles that one. Try asking it another way.") : "The search fell over. That’s on us. Have another go."} />;
  return (
    <>
      <h1>{game.question}</h1>
      <div className="pair"><Said side="a" who="You say" what={game.a} /><Said side="b" who={game.bName ? `${game.bName} says` : "They say"} what={game.b} /></div>
      <p className="lede" role="status">{dare.opened ? `Somebody’s looking at your link. Waiting for ${them(game)}.` : looking ? "Finding the proof. You can send it now." : "Found it. Now send it."}</p>
      {error}
      <button className="btn big main" onClick={() => void share()}>Send it to {them(game)}</button>
      <p role="status">{copied === "yes" ? "Copied. Paste it into the chat." : copied === "no" ? <>Send this link: <a href={url}>{url}</a></> : game.backing > 0 ? `${game.backing} ${game.backing === 1 ? "person has" : "people have"} picked a side.` : ""}</p>
      <button className="btn big" disabled={busy} onClick={() => void run(() => askRoxy({ code, key: playerKey() }))}>Nobody about? Play Roxy, an AI</button>
      <p className="fixes"><button className="plainlink" onClick={() => setFixing(true)}>Change the wording</button><button className="plainlink" disabled={busy} onClick={() => void run(() => reword({ code, key: playerKey(), question: "", a: "", b: "", swap: true }))}>Those are the wrong way round</button></p>
    </>
  );
}

/** You've been sent one. */
function Asked({ game, dare, code, name: called, backing }: Props & { name: string; backing: Side | null }) {
  const take = useMutation(api.dare.take), join = useMutation(api.presence.join), cast = useMutation(api.votes.cast);
  const { busy, run, error } = useJob();
  const [name, setName] = useState(called || game.bName || lastName()), [sure, setSure] = useState(0);
  const [fixing, setFixing] = useState(false), [watching, setWatching] = useState(Boolean(backing));
  const lock = (e: FormEvent) => { e.preventDefault(); void run(async () => { keepName(name.trim()); await take({ code, key: playerKey(), name, sure }); sfx.lock(); }); };
  const back = (side: Side) => void run(async () => { if (!called) { keepName(name.trim()); await join({ code, key: playerKey(), name }); } await cast({ code, key: playerKey(), side }); });
  const field = <label className="field">Your name<input value={name} maxLength={14} autoComplete="given-name" onChange={(e) => setName(e.target.value)} /></label>;
  if (fixing) return <Reword game={game} code={code} onDone={() => setFixing(false)} why="" />;
  const step = game.search?.step;
  if (dare.noWinner || step === "failed") return (
    <>
      <h1>Hang on.</h1>
      <p className="lede ask">{game.question}</p>
      <p className="lede" role="status">{step === "failed" ? "The search fell over." : game.search?.lines ? "Real pages say both, so nobody’d win that one." : "We couldn’t find a line that settles it."} {game.aName}’s been asked to put it another way. It’ll turn up here when they do.</p>
      <button className="btn big" onClick={() => setFixing(true)}>Put your side another way</button>
    </>
  );
  if (watching) return (
    <>
      <h1>{backing ? "You’ve backed a side." : "Who’s right?"}</h1>
      <p className="lede">{game.question}</p>
      {!called && !backing && field}
      <div className="pair picks" role="group" aria-label="Back a side">{(["a", "b"] as const).map((s) => <button key={s} className={`said1 ${s}`} aria-pressed={backing === s} disabled={busy || !name.trim()} onClick={() => back(s)}><span>{nameOf(game, s) || "The other one"} says</span><strong>{game[s]}</strong><em>{backing === s ? "Your pick ✓" : "Back them"}</em></button>)}</div>
      {error}
      <p className="lede" role="status">{backing ? `It starts here when ${game.bName || "the other person"}’s in.` : ""}</p>
      <button className="plainlink" onClick={() => setWatching(false)}>Actually, it’s me they’re arguing with</button>
    </>
  );
  return (
    <>
      <h1>{game.aName} says you’re wrong.</h1>
      <p className="lede ask">{game.question}</p>
      <div className="pair"><Said side="a" who={`${game.aName} says`} what={game.a} /><Said side="b" who="You say" what={game.b} /></div>
      <form onSubmit={lock}>
        <Sure pick={sure} onPick={setSure} />
        <p>{step === "done" ? "There’s a line on a real web page that settles it, with its words blacked out." : "We’re finding the line on a real web page that settles it. Its words will be blacked out."} <b>Raise</b> to see more, or <b>back down</b>.</p>
        <Stakes dare={dare} />
        {field}
        {error}
        <button className="btn big main" disabled={busy || !name.trim() || !sure}>{sure ? <>I’m in. It’s {quoted(game.b)}</> : "How sure are you?"}</button>
      </form>
      <p className="fixes"><button className="plainlink" onClick={() => setFixing(true)}>That’s not what I said</button><button className="plainlink" onClick={() => setWatching(true)}>I’m only here to watch</button></p>
    </>
  );
}

function Reword({ game, code, all = false, why, onDone }: { game: Game; code: string; all?: boolean; why: string; onDone: () => void }) {
  const reword = useMutation(api.dare.reword);
  const { busy, run, error } = useJob();
  const [f, setF] = useState({ question: game.question, a: game.a, b: game.b });
  return (
    <form onSubmit={(e) => { e.preventDefault(); void run(async () => { await reword({ code, key: playerKey(), ...f }); onDone(); }); }}>
      <h1>{why || (all ? "Put it another way." : "What did you say, then?")}</h1>
      {all ? <><label className="field">The question<input value={f.question} maxLength={200} onChange={(e) => setF({ ...f, question: e.target.value })} /></label><label className="field a">You say<input value={f.a} maxLength={80} onChange={(e) => setF({ ...f, a: e.target.value })} /></label></> : <p className="lede">{game.question}</p>}
      <label className="field b">{all ? "They say" : "You say"}<input value={f.b} maxLength={80} autoFocus={!all} onChange={(e) => setF({ ...f, b: e.target.value })} /></label>
      {error}
      <button className="btn big main" disabled={busy || !f.question.trim() || !f.a.trim() || !f.b.trim()}>{busy ? "Looking again…" : "Seal it again"}</button>
      {!why && <button type="button" className="btn big" onClick={onDone}>Leave it as it is</button>}
    </form>
  );
}

/** Both in, still looking. It says where it's looking, never who's winning. */
function Waiting({ game, code, role }: Props) {
  const reword = useMutation(api.dare.reword);
  const { busy, run, error } = useJob();
  const s = game.search, failed = s?.step === "failed", at = s ? { searching: 0, reading: 1, checking: 2, done: 3, failed: 3 }[s.step] : 0;
  const steps = [
    s?.sites.length ? `Found ${s.sites.length} ${s.sites.length === 1 ? "site" : "sites"} to read` : "Finding places to look",
    at > 1 ? `Picked out ${s?.lines} ${s?.lines === 1 ? "line" : "lines"}` : s?.taste ? "Looking for a poll" : "Reading for a line that settles it",
    "Checking each line a second time",
  ];
  return (
    <>
      <h1>{failed ? "The search fell over." : "Finding the line…"}</h1>
      <p className="lede ask">{game.question}</p>
      {failed ? role !== "other" && <><p>That’s on us, not on either of you.</p>{error}<button className="btn big main" disabled={busy} onClick={() => void run(() => reword({ code, key: playerKey(), question: game.question, a: game.a, b: game.b }))}>Look again</button></> : (
        <div className="search">
          <p className="small">{s?.taste ? "No right answer, so let’s see what more people say" : s?.again ? "Now asking the big names" : "The internet is looking it up"}</p>
          <ol>{steps.map((text, i) => <li key={i} className={i < at ? "done" : i === at ? "now" : ""}>{text}</li>)}</ol>
          {s && s.sites.length > 0 && <p className="sites">{s.sites.join(" · ")}</p>}
        </div>
      )}
    </>
  );
}

/** Says you're here, and tells you who else is. */
function Here({ code, me, them, name }: { code: string; me: string; them: string; name: string }) {
  const here = usePresence(api.presence, code, `${me}|${playerKey()}`)?.some((p) => p.userId === them && p.online);
  return <p className={`here ${here ? "on" : ""}`}>{name}{here ? "’s here" : "’s not looking"}</p>;
}

/** Raise, or back down. That's all there is. */
function Nerve({ game, dare, role, code, me }: Props) {
  const raise = useMutation(api.dare.raise), back = useMutation(api.dare.backDown), openAnyway = useMutation(api.dare.openAnyway);
  const { busy, run, error } = useJob();
  const { rung, ladder } = dare, turn = turnAt(rung), mine = role === (turn === "a" ? "from" : "to"), playing = role !== "other";
  const other = nameOf(game, role === "from" ? "b" : "a");
  const [quiet, setQuiet] = useState(false);
  const was = useRef(rung), title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (rung !== was.current) { was.current = rung; sfx.raise(rung); if (mine) { try { navigator.vibrate?.(60); } catch { /* fine */ } title.current?.focus({ preventScroll: true }); } } }, [rung, mine]);
  useEffect(() => { setQuiet(false); if (mine || !dare.moved) return; const t = setTimeout(() => setQuiet(true), Math.max(0, dare.moved + 121_000 - Date.now())); return () => clearTimeout(t); }, [rung, mine, dare.moved]);
  const key = { code, key: playerKey() }, top = rung >= TOP;
  return (
    <>
      <p className="lede ask">{game.question}</p>
      {dare.clue && <Blackout clue={dare.clue} />}
      {dare.clue && <Clues turned={dare.clue.turned} />}
      <div className="rungs" role="img" aria-label={`Raised ${rung} of ${TOP} times`}>{LADDERS[ladder]!.steps.map((_, i) => <i key={i} className={i <= rung ? "on" : ""} />)}</div>
      <p className="stakes now" aria-live="polite">Loser <strong>{stepOf(ladder, rung)}</strong></p>
      <h1 ref={title} tabIndex={-1} className="go">{mine ? (rung === 0 ? "You first. Still sure?" : `${other} raised. Still sure?`) : playing ? `${nameOf(game, turn)}’s thinking…` : `${nameOf(game, turn)} to go.`}</h1>
      {playing && me && dare.to && other !== RIVAL.name && <Here code={code} me={me} them={role === "from" ? dare.to : dare.from} name={other} />}
      {error}
      {mine && <div className="nerve">
        <button className="btn big main" disabled={busy} onClick={() => void run(() => raise({ ...key, rung }))}>{top ? "Open it" : "Raise"}<small>{top ? "All or nothing" : `Loser ${stepOf(ladder, rung + 1)}`}</small></button>
        <button className="btn big" disabled={busy} onClick={() => void run(() => back(key))}>Back down<small>You {youDo(stepOf(ladder, owed(rung, true)))}</small></button>
      </div>}
      {!mine && playing && <p>You say <b>{role === "from" ? game.a : game.b}</b>. {quiet ? <button className="btn" disabled={busy} onClick={() => void run(() => openAnyway(key))}>They’ve gone quiet. Open it</button> : ""}</p>}
      {!playing && game.backing > 0 && <p>{game.backing} of you {game.backing === 1 ? "has" : "have"} backed somebody.</p>}
    </>
  );
}

function Opened({ game, dare, role, me, code, go }: Props) {
  const payUp = useMutation(api.dare.paid);
  const [told, setTold] = useState(""), [card, setCard] = useState<File | null>(null);
  const beat = game.reveal?.beat ?? 0, { v, side, settled, heading } = rulingOf(game), first = settled?.proofs[0];
  const wrong = losers(settled?.outcome), idOf = (s: Side) => (s === "a" ? dare.from : dare.to), isMe = (s: Side) => idOf(s) === me;
  const { folded } = dare, pays = settled ? losers(settled.outcome, folded) : [], does = dare.forfeit ?? stepOf(dare.ladder, owed(dare.rung, Boolean(folded)));
  const called = (s: Side) => (isMe(s) ? "You" : nameOf(game, s)), was = (who: string) => `${who} ${who === "You" ? "were" : "was"}`;
  const solo = game.bName === RIVAL.name, late = role === "other";
  const title = side && !v?.poll && isMe(side) ? "You’re right." : heading; // to the group chat it's still "Sam's right"
  const F = folded ? called(folded) : "", sureOf = (s: Side) => dare.sure?.[s] ?? 0;
  /** The bit they'll repeat to somebody else. `who` is you, or your name for the picture. */
  const story = (who: (s: Side) => string) => {
    if (!settled) return "";
    if (folded) return side === folded ? `${who(folded)} backed down, and ${who(folded) === "You" ? "were" : "was"} right all along.` : "";
    const [l] = wrong;
    if (l === "b" && solo && (dare.gut ?? 100) < 50) return dare.rung > 1 ? "Roxy was bluffing the whole time." : "";
    return wrong.length === 1 && l && sureOf(l) ? `${was(who(l))} ${sureOf(l)}% sure. ${settled.poll ? "More people said otherwise." : `${was(who(l))} wrong.`}` : "";
  };
  const twist = story(called) || (!folded || !settled ? "" : dare.rung === 0 ? `${F} didn’t even put up a fight. Probably wise.` : F === "You" ? `Good job you backed down, or you’d ${wouldDo(stepOf(dare.ladder, dare.rung), true)}.` : `${F} backed down in time. It was about to be “${stepOf(dare.ladder, dare.rung)}”.`);
  const forfeit = pays.length > 1 ? `Neither of you was right, so you both owe one: “${does}”.` : pays[0] ? `${doing(nameOf(game, pays[0]), does)}.` : "";
  const bluff = dare.gut === undefined || game.bName !== RIVAL.name ? "" : dare.gut < 50 ? (dare.rung > 1 ? `From memory, she was ${100 - dare.gut}% sure ${game.aName === "You" ? "you" : game.aName} had it right.` : `From memory, Roxy only gave herself ${dare.gut}%.`) : `Roxy was ${dare.gut}% sure of herself, from memory.`;
  const lost = role !== "other" && pays.some(isMe), won = role !== "other" && pays.length === 1 && !lost, votes = game.reveal?.votes ?? { a: 0, b: 0 }, crowd = votes.a + votes.b;
  // Drawn before it's wanted: phones only let you share straight after a tap.
  useEffect(() => {
    if (beat < 3 || !first || card) return;
    void drawCard({ question: game.question, ruling: heading, side, quote: unmarked(first.quote), site: site(first.url), forfeit: `${story((s) => nameOf(game, s))} ${forfeit}`.trim() }).then(setCard).catch(() => {});
  }, [beat, first, card]); // eslint-disable-line react-hooks/exhaustive-deps
  async function post() {
    const text = `${heading} ${first ? `“${unmarked(first.quote)}” ${site(first.url)}.` : ""} ${story((s) => nameOf(game, s))} ${forfeit}`.replace(/\s+/g, " ").trim(), url = shareUrl(code);
    if (card && navigator.share && navigator.canShare?.({ files: [card] })) return void navigator.share({ files: [card], text: `${text} ${url}` }).catch(() => {});
    if (navigator.share) return void navigator.share({ text, url }).catch(() => {});
    const copied = await navigator.clipboard.writeText(`${text} ${url}`).then(() => true, () => false); // first, because saving the picture can use up the tap
    if (card) { const a = document.createElement("a"); a.href = URL.createObjectURL(card); a.download = card.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    setTold(copied ? (card ? "Copied, and the picture’s saved. Paste them in the chat." : "Copied. Paste it in the chat.") : card ? "Picture saved. Drop it in the chat." : `Here’s the link: ${url}`);
  }
  if (beat === 0) return <><p className="lede">{game.question}</p><h1 className={folded ? "bottled" : ""}>{folded ? `${F} bottled it!` : "Here it comes."}</h1></>;
  return (
    <>
      <p className="lede">{late && beat >= 3 && <><b>{game.aName} and {game.bName} had this one out.</b> </>}{game.question}</p>
      <div className="result">
        {first ? (
          <figure className="clipping">
            <blockquote cite={first.url}>{first.before && `${first.before} `}<mark>{unmarked(first.quote)}</mark>{first.also && <><br /><mark>{first.also}</mark></>}{first.after && ` ${first.after}`}</blockquote>
            {game.reveal?.picture && <img className="page" src={game.reveal.picture} alt={`The line, lit up on the page at ${site(first.url)}`} />}
            <figcaption><a href={first.url} target="_blank" rel="noreferrer">See it on {site(first.url)}</a></figcaption>
          </figure>
        ) : v && v.proofs.length > 0 && <div className="split">{v.proofs.slice(0, 2).map((p) => <figure key={p.url} className="clipping more"><p><b>{p.supports === "neither" ? "For neither of you" : `For “${game[p.supports]}”`}</b></p><blockquote cite={p.url}><mark>{unmarked(p.quote)}</mark></blockquote><figcaption><a href={p.url} target="_blank" rel="noreferrer">{site(p.url)}</a></figcaption></figure>)}</div>}
        <div className="said-so">
          <div aria-live="polite">{(beat >= 2 || !settled) && <>
            <h1 className={`ruling ${side ?? ""}`}>{title}</h1>
            {twist && <p className="twist">{twist}</p>}
            {v?.outcome === "cant_settle" && <p className="lede">{v.proofs.length > 1 ? "Real pages say both, so nobody owes anybody anything." : `${v.reason} So nobody owes anybody anything.`} Fancy one that has got an answer?</p>}
            {settled?.poll && <p>It’s a matter of taste, so it goes to whichever more people picked when somebody asked them.</p>}
            {settled && <div className="pair"><Said side="a" who={game.aName} what={game.a} gunged={wrong.includes("a")} /><Said side="b" who={game.bName} what={game.b} gunged={wrong.includes("b")} /></div>}
          </>}
          {beat >= 3 && settled && <>
            <p className="stakes"><strong>{forfeit}</strong>{pays.map((s) => { const id = idOf(s); return id && dare.paid.includes(id) ? <span key={s} className="done"> {nameOf(game, s)} says it’s done ✓</span> : null; })}</p>
            {folded && sureOf("a") > 0 && sureOf("b") > 0 && !solo && <p>{was(called("a"))} {sureOf("a")}% sure. {was(called("b"))} {sureOf("b")}% sure.</p>}
            {bluff && <p>{bluff}</p>}
            {crowd > 1 && side && <p>{votes[side]} of {crowd} backed {nameOf(game, side)}.</p>}
            <p className="checks"><span>✓ Word for word on the page</span><span>✓ A second AI check agreed</span>{game.reveal?.checkedAt && <span>✓ Looked up on {new Date(game.reveal.checkedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</span>}</p>
          </>}</div>
          {beat >= 3 && <div className="after">
            {settled && <button className="btn big main" onClick={() => void post()}>{won ? "Rub it in" : lost ? "Own up in the chat" : "Post the proof"}</button>}
            <p role="status" className="told">{told}</p>
            {lost && !solo && !dare.paid.some((id) => id === me) && <button className="btn big" onClick={() => void payUp({ code, key: playerKey() }).catch(() => {})}>I’ve done it</button>}
            <button className={`btn big ${settled ? "" : "main"}`} onClick={() => go((solo && !late) || !settled ? "/play" : "/d")}>{!settled ? "Play one of ours" : late ? "Start your own" : solo ? "Another round" : "Start another one"}</button>
            {solo && settled && <button className="btn big" onClick={() => go("/d")}>Take on a friend</button>}
          </div>}
        </div>
      </div>
    </>
  );
}
