import { useAction, useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { NAME_SECONDS, SECONDS, type CardView, type GameView, type Line } from "../shared/game";
import { Path, Suspicion, TalkBox, Top, useJob, useScene } from "./bits";
import { drawCard } from "./card";
import { Hider, SendLink, StillThere } from "./Friend";
import { useStart } from "./Home";
import { fresh, playerKey } from "./keys";
import { cool } from "./listen";
import { Mantelpiece } from "./Mantelpiece";
import { hush, mumble, useMumbling } from "./mumble";
import { namesHeard, Notepad, Nudge, Paper, Real, Street, useTip } from "./Notes";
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
 * low: the keyboard's up. wide: a phone on its side, or a very short window. tiny: both.
 */
function useRoomAboveKeyboard() {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const { style, dataset } = document.documentElement;
    const fit = () => {
      const { width: w, height: h } = view;
      style.setProperty("--tall", `${Math.round(h)}px`);
      dataset.room = h <= 270 ? "tiny" : h > 520 ? "" : w >= 600 ? "wide" : "low";
      if (view.offsetTop > 0) scrollTo(0, 0); };
    fit();
    view.addEventListener("resize", fit);
    return () => { view.removeEventListener("resize", fit); style.removeProperty("--tall"); delete dataset.room; };
  }, []);
}

export function PlayGame({ code, go }: { code: string; go: Go }) {
  const game = useQuery(api.games.view, { code, key: playerKey() }), live = useRef(false);
  useRoomAboveKeyboard();
  if (game && game.phase !== "over") live.current = true;
  if (game === undefined) return <Quiet go={go}><p aria-busy="true">Knock knock…</p></Quiet>;
  if (!game) return <Quiet go={go}><h1>Nobody’s home.</h1><p>That link’s run out, or it was never right.</p><button className="btn main" onClick={() => go("/")}>Answer another door</button></Quiet>;
  if (game.phase === "waiting") return <SendLink game={game} go={go} />;
  if (game.phase === "over") return <Over game={game} live={live.current} go={go} />;
  if (game.role === "them") return <Hider game={game} go={go} />;
  return <Doorstep game={game} go={go} />;
}

