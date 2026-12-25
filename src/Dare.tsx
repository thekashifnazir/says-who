import { useAction, useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { api } from "../convex/_generated/api";
import { FORFEITS, MAX_CHAT, type Row } from "../shared/chat";
import { drawCard } from "./card";
import { Search } from "./Crowd";
import { Cloud, Sound, type Mood } from "./Internet";
import { keepName, lastName, playerKey } from "./keys";
import { outcomeOf, site } from "./Reveal";
import { sfx } from "./studio/sfx";
import { Show } from "./studio/Show";
import { quoted, sayError, unmarked, type Room } from "./types";

const TRY = [
  ["Bristol’s further west than Edinburgh", "No way, Edinburgh is"],
  ["A tomato’s a vegetable", "It’s a fruit, look it up"],
  ["Milk goes in first", "Tea first, always"],
] as const;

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

/** Both sides, or the chat they're in. Then agree the wording and what the loser does. */
export function NewDare({ go }: { go: (path: string) => void }) {
  const read = useAction(api.dare.read);
  const send = useMutation(api.dare.send);
  const { busy, run, error, setError } = useJob();
  const [pasting, setPasting] = useState(false);
  const [mine, setMine] = useState(""), [theirs, setTheirs] = useState(""), [chat, setChat] = useState("");
  const [row, setRow] = useState<Row | null>(null);
  const [name, setName] = useState(lastName()), [toName, setToName] = useState("");
  const [forfeit, setForfeit] = useState<string>(FORFEITS[0]);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (row) { title.current?.focus(); scrollTo(0, 0); } }, [row !== null]); // eslint-disable-line react-hooks/exhaustive-deps
  const ready = pasting ? chat.trim().length > 12 : mine.trim().length > 1 && theirs.trim().length > 1;

  const work = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const found = await read({ key: playerKey(), from: pasting ? { chat: chat.slice(-MAX_CHAT) } : { mine, theirs } });
      if (!found) return setError(pasting ? "Couldn’t spot two people disagreeing about something you can look up. Paste a bit more, or type it." : "Those don’t sound like two sides of the same thing. Try putting it another way.");
      setRow(found);
      if (found.aName) setName(found.aName);
      if (found.bName) setToName(found.bName);
    });
  };
  const swap = () => { if (row) { setRow({ ...row, a: row.b, b: row.a, aName: row.bName, bName: row.aName }); setName(row.bName || name); setToName(row.aName); } };
  const seal = (e: FormEvent) => {
    e.preventDefault();
    if (row) void run(async () => { keepName(name.trim()); go(`/d/${await send({ key: playerKey(), name, toName, question: row.question, mine: row.a, theirs: row.b, forfeit })}`); });
  };

  if (row) return (
    <Frame>
      <form onSubmit={seal}>
        <h1 ref={title} tabIndex={-1}>{row.question}</h1>
        <div className="pair"><Said side="a" who="You say" what={row.a} /><Said side="b" who={toName ? `${toName} says` : "They say"} what={row.b} /></div>
        <p className="fixes">{pasting && <button type="button" className="plainlink" onClick={swap}>I’m the other one</button>}<button type="button" className="plainlink" onClick={() => setRow(null)}>That’s not it</button></p>
        <div className="names">
          <label className="field">Your name<input value={name} maxLength={14} autoComplete="given-name" onChange={(e) => setName(e.target.value)} /></label>
          <label className="field">Their name<input value={toName} maxLength={14} autoComplete="off" onChange={(e) => setToName(e.target.value)} /></label>
        </div>
        <fieldset className="forfeits"><legend>Whoever’s wrong…</legend>
          <div>{FORFEITS.map((f) => <button key={f} type="button" className="btn" aria-pressed={forfeit === f} onClick={() => setForfeit(f)}>{f}</button>)}</div>
          <label className="field">Or your own<input value={(FORFEITS as readonly string[]).includes(forfeit) ? "" : forfeit} maxLength={60} placeholder="does the washing-up till Friday" onChange={(e) => setForfeit(e.target.value)} /></label>
        </fieldset>
        {error}
        <button className="btn big main" disabled={busy || !name.trim()}>{busy ? "Sealing it…" : "Seal it"}</button>
        <p className="small">It starts looking straight away. Nobody sees the answer till you’re both in, not even you.</p>
      </form>
    </Frame>
  );
  return (
    <Frame>
      <form onSubmit={work}>
        <h1>What are you arguing about?</h1>
        <Host mood="smug">Go on. I’ll know who’s right.</Host>
        {pasting ? (
          <label className="field">Paste the messages<textarea rows={7} autoFocus value={chat} placeholder={"Dan: Edinburgh’s further west than Bristol\nPriya: No chance. It’s on the EAST coast"} onChange={(e) => setChat(e.target.value)} /></label>
        ) : (
          <>
            <label className="field a">You say<textarea rows={2} maxLength={160} autoFocus value={mine} placeholder={TRY[0][0]} onChange={(e) => setMine(e.target.value)} /></label>
            <label className="field b">They say<textarea rows={2} maxLength={160} value={theirs} placeholder={TRY[0][1]} onChange={(e) => setTheirs(e.target.value)} /></label>
            <div className="tricks"><span>Just trying it?</span>{TRY.map(([you, them]) => <button key={you} type="button" className="btn" onClick={() => { setMine(you); setTheirs(them); }}>{you}</button>)}</div>
          </>
        )}
        {error}
        <button className="btn big main" disabled={!ready || busy}>{busy ? "Working out the question…" : "Next"}</button>
        <button type="button" className="btn big" onClick={() => { setPasting(!pasting); setError(""); }}>{pasting ? "Type it instead" : "Paste the chat instead"}</button>
        {pasting && <p className="small">Only the bit you’re arguing about. Claude reads it to find the two sides, and we don’t keep it.</p>}
      </form>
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
    <Frame className={`${room.phase === "proof" ? "open" : ""} ${flat ? "" : "onset"}`}>
      <Telly room={room} flat={flat} onNo3D={() => setFlat(true)} />
      {room.phase === "proof" ? <Opened {...props} me={me} flat={flat} />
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
  const words = beat >= 2 ? (side ? "Told you I knew." : settled ? "Ha! Both of you." : "Don’t look at me.") : beat >= 0 ? "Here it comes…" : room.dare?.to ? "No backing out now." : step === "failed" ? "I dropped it. Sorry." : looking ? "Let me look…" : "I know who’s right. I’m not telling.";
  const mood = beat >= 2 ? (side ? "smug" : settled ? "pleased" : "cross") : looking ? "looking" : "smug";
  if (flat) return <div className="desk"><Envelope state={envelope} /><Host mood={mood}>{words}</Host></div>;
  return (
    <div className="telly">
      <Show room={room} line={null} cut={beat >= 2} moment={null} away={false} shown aside={words} players={EMPTY} onNo3D={onNo3D} />
      {beat < 1 && <Envelope state={envelope} />}
    </div>
  );
}
const EMPTY: Room["players"] = [];

type Props = { room: Room; dare: NonNullable<Room["dare"]>; role: "from" | "to" | "other"; code: string; go: (path: string) => void };
const them = (room: Room) => room.bName || "them";
const Stakes = ({ dare }: { dare: Props["dare"] }) => (dare.forfeit ? <p className="stakes">Whoever’s wrong <strong>{dare.forfeit}</strong>.</p> : null);

/** You sent it. It's shut, and you can't peek either. */
function Sealed({ room, dare, code }: Props) {
  const askRoxy = useMutation(api.dare.askRoxy);
  const { busy, run, error } = useJob();
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const [fixing, setFixing] = useState(false);
  const step = room.search?.step, looking = step !== "done" && step !== "failed", empty = step === "done" && room.search?.lines === 0;
  const url = shareUrl(code);
  async function share() {
    const text = `I say “${room.a}”. You say “${room.b}”. The proof’s sealed. Lock in your side and it opens.`;
    if (navigator.share) return void navigator.share({ text, url }).catch(() => {}); // they changed their mind
    try { await navigator.clipboard.writeText(`${text} ${url}`); setCopied("yes"); } catch { setCopied("no"); }
  }
  if (fixing || step === "failed" || empty) return <Reword room={room} code={code} all onDone={() => setFixing(false)} why={fixing ? "" : empty ? "It couldn’t find a line that settles that one. Try asking it another way." : "The search fell over. That’s on us. Have another go."} />;
  return (
    <>
      <h1>{looking ? "Finding the proof…" : "The proof’s in there."}</h1>
      <p className="lede" role="status">{dare.opened ? `Somebody’s looking at your link. Waiting for ${them(room)} to lock in.` : `Nobody gets to look until ${room.bName || "the other person"} locks in. Not even you.`}</p>
      <div className="pair"><Said side="a" who="You say" what={room.a} /><Said side="b" who={room.bName ? `${room.bName} says` : "They say"} what={room.b} /></div>
      <Stakes dare={dare} />
      {error}
      <button className="btn big main" onClick={() => void share()}>Send it to {them(room)}</button>
      <button className="btn big" disabled={busy} onClick={() => void run(() => askRoxy({ code, key: playerKey() }))}>Nobody about? Let an AI take their side</button>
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
      <p className="lede" role="status">{vote ? `It opens here when ${room.bName || "the other person"} locks in.` : ""}</p>
      <button className="plainlink" onClick={() => setWatching(false)}>Actually, it’s me they’re arguing with</button>
    </>
  );
  return (
    <>
      <h1>{room.aName} says you’re wrong.</h1>
      <p className="lede">{room.question}</p>
      <div className="pair"><Said side="a" who={`${room.aName} says`} what={room.a} /><Said side="b" who="You say" what={room.b} /></div>
      <p className="lede">{room.search?.step === "done" ? "The proof’s in there" : "The proof’s on its way"}. Lock in, and it opens for both of you.</p>
      <Stakes dare={dare} />
      <form onSubmit={lock}>
        {field}
        {error}
        <button className="btn big main" disabled={busy || !name.trim()}>I’m sticking with {quoted(room.b)}</button>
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
      <h1>{failed ? "The search fell over." : "You’re both locked in."}</h1>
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
  const forfeit = dare.forfeit && wrong.length ? (wrong.length > 1 ? `Neither of you was right, so that’s a forfeit each: “${dare.forfeit}”.` : `${nameOf(wrong[0]!)} ${dare.forfeit}.`) : "";
  const isMe = (s: "a" | "b") => idOf(s) === me;
  const lost = role !== "other" && wrong.some(isMe), won = role !== "other" && side !== null && isMe(side);
  const backed = side ? (room.reveal?.results ?? []).filter((r) => r.side === side).length : 0, crowd = room.reveal?.results.length ?? 0;
  const sung = useRef(false);
  useEffect(() => { if (beat < 2 || sung.current || !settled) return; sung.current = true; if (lost) { sfx.wrong(); sfx.splat(); } else if (flat) sfx.right(); }, [beat, lost, settled, flat]);
  // Drawn before it's wanted: phones only let you share straight after a tap.
  useEffect(() => {
    if (beat < 3 || !first || card) return;
    void drawCard({ question: room.question, ruling: heading, side, quote: unmarked(first.quote), site: site(first.url), forfeit }).then(setCard).catch(() => {});
  }, [beat, first, card]); // eslint-disable-line react-hooks/exhaustive-deps
  async function post() {
    const text = `${heading} ${first ? `“${unmarked(first.quote)}” ${site(first.url)}.` : ""} ${forfeit}`.replace(/\s+/g, " ").trim(), url = shareUrl(code);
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
          {settled?.poll && <p>It’s a matter of taste, so this is what most people said when somebody asked them.</p>}
          {settled && <div className="pair"><Said side="a" who={room.aName} what={room.a} gunged={wrong.includes("a")} /><Said side="b" who={room.bName} what={room.b} gunged={wrong.includes("b")} /></div>}
          {settled && <p className="checks"><span>✓ Word for word on the page</span><span>✓ A second look agreed</span></p>}
        </>}
        {beat >= 3 && settled && <>
          {crowd > 1 && side && <p>{backed} of {crowd} backed {nameOf(side)}.</p>}
          {forfeit && <p className="stakes"><strong>{forfeit}</strong>{wrong.map((s) => { const id = idOf(s); return id && dare.paid.includes(id) ? <span key={s} className="done"> {nameOf(s)} says it’s done ✓</span> : null; })}</p>}
        </>}</div>
      {beat >= 3 && <div className="after">
        <button className="btn big main" onClick={() => void post()}>{won ? "Rub it in" : lost ? "Own up in the chat" : "Post the proof"}</button>
        {lost && dare.forfeit && !dare.paid.some((id) => id === me) && <button className="btn big" onClick={() => void payUp({ code, key: playerKey() }).catch(() => {})}>I’ve done my forfeit</button>}
        <button className="btn big" onClick={() => go("/d")}>Settle another one</button>
        <p role="status">{told}</p>
      </div>}
      </div>
      </div>
    </>
  );
}
