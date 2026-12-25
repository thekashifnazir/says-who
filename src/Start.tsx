import { useAction, useMutation } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { EXAMPLES, MAX_CHAT, ready, type Row } from "../shared/chat";
import { LADDERS, type Side } from "../shared/nerve";
import { TOPICS } from "../shared/topics";
import { Frame, Host, Sure, useJob } from "./bits";
import { keepName, lastName, playerKey } from "./keys";
import { listen, type Listening } from "./listen";
import { sfx } from "./studio/sfx";
import { sayError } from "./types";
import { hush } from "./voice";

const anyLadder = () => Math.floor(Math.random() * LADDERS.length);

/** One page: what you say, what they say, who they are. Say it, type it, or paste the chat. */
export function NewGame({ go }: { go: (path: string) => void }) {
  const read = useAction(api.dare.read), hear = useAction(api.voice.hear), send = useMutation(api.dare.send);
  const { busy, run, error, setError } = useJob();
  const [how, setHow] = useState<"type" | "say" | "chat">("type");
  const [mine, setMine] = useState(""), [theirs, setTheirs] = useState(""), [chat, setChat] = useState("");
  const [name, setName] = useState(lastName()), [toName, setToName] = useState("");
  const [sure, setSure] = useState(0), [ladder, setLadder] = useState(anyLadder);
  const [found, setFound] = useState<Row | null>(null); // from your voice or the chat, so there's no need to read it again
  const me = useRef<HTMLInputElement>(null), mic = useRef<Listening | null>(null), leaving = useRef<AbortController | null>(null), heard = useRef("");
  const [ears, setEars] = useState<"off" | "opening" | "on">("off"), [text, setText] = useState("");
  useEffect(() => () => { leaving.current?.abort(); void mic.current?.stop(); }, []);

  /** Fills the page in for you. You check it, then send it. */
  const fill = (words: string) => run(async () => {
    const row = await read({ key: playerKey(), from: { chat: words.slice(-MAX_CHAT) } });
    setHow("type");
    if (!row) return setError("Couldn’t find two sides of something you could look up in that. Try “I say this, but Jo says that”.");
    setFound(row); setMine(row.a); setTheirs(row.b);
    if (row.aName) setName(row.aName);
    if (row.bName) setToName(row.bName);
  });
  const swap = () => { if (found) { setFound({ ...found, a: found.b, b: found.a }); setMine(theirs); setTheirs(mine); setName(toName); setToName(name); } };
  const done = async () => {
    const line = mic.current;
    if (!line) return;
    mic.current = null;
    setEars("off");
    const words = (await line.stop()) || heard.current;
    if (words.trim().length < 8) { setHow("type"); return setError("Didn’t catch that. Try again, or type it."); }
    void fill(words);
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
  const start = (roxy: boolean) => void run(async () => {
    const same = found && found.a === mine && found.b === theirs;
    const row = same ? found : (ready(mine, theirs) ?? (await read({ key: playerKey(), from: { mine, theirs } })));
    if (!row) return setError("That’s not one the web would know. It needs two sides of something you could look up, or run a poll on.");
    if (name.trim()) keepName(name.trim());
    const sent = await send({ key: playerKey(), name: name.trim() || (roxy ? "You" : ""), toName: roxy ? "" : toName, question: row.question, mine: row.a, theirs: row.b, ladder, sure, ...(roxy ? { roxy } : {}) });
    if ("sorry" in sent) setError(sent.sorry); else go(`/d/${sent.code}`);
  });

  if (how === "say") return (
    <Frame>
      <h1>{busy ? "Working out who said what…" : ears === "on" ? "Go on, then." : "Opening the mic…"}</h1>
      <Host mood="looking">{text ? "Mm-hm. Got both sides in? Tap “That’s it”." : "Say both sides. “I say this, but Jo says that.”"}</Host>
      <p className="hearing" aria-live="off">{text.replace(/^Speaker \w+: /gm, "") || "Listening…"}</p>
      <button className="btn big main" disabled={ears !== "on" || busy} onClick={() => void done()}>That’s it</button>
      <button className="btn big" onClick={() => { leaving.current?.abort(); void mic.current?.stop(); mic.current = null; setEars("off"); setHow("type"); }}>Type it instead</button>
      <p className="small">AssemblyAI turns it into words. We don’t keep the sound.</p>
    </Frame>
  );
  if (how === "chat") return (
    <Frame>
      <form onSubmit={(e) => { e.preventDefault(); void fill(chat); }}>
        <h1>Paste the messages.</h1>
        <label className="field">Only the bit you’re arguing about<textarea rows={7} autoFocus value={chat} placeholder={"Dan: Edinburgh’s further west than Bristol\nPriya: No chance. It’s on the EAST coast"} onChange={(e) => setChat(e.target.value)} /></label>
        <button className="btn big main" disabled={busy || chat.trim().length < 13}>{busy ? "Working out who said what…" : "Find the two sides"}</button>
        <button type="button" className="btn big" onClick={() => setHow("type")}>Type it instead</button>
        <p className="small">Claude reads it to find the two sides, and we don’t keep it.</p>
      </form>
    </Frame>
  );
  const both = mine.trim().length > 1 && theirs.trim().length > 1, { steps, icon, name: prize } = LADDERS[ladder]!;
  return (
    <Frame className="start">
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) start(false); else me.current?.focus(); }}>
        <h1>Who’s wrong this time?</h1>
        <p className="quick"><button type="button" className="btn say" onClick={() => void talk()}><span aria-hidden="true">🎙️</span> Say it</button><button type="button" className="btn" onClick={() => { setHow("chat"); setError(""); }}>Paste the chat</button></p>
        <div className="saying a"><label className="field a">You say<textarea rows={1} maxLength={160} value={mine} placeholder={EXAMPLES[0].says[0]} onChange={(e) => setMine(e.target.value)} /></label><label className="field">Your name<input ref={me} value={name} maxLength={14} autoComplete="given-name" onChange={(e) => setName(e.target.value)} /></label></div>
        <div className="saying b"><label className="field b">They say<textarea rows={1} maxLength={160} value={theirs} placeholder={EXAMPLES[0].says[1]} onChange={(e) => setTheirs(e.target.value)} /></label><label className="field">Their name<input value={toName} maxLength={14} autoComplete="off" onChange={(e) => setToName(e.target.value)} /></label></div>
        {found && <p className="fixes"><button type="button" className="plainlink" onClick={swap}>I’m the other one</button></p>}
        {!mine && !theirs && <div className="tricks"><span>Just trying it?</span>{EXAMPLES.map(({ says: [you, them] }) => <button key={you} type="button" className="btn" onClick={() => { setMine(you); setTheirs(them); }}>{you}</button>)}</div>}
        {both && <>
          <Sure pick={sure} onPick={setSure} />
          <p className="prize">Playing for <b>{icon} {prize.toLowerCase()}</b>, so the loser {steps[0]}. At the top, the loser {steps.at(-1)}. <button type="button" className="plainlink" onClick={() => setLadder((ladder + 1) % LADDERS.length)}>Something else</button></p>
        </>}
        {error}
        <button className="btn big main" disabled={!both || !sure || busy}>{busy ? "One second…" : !both ? "Fill in both sides" : !sure ? "How sure are you?" : !name.trim() ? "Add your name" : toName.trim() ? `Take on ${toName.trim()}` : "Take them on"}</button>
        {both && sure > 0 && <button type="button" className="btn big" disabled={busy} onClick={() => start(true)}>Nobody about? Play Roxy, an AI</button>}
      </form>
    </Frame>
  );
}