function Quiet({ go, children }: { go: Go; children: React.ReactNode }) {
  useScene(CLOSED);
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

function Doorstep({ game, go }: { game: GameView; go: Go }) {
  const { code, person, role } = game, key = playerKey();
  const say = useAction(api.games.say), ready = useMutation(api.games.ready), introduce = useMutation(api.games.introduce);
  const chat = useJob(), naming = useJob(); // apart, so a slow answer can't hold up the name
  const left = useLeft(game), talking = useMumbling(), [listening, setListening] = useState(false);
  const here = game.phase === "introduce", partner = here ? 1 : 1 - left / SECONDS;
  const theirs = lastOf(game.lines, "them"), yours = lastOf(game.lines, "you");
  const thinking = !here && (game.thinking || chat.busy), clues = game.clues ?? [], guesses = game.mode === "solo" ? namesHeard(game.lines) : [], tip = useTip(game);
  // They pick the paper up when you do, and whenever it's what you're both on about.
  const [open, setOpen] = useState(false), { paper } = game, latest = yours ? `${yours.text} ${thinking ? "" : theirs?.text ?? ""}` : "";
  const reading = !here && Boolean(paper) && (open || aboutPaper(latest, paper!.text));
  useTheirVoice(game);
  useScene({ look: "game", person, open: true, mood: theirs?.mood ?? "warm", talking, listening, suspicion: game.suspicion, partner, ending: null, reading });
  return (
    <section className="play">
      <Top go={go}>{game.paper && !here && <Paper story={game.paper} person={person} wave={Boolean(tip)} onRead={setOpen} />}</Top>
      <div className={`tells ${here ? "" : "noted"}`}><Path left={left} partner={partner} here={here} />{game.mode === "solo" && <Suspicion level={game.suspicion} />}</div>
      {!here && game.mode === "solo" && <Notepad clues={clues} guesses={guesses} tip={tip} />}
      <Bubble text={theirs?.text ?? "…"} thinking={thinking} />
      <div className="gap" />
      {game.mode === "friend" && role === "you" && <StillThere code={code} me="you" />}
      <div className="controls">
        {here ? naming.error : chat.error || naming.error}
        {here && clues.length + guesses.length > 0 && <Notepad clues={clues} guesses={guesses} big />}
        {here && <h1 className="this">{role === "you" ? "“This is…”" : "Time’s up. What’ll they say?"}</h1>}
        {!here && yours && <div className="yours"><p><span>{role === "you" ? "You" : "They"} said</span> {yours.text}</p></div>}
        {!here && !yours && role === "you" && game.mode === "solo" && <Nudge person={person} />}
        {role === "watcher" ? <p className="yours">You’re watching. Don’t shout it out.</p>
          : here ? <TalkBox key="name" both hurry={left} label={`Hold and say ${WHO[person].his} name`} placeholder={WHO[person].his === "his" ? "His name" : "Her name"} send="Say it" wait={naming.busy ? "Here goes…" : undefined} onListening={setListening} onSay={(words) => naming.run(() => introduce({ code, key, words }))} />
          : (
            <TalkBox key="talk" label="Hold to talk" placeholder="Say something" send="Say it" wait={thinking ? "Listen…" : undefined} onListening={setListening} onSay={(words) => chat.run(() => say({ code, key, words }))}>
              <Before lines={game.lines} title={`What ${WHO[person].he}’s said`} />
              <button type="button" className="link" disabled={naming.busy} onClick={() => void naming.run(() => ready({ code, key }))}>I’ve got it</button>
            </TalkBox>
          )}
      </div>
    </section>
  );
}

const Bubble = ({ text, thinking }: { text: string; thinking: boolean }) => (
  <div className={`bubble ${thinking ? "thinking" : ""} ${text.length > 185 ? "epic" : text.length > 130 ? "vast" : text.length > 90 ? "long" : ""}`}><p aria-live="polite">{text}</p>{thinking && <i aria-label="Thinking"><b /><b /><b /></i>}</div>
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
  useEffect(() => { if (shown) { scrollTo(0, 0); title.current?.focus({ preventScroll: true }); } }, [shown]);
  const mine = role === "you", hid = role === "them", tell = tellingLine(game), next = nextUp(person);
  const heading = hid ? (how === "right" ? "They got it out of you." : "You kept it quiet!")
    : how === "right" ? "Best friends for life." : how === "wrong" ? `It’s not ${ending?.called ?? "that"}.` : how === "caught" ? "Rumbled!" : "You just… stood there.";
  if (!shown) return (
    <section className={`play ended ${how}`}>
      <Top go={go} />
      <Bubble text={last} thinking={false} />
      <div className="gap" />
      {how === "caught" && <div className="stamp"><span aria-hidden="true">{[0, 1, 2].map((i) => <svg key={i} viewBox="0 0 24 14"><path d="M3 11Q12 -1 21 8" /></svg>)}</span><strong>Rumbled!</strong></div>}
      {how !== "caught" && <p className="yours called">“This is… {ending?.called ?? "er…"}”</p>}
    </section>
  );
  return (
    <section className={`result ${how}`}>
      <Top go={go} />
      <h1 ref={title} tabIndex={-1}>{heading}</h1>
      {card && <div className="post"><Mantelpiece cards={[card]} /></div>}
      <div className="onward">
        <button className="btn main huge" disabled={busy} onClick={() => answer(mine ? next : "neighbour")}>{mine ? `Next: ${WHO[next].the}` : "Answer a door yourself"}</button>
        {card && <Share card={card} code={code} />}
      </div>
      {error}
      <dl className="names">
        {how === "caught" ? <div><dt>You asked</dt><dd>Too much</dd></div> : <div><dt>{mine ? "You said" : "Introduced as"}</dt><dd>{ending?.called || "Nothing"}</dd></div>}
        <div className="real"><dt>Really called</dt><dd>{name}</dd></div>
      </dl>
      {tell && <p className="slip"><b>{hid && how !== "caught" ? "Where you slipped" : tell.title}</b> {/[“"]|^['‘]/.test(tell.text) ? tell.text : `“${tell.text}”`}{tell.more?.map((t, i) => <span key={i}>“{t}”</span>)}</p>}
      {game.clues && game.clues.length > 0 && <Notepad clues={game.clues} big />}
      <Street person={person} but={ending?.called} />
      {game.paper && <Real story={game.paper} />}
      <div className="after">
        {mine && <button className="btn" disabled={busy} onClick={() => answer(person)}>Same again</button>}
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
