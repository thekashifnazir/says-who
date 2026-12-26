import { useAction, useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { NAME_SECONDS, SECONDS, type CardView, type GameView, type Line } from "../shared/game";
import { NO_SIGNAL, Path, Signal, Suspicion, Top, useArrive, useJob, useOffline, useScene, useShareableAddress } from "./bits";
import { drawCard } from "./card";
import { Hider, SendLink, StillThere } from "./Friend";
import { useStart } from "./Home";
import { fresh, playerKey } from "./keys";
import { cool } from "./listen";
import { Mantelpiece } from "./Mantelpiece";
import { hush, mumble, useMumbling } from "./mumble";
import { Ideas, Notepad, Paper, Real, Street } from "./Notes";
import { TalkBox } from "./Talk";
import { aboutPaper, CLOSED, nextUp, shareUrl, tellingLine, WHO, type Go } from "./types";

/** Seconds left. A phone's clock can be minutes out, so when we saw this part begin, we go by that instead. */
export function useLeft(game: GameView): number {
  const seen = useRef<{ phase: string; ends: number | null } | null>(null), [, tick] = useState(0);
  const total = game.phase === "introduce" ? NAME_SECONDS : SECONDS;
  if (seen.current?.phase !== game.phase) {
    const sawItStart = seen.current !== null || fresh.has(game.code);
    const honest = Date.now() + total * 1000;
    seen.current = { phase: game.phase, ends: game.endsAt && sawItStart && Math.abs(game.endsAt - honest) > 4000 ? honest : game.endsAt };
  }
  const { ends } = seen.current;
  useEffect(() => {
    if (!ends) return;
    const timer = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(timer);
  }, [ends]);
  return ends ? Math.min(total, Math.max(0, Math.ceil((ends - Date.now()) / 1000))) : total;
}

/**
 * How much room there is. A phone's keyboard covers the page without changing its size, so ask what can really be seen.
 * low: a keyboard's up. tiny: a keyboard's up on a phone that's on its side. wide: short, with room at the sides.
 * small: short and narrow with no keyboard, like a page zoomed right in, so it scrolls.
 */
function useRoomAboveKeyboard() {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const { style, dataset } = document.documentElement;
    // The page's own height never follows the address bar (see index.html). Only a keyboard changes it, and only while it's up.
    const fit = () => {
      if (view.scale > 1.05) return; // they've pinched to look closer. Leave it be
      const base = parseFloat(style.getPropertyValue("--vh")) || innerHeight, { width: w, height: now } = view;
      const typing = matchMedia("(pointer: coarse)").matches && document.activeElement instanceof HTMLInputElement, keyboard = typing && (now < base - 100 || dataset.guess !== undefined);
      const h = keyboard ? now : base, tall = `${Math.round(h)}px`, room = h > 520 ? "" : keyboard && h <= 270 ? "tiny" : w >= 600 ? "wide" : keyboard ? "low" : "small";
      if (!keyboard) style.removeProperty("--tall"); else if (style.getPropertyValue("--tall") !== tall) style.setProperty("--tall", tall);
      if (dataset.room !== room) dataset.room = room;
      if (keyboard && (view.offsetTop > 0 || scrollY > 0)) scrollTo(0, 0);
    };
    const soon = () => setTimeout(fit, 60);
    fit();
    view.addEventListener("resize", fit); view.addEventListener("scroll", fit);
    addEventListener("focusin", soon); addEventListener("focusout", soon); addEventListener("steady", fit);
    return () => { view.removeEventListener("resize", fit); view.removeEventListener("scroll", fit); removeEventListener("focusin", soon); removeEventListener("focusout", soon); removeEventListener("steady", fit); style.removeProperty("--tall"); delete dataset.room; };
  }, []);
}

export function PlayGame({ code, go }: { code: string; go: Go }) {
  const game = useQuery(api.games.view, { code, key: playerKey() }), live = useRef(false);
  useRoomAboveKeyboard();
  if (game && game.phase !== "over") live.current = true;
  if (game === undefined) return <Quiet go={go} guess><p aria-busy="true">Knock knock…</p></Quiet>;
  if (!game) return <Quiet go={go}><h1>Nobody’s home.</h1><p>That link’s run out, or it was never right.</p><button className="btn main" onClick={() => go("/")}>Answer another door</button></Quiet>;
  if (game.phase === "waiting") return <SendLink game={game} go={go} />;
  if (game.phase === "over") return <Over game={game} live={live.current} go={go} />;
  if (game.role === "them") return <Hider game={game} go={go} />;
  return <Doorstep game={game} go={go} />;
}