let nth = Math.floor(Math.random() * TOPICS.length);
/** On your own: pick a side, say how sure you are, and you're in. */
export function PlayRoxy({ go }: { go: (path: string) => void }) {
  const send = useMutation(api.dare.send);
  const { busy, run, error, setError } = useJob();
  const [n, setN] = useState(nth), [mine, setMine] = useState<Side | null>(null), [ladder] = useState(anyLadder);
  const t = TOPICS[n]!;
  const start = (sure: number) => void run(async () => {
    if (!mine) return;
    sfx.lock();
    nth = (n + 1) % TOPICS.length;
    const sent = await send({ key: playerKey(), name: "You", toName: "", question: t.question, mine: t[mine], theirs: t[mine === "a" ? "b" : "a"], ladder, sure, roxy: true });
    if ("sorry" in sent) setError(sent.sorry); else go(`/d/${sent.code}`);
  });
  return (
    <Frame className="start">
      <h1>{t.question}</h1>
      <div className="telly stills"><div className="set"><img src="/studio/tv.webp" alt="" /><b className="plate1 a">You</b><b className="plate1 b">Roxy</b></div><p className="aside">{mine ? "Bold. How sure?" : "Pick a side. Roxy takes the other one."}</p></div>
      <div className="pair picks" role="group" aria-label="Pick a side">{(["a", "b"] as const).map((s) => <button key={s} className={`said1 ${s}`} aria-pressed={mine === s} disabled={busy} onClick={() => setMine(s)}><strong>{t[s]}</strong><em>{mine === s ? "Your side ✓" : mine ? "Roxy’s side" : "Pick this"}</em></button>)}</div>
      {mine ? <Sure pick={0} onPick={start} /> : <p className="lede">There’s a line on a real web page that settles it, with its words blacked out. <b>Raise</b> to see more, or <b>back down</b>.</p>}
      {error}
      <button className="btn big" disabled={busy} onClick={() => { setMine(null); setN((nth = (n + 1) % TOPICS.length)); }}>Another question</button>
      <p className="small">Roxy’s an AI. She plays from memory and never sees the proof. <button className="plainlink" onClick={() => go("/d")}>Use my own argument</button></p>
    </Frame>
  );
}