function Quiet({ go, guess, children }: { go: Go; guess?: true; children: React.ReactNode }) {
  useScene(guess ? { ...CLOSED, guess } : CLOSED);
  return <section className="front"><Top go={go} /><div className="pitch">{children}</div></section>;
}

const lastOf = (lines: Line[], who: Line["who"]) => lines.findLast((l) => l.who === who);

/** Says each new line once, in their own mumble. */
export function useTheirVoice({ person, lines }: GameView) {
  const count = lines.filter((l) => l.who === "them").length, said = useRef(0);
  useEffect(() => {
    if (count <= said.current) return;
    said.current = count;
    const line = lastOf(lines, "them")!;
    void mumble(line.text, person, line.mood ?? "warm");
  }, [count]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Names that were said, by game. If one never got through, that isn't them standing there. */
const named = new Map<string, string>();

function Doorstep({ game, go }: { game: GameView & { heard?: string | null }; go: Go }) {
  const { code, person, role } = game, key = playerKey();
  const say = useAction(api.games.say), ready = useMutation(api.games.ready), introduce = useMutation(api.games.introduce);
  const offline = useOffline(), [cut, setCut] = useState(""), [chose, setChose] = useState(""), chat = useJob(), naming = useJob(); // apart, so a slow answer can't hold up the name
  const left = useLeft(game), talking = useMumbling(), [listening, setListening] = useState(false);
  const here = game.phase === "introduce", partner = here ? 1 : 1 - left / SECONDS, { his } = WHO[person];
  const theirs = lastOf(game.lines, "them"), yours = lastOf(game.lines, "you");
  const thinking = !here && (game.thinking || chat.busy), clues = game.clues ?? [], solo = game.mode === "solo" && role === "you";
  const [calm, setCalm] = useState(false), [typing, setTyping] = useState(false), [stirs, stir] = useState(0), [begin, setBegin] = useState<{ words: string } | undefined>(), folded = useRef<HTMLButtonElement>(null), read = useRef(false);
  // They pick the paper up when you do, and whenever it's what you're both on about.
  const [open, setOpen] = useState(false), { paper } = game, latest = yours ? `${yours.text} ${thinking ? "" : theirs?.text ?? ""}` : "";
  const reading = !here && Boolean(paper) && (open || aboutPaper(latest, paper!.text));
  const bubble = useArrive<HTMLDivElement>(), title = useArrive<HTMLHeadingElement>(here);
  const name = async (words: string) => {
    named.set(code, words);
    const worked = await naming.run(() => introduce({ code, key, words }));
    if (!worked) named.delete(code);
    return worked;
  };
  useTheirVoice(game);
  useScene({ look: "game", person, open: true, mood: theirs?.mood ?? "warm", talking, listening, suspicion: game.suspicion, partner, ending: null, reading });
  const said = yours && <div className="yours"><p><span>{role === "you" ? "You" : "They"} said</span> {yours.text}</p></div>;
  return (
    <section className="play">
      <Top go={go}>{game.paper && !here && <Paper story={game.paper} person={person} wave={calm} onRead={(on) => { setOpen(on); read.current = true; }} button={folded} />}</Top>
      <div className={`tells ${here ? "" : "noted"}`}><Path left={left} partner={partner} here={here} />{game.mode === "solo" && <Suspicion level={game.suspicion} wondering={game.wondering} />}</div>
      {!here && game.mode === "solo" && <Notepad clues={clues} heard={game.heard} />}
      <Bubble box={bubble} text={theirs?.text ?? "…"} thinking={thinking} />
      <div className="gap" />
      {game.mode === "friend" && role === "you" && <StillThere code={code} me="you" />}
      <div className="controls">
        <Signal />
        {here ? naming.error : chat.error || naming.error}
        {here && (clues.length > 0 || game.heard) && <Notepad clues={clues} heard={game.heard} big />}
        {here && <h1 ref={title} tabIndex={-1} className="this">{role === "you" ? "“This is…”" : "Time’s up. What’ll they say?"}</h1>}
        {!here && (solo
          ? <Ideas game={game} waiting={thinking || listening} busy={stirs} typing={typing} onStart={(words) => setBegin({ words })} onCalm={setCalm}
              onPaper={() => { if (read.current || !folded.current) return false; folded.current.click(); return true; }}>{said}</Ideas>
          : said)}
        {role === "watcher" ? <p className="yours">You’re watching. Don’t shout it out.</p>
          : (
            <TalkBox both={here} chose={chose === code} hurry={here ? left : undefined} send="Say it" onListening={setListening} onCut={setCut} begin={begin} onTyping={setTyping} onStir={() => stir((n) => n + 1)}
              label={here ? `Hold and say ${his} name` : "Hold to talk"} placeholder={!here ? "Say something" : his === "his" ? "His name" : "Her name"}
              wait={here ? (naming.busy ? (offline ? NO_SIGNAL : "Here goes…") : undefined) : offline ? NO_SIGNAL : thinking ? "Listen…" : undefined}
              onSay={here ? name : (words) => chat.run(() => say({ code, key, words }))}>
              {!here && <><Before lines={game.lines} title={`What ${WHO[person].he}’s said`} />
                <button type="button" className="link" disabled={naming.busy} onClick={() => { setChose(code); void naming.run(() => ready({ code, key })).then((ok) => { if (!ok) setChose(""); }); }}>I’ve got it</button></>}
            </TalkBox>
          )}
        {here && cut && <p className="yours cut"><span>You didn’t get to say</span> {cut}…</p>}
      </div>
    </section>
  );
}

export const Bubble = ({ text, thinking, box }: { text: string; thinking: boolean; box?: React.Ref<HTMLDivElement> }) => (
  <div ref={box} tabIndex={-1} className={`bubble ${thinking ? "thinking" : ""} ${text.length > 185 ? "epic" : text.length > 130 ? "vast" : text.length > 90 ? "long" : ""}`}><p aria-live="polite">{text}</p>{thinking && <i aria-label="Thinking"><b /><b /><b /></i>}</div>
);

/** Going back over what they've said is half the game. */
function Before({ lines, title }: { lines: Line[]; title: string }) {
  const box = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="link" onClick={() => box.current?.showModal()}>{title}</button>
      <dialog ref={box} className="before" aria-label={title} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div><h2>{title}</h2><ol>{lines.map((l, i) => <li key={i} className={l.who}><span className="sr">{l.who === "you" ? "You: " : "At the door: "}</span>{l.text}</li>)}</ol>
          <button type="button" className="btn main" onClick={() => box.current?.close()}>Back to the door</button></div>
      </dialog>
    </>
  );
}

/** Long enough for the doorstep to finish its ending. Gunge lands late, and their face has to come out of it. */
const ENDING_SECONDS = { right: 3.2, wrong: 4.6, caught: 3.8, silent: 3.2 } as const;
const MOODS = { right: "delighted", wrong: "hurt", caught: "suspicious", silent: "puzzled" } as const;
function Over({ game, live, go }: { game: GameView & { tells?: string[] }; live: boolean; go: Go }) {
  const [shown, setShown] = useState(!live); // from a link it's long over, so there's nothing to wait for
  const { code, person, role, name, ending } = game, how = ending?.how ?? "silent";
  const card = useQuery(api.games.card, { code });
  const { answer, busy, error } = useStart(go);
  const talking = useMumbling(), title = useRef<HTMLHeadingElement>(null);
  const last = { right: `${name}! That’s me!`, wrong: `It’s… ${name}.`, silent: `It’s ${name}, by the way.`, caught: lastOf(game.lines, "them")?.text ?? "You don’t know my name, do you?" }[how];
  useEffect(() => { cool(); if (live) void mumble(last, person, MOODS[how]); return () => hush(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useScene({ look: shown ? "result" : "game", person, open: true, mood: MOODS[how], talking, listening: false, suspicion: game.suspicion, partner: 1, ending: how, reading: false });
  useEffect(() => { const t = setTimeout(() => setShown(true), ENDING_SECONDS[how] * 1000); return () => clearTimeout(t); }, []);
  useShareableAddress(code, shown);
  useEffect(() => { if (shown) { scrollTo(0, 0); title.current?.focus({ preventScroll: true }); } }, [shown]);
  const bubble = useArrive<HTMLDivElement>();
  const mine = role === "you", hid = role === "them", tell = tellingLine(game), next = nextUp(person);
  // They did say it. The signal went, and the clock on the server didn't know.
  const lost = mine && how === "silent" ? named.get(code) : undefined;
  const heading = lost ? "The signal went." : hid ? (how === "right" ? "They got it out of you." : "You kept it quiet!")
    : how === "right" ? "Best friends for life." : how === "wrong" ? `It’s not ${ending?.called ?? "that"}.` : how === "caught" ? "Rumbled!" : "You just… stood there.";
  if (!shown) return (
    <section className={`play ended ${how}`}>
      <Top go={go} />
      <Bubble box={bubble} text={last} thinking={false} />
      <div className="gap" />
      {how === "caught" && <div className="stamp"><span aria-hidden="true">{[0, 1, 2].map((i) => <svg key={i} viewBox="0 0 24 14"><path d="M3 11Q12 -1 21 8" /></svg>)}</span><strong>Rumbled!</strong></div>}
      {how !== "caught" && <p className="yours called">“This is… {ending?.called ?? lost ?? "er…"}”</p>}
    </section>
  );
  return (
    <section className={`result ${how}`}>
      <Top go={go} />
      <h1 ref={title} tabIndex={-1}>{heading}</h1>
      {lost && <p>You said “{lost}”, but it didn’t get through in time. Not your fault. Have that one again.</p>}
      {card && !lost && <div className="post"><Mantelpiece cards={[card]} /></div>}
      <div className="onward">
        <button className="btn main huge" disabled={busy} onClick={() => answer(lost ? person : mine ? next : "neighbour")}>{lost ? "Same again" : mine ? `Next: ${WHO[next].the}` : "Answer a door yourself"}</button>
        {card && !lost && <Share card={card} code={code} />}
      </div>
      <Signal />{error}
      <dl className="names">
        {how === "caught" ? <div><dt>You asked</dt><dd>Too much</dd></div> : <div><dt>{mine ? "You said" : "Introduced as"}</dt><dd>{ending?.called || lost || "Nothing"}</dd></div>}
        <div className="real"><dt>Really called</dt><dd>{name}</dd></div>
      </dl>
      {tell && <p className="slip"><b>{hid && how !== "caught" ? "Where you slipped" : tell.title}</b> {/[“"]|^['‘]/.test(tell.text) ? tell.text : `“${tell.text}”`}{tell.more?.map((t, i) => <span key={i}>“{t}”</span>)}</p>}
      {game.clues && game.clues.length > 0 && <Notepad clues={game.clues} big />}
      <Street person={person} but={ending?.called} />
      {game.paper && <Real story={game.paper} />}
      <div className="after">
        {mine && !lost && <button className="btn" disabled={busy} onClick={() => answer(person)}>Same again</button>}
        <button className="btn" onClick={() => go("/friend")}>Play a friend</button>
      </div>
    </section>
  );
}

/** The picture's drawn straight away, because phones only share what's ready when you tap. */
function Share({ card, code }: { card: CardView; code: string }) {
  const [file, setFile] = useState<File | null>(null), [note, setNote] = useState("");
  useEffect(() => { let gone = false; void drawCard(card).then((f) => { if (!gone) setFile(f); }).catch(() => {}); return () => { gone = true; }; }, [card.code]); // eslint-disable-line react-hooks/exhaustive-deps
  const share = async () => {
    const url = shareUrl(code), text = `I got a Christmas card from ${WHO[card.person].the.replace("your", "my")}.`;
    try {
      if (file && navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file], text: `${text} ${url}` });
      if (navigator.share) return await navigator.share({ url, text });
      if (file) { const a = document.createElement("a"), at = URL.createObjectURL(file); a.href = at; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(at), 5000); }
      await navigator.clipboard.writeText(url);
      setNote(file ? "Picture saved, and the link’s copied." : "Copied the link.");
    } catch (e) { if (!(e instanceof DOMException && e.name === "AbortError")) setNote(`Couldn’t share it from here. The link’s ${url}`); }
  };
  return <><button className="btn" onClick={() => void share()}>Share the card</button><p className="note" role="status">{note}</p></>;
}
