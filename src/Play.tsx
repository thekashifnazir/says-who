import { useAction, useMutation, useQuery } from "convex/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { PARTNER, type GameView, type Line } from "../shared/game";
import { NO_SIGNAL, Path, Signal, Suspicion, Top, useArrive, useJob, useOffline, useScene, useShareableAddress } from "./bits";
import { against, beaten, secs, took, toSpare } from "./best";
import { useFilmAsking, useFilmEnding, useFilmFall } from "./clip";
import { nameTime, useClock } from "./clock";
import { begun, useHisFace } from "./falls";
import { Counting, Pad, useStillGoing } from "./Naming";
import { Hider, SendLink, StillThere } from "./Friend";
import { useStart } from "./Home";
import { Again, Chats, Else, Pair } from "./icons";
import { hasForgotten, hasPlayed, playerKey } from "./keys";
import { tookToHear, cool } from "./listen";
import { Mantelpiece } from "./Mantelpiece";
import { Menu } from "./Menu";
import { Gap, type Blank } from "./Gap";
import { Asked } from "./Asked";
import { Knows } from "./Knows";
import { Small, Went } from "./Went";
import { useMumbling } from "./mumble";
import { useMusic, useRoundMusic } from "./music";
import { useEnding } from "./noises";
import { Ideas, Notepad, Paper, Peek, Real, Street } from "./Notes";
import { Remember } from "./Remember";
import { Ring, type Rang } from "./Ring";
import { useTheirVoice } from "./speak";
import { useAsking, useBothLastWords, usePause } from "./partner";
import { coming } from "./studio/coming";
import { Share } from "./Share";
import { True } from "./True";
import { TalkBox } from "./Talk";
import { LONG } from "./patience";
import { aboutPaper, bodyOf, capital, CLOSED, homeOf, nextUp, tellingLine, themOf, WHO, type Go } from "./types";

/**
 * How much room there is. A phone's keyboard covers the page without changing its size, so ask what can really be seen.
 * low: a keyboard's up. tiny: a keyboard's up on a phone that's on its side. wide: short, with room at the sides.
 * small: short and narrow with no keyboard, like a page zoomed right in, so it scrolls.
 */
export function useRoomAboveKeyboard() {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const { style, dataset } = document.documentElement;
    // The page's own height never follows the address bar (see index.html). Only a keyboard changes it, and only while it's up.
    const fit = () => {
      if (view.scale > 1.05) return; // they've pinched to look closer. Leave it be
      const base = parseFloat(style.getPropertyValue("--vh")) || innerHeight, { width: w, height: now } = view;
      const typing = matchMedia("(pointer: coarse)").matches && document.activeElement instanceof HTMLInputElement, keyboard = typing && (now < base - 40 || dataset.guess !== undefined);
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
  if (game === undefined) return <Quiet go={go} guess><Waiting /></Quiet>;
  if (!game) return <Quiet go={go}><h1>Nobody’s home.</h1><p>That link’s run out, or it was never right.</p><button className="btn main" onClick={() => go("/")}>Answer another door</button></Quiet>;
  if (game.phase === "waiting") return <SendLink game={game} go={go} />;
  if (game.phase === "over") return <Over game={game} live={live.current} go={go} />;
  if (game.role === "them") return <Hider game={game} go={go} />;
  return <Doorstep game={game} go={go} />;
}

/** Usually over in a blink. If it isn't, they're told, and there's something to press. */
function Waiting() {
  const [slow, setSlow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSlow(true), LONG); return () => clearTimeout(t); }, []);
  return slow ? <><p role="alert">This is taking a while. That’s us, not you.</p><button className="btn main" onClick={() => location.reload()}>Try again</button></> : <p aria-busy="true">Knock knock…</p>;
}

function Quiet({ go, guess, children }: { go: Go; guess?: true; children: React.ReactNode }) {
  useScene(guess ? { ...CLOSED, guess } : CLOSED);
  return <section className="front"><Top go={go} /><div className="pitch">{children}</div></section>;
}

const lastOf = (lines: Line[], who: Line["who"]) => lines.findLast((l) => l.who === who);

/** Names that were said, by game. If one never got through, that isn't them standing there. */
const named = new Map<string, string>();

/** How long you can change your mind for, in seconds. */
const SECOND_THOUGHTS = 5;
function Doorstep({ game, go }: { game: GameView & { heard?: string | null; before?: number | null }; go: Go }) {
  const { code, person, role } = game, key = playerKey();
  const say = useAction(api.games.say), ready = useMutation(api.games.ready), introduce = useMutation(api.games.introduce), notYet = useMutation(api.games.notYet), finished = useMutation(api.games.finished);
  const offline = useOffline(), [cut, setCut] = useState(""), [chose, setChose] = useState(""), chat = useJob(), naming = useJob(); // apart, so a slow answer can't hold up the name
  const { left, partner, stopped } = useClock(game), talking = useMumbling(), [listening, setListening] = useState(false);
  const here = game.phase === "introduce", { his, he } = themOf(game);
  const theirs = lastOf(game.lines, "them"), yours = lastOf(game.lines, "you");
  const thinking = !here && (game.thinking || chat.busy), clues = game.clues ?? [], solo = game.mode === "solo" && role === "you";
  const [calm, setCalm] = useState(false), [typing, setTyping] = useState(false), [stirs, stir] = useState(0), [begin, setBegin] = useState<{ words: string } | undefined>(), folded = useRef<HTMLButtonElement>(null), read = useRef(false), [settling, setSettling] = useState(solo && Boolean(game.paper));
  // They pick the paper up when you do, and whenever it's what you're both on about.
  const [open, setOpen] = useState(false), { paper } = game, latest = yours ? `${yours.text} ${thinking ? "" : theirs?.text ?? ""}` : "";
  const reading = !here && Boolean(paper) && (open || aboutPaper(latest, paper!.text));
  const bubble = useArrive<HTMLDivElement>(), asking = here && stopped, title = useArrive<HTMLHeadingElement>(here && !asking), pause = usePause(here, listening, stirs);
  const { fell = null } = game, live = useHisFace(game, here && solo && !asking);
  const name = async (words: string, typed = false) => {
    const stood = pause.seconds();
    named.set(code, words); if (!fell) begun.set(code, words);
    const worked = await naming.run(async () => { if (await introduce({ code, key, words, pause: stood, typed })) cool(); }); // the microphone's done, and a phone plays everything quietly while it's open
    if (!worked) named.delete(code);
    return worked;
  };
  const gotIt = () => { setChose(code); setCut(""); void naming.run(() => ready({ code, key })).then((ok) => { if (!ok) setChose(""); }); };
  // The first few seconds, if there's any chat left to go back to. Our own clock, because a phone's can be minutes out.
  const spare = game.before && game.endsAt ? (game.before - game.endsAt) / 1000 + left : 0, hurry = useStillGoing(game, left, listening, stirs), sorry = here && role === "you" && nameTime(game) - left < SECOND_THOUGHTS && spare > 1;
  // The clock waits for them, and starts the moment they stop. If this doesn't get through, it starts by itself a bit later.
  useTheirVoice(game, solo ? (line) => { if (coming.stopped) void finished({ code, key, line }).catch(() => {}); } : undefined);
  useAsking(game, () => { pause.asked(); if (role === "you") void finished({ code, key, line: PARTNER }).catch(() => {}); });
  useFilmAsking(game, asking); useFilmFall(game);
  useScene({ look: "game", person, ...bodyOf(game.guest), open: true, mood: fell ? (fell === "warm" ? "delighted" : "hurt") : theirs?.mood ?? "warm", talking, listening: listening && !fell, suspicion: fell ? 0 : game.suspicion, partner, ending: null, reading, tonight: game.tonight });
  useRoundMusic(code, person, here || (left <= 20 && game.lines.length > 1));
  const said = yours && <div className="yours"><p><span>{role === "you" ? "You" : "They"} said</span> {yours.text}</p></div>;
  return (
    <section className="play">
      <Top go={go} menu={<Menu game={game} go={go} />}>{game.paper && !here && <Paper story={game.paper} he={he} wave={calm} onRead={(on) => { setOpen(on); read.current = true; }} button={folded} />}</Top>
      <div className={`tells ${here ? "" : "noted"}`}><Path left={left} partner={partner} here={here} />{game.mode === "solo" && <Suspicion level={game.suspicion} wondering={game.wondering} spared={game.spared} he={he} />}</div>
      {!here && game.mode === "solo" && <Notepad clues={clues} heard={game.heard} />}
      {here && game.aside ? <Bubble by="partner" box={bubble} text={game.aside.text} thinking={false} /> : <Bubble box={bubble} text={theirs?.text ?? (role === "you" ? "Your friend’s at the door. Say hello!" : "…")} thinking={thinking} />}
      <div className="gap" />
      {game.mode === "friend" && role === "you" && <StillThere code={code} me="you" />}
      <div className="controls">
        <Signal />
        {here ? naming.error : chat.error || naming.error}
        {here && !asking && <h1 ref={title} tabIndex={-1} className={`this ${fell ?? ""}`} aria-live="assertive">{role !== "you" ? "Time’s up. What’ll they say?" : fell === "cold" ? <><span className="sr">{capital(his)} face has fallen. </span>“…I mean…”</> : fell ? "Yes! That’s it!" : "“This is…”"}<Counting left={left} grace={game.grace} /></h1>}
        {here && <Pad clues={clues} heard={game.heard} />}
        {solo && <Peek game={game} away={here} talking={talking} busy={stirs} waiting={thinking || listening} button={folded} onCome={setSettling} />}
        {!here && (solo
          ? <Ideas game={game} hold={settling} waiting={thinking || listening} busy={stirs} typing={typing} onStart={(words) => setBegin({ words })} onCalm={setCalm} onGot={gotIt}
              onPaper={() => { if (read.current || !folded.current) return false; folded.current.click(); return true; }}>{said}</Ideas>
          : said)}
        {role === "watcher" ? <p className="yours">You’re watching. Don’t shout it out.</p>
          : (
            <TalkBox both={here} chose={chose === code} hurry={hurry} send="Say it" onListening={setListening} onCut={setCut} begin={begin} onTyping={setTyping} onStir={() => stir((n) => n + 1)} onLive={live} more={fell === "cold"}
              label={here ? fell === "cold" ? "Quick! Hold and save it" : `Hold and say ${his} name` : "Hold or tap to talk"} placeholder={!here ? "Say something" : fell === "cold" ? "I mean…" : `${his[0]!.toUpperCase()}${his.slice(1)} name`}
              wait={here ? (naming.busy ? (offline ? NO_SIGNAL : "Here goes…") : asking ? "Your partner’s here…" : undefined) : offline ? NO_SIGNAL : thinking ? "Listen…" : undefined}
              onSay={here ? name : (words) => chat.run(() => say({ code, key, words, listened: tookToHear() ?? undefined }))}>
              {!here && <><Before lines={game.lines} title="Chat so far" />
                <button type="button" className={`chip know ${game.heard ? "ready" : ""}`} disabled={naming.busy} onMouseDown={(e) => e.preventDefault()} onClick={gotIt}>I know {his} name!</button></>}
            </TalkBox>
          )}
        {here && role === "you" && game.before && <button type="button" className={`btn notyet ${sorry ? "" : "past"}`} disabled={naming.busy || !sorry} onClick={() => { setChose(""); setCut(""); void naming.run(() => notYet({ code, key })); }}>Not yet, back to chatting</button>}
        {here && cut && <p className="yours cut"><span>You didn’t get to say</span> {cut}…</p>}
      </div>
    </section>
  );
}

/** `by` your partner, it's another colour, and it points at them. */
export const Bubble = ({ text, thinking, box, by }: { by?: "partner"; text: string; thinking: boolean; box?: React.Ref<HTMLDivElement> }) => (
  <div ref={box} tabIndex={-1} className={`bubble ${by ?? ""} ${thinking ? "thinking" : ""} ${text.length > 185 ? "epic" : text.length > 130 ? "vast" : text.length > 90 ? "long" : ""}`}>{by && <small>Your partner</small>}<p aria-live="polite">{by ? text.replaceAll("...", "…").replaceAll("'", "’") : text}</p>{thinking && <i aria-label="Thinking"><b /><b /><b /></i>}</div>
);

/** Going back over what they've said is half the game. */
function Before({ lines, title }: { lines: Line[]; title: string }) {
  const box = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="chip chat" onClick={() => box.current?.showModal()}><Chats /><span>{title.replace("so far", "so\u00a0far")}</span></button>
      <dialog ref={box} className="before" aria-label={title} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div><h2>{title}</h2><ol>{lines.map((l, i) => <li key={i} className={l.who}><span className="sr">{l.who === "you" ? "You: " : "At the door: "}</span>{l.text}</li>)}</ol>
          <button type="button" className="btn main" onClick={() => box.current?.close()}>Back to the door</button></div>
      </dialog>
    </>
  );
}

/** Long enough for the doorstep to finish its ending. Gunge lands late, and their face has to come out of it. */
const ENDING_SECONDS = { right: 3.9, wrong: 4.6, caught: 3.8, silent: 3.8 } as const;
const MOODS = { right: "delighted", wrong: "hurt", caught: "suspicious", silent: "puzzled" } as const;
function Over({ game, live, go }: { game: GameView & { from?: string | null; quotes?: { card: string | null; asked: string[] } | null; tells?: string[]; rang?: Rang; gap?: Blank; quit?: { by: "you" | "them"; told: boolean } | null }; live: boolean; go: Go }) {
  const [shown, setShown] = useState(!live); // from a link it's long over, so there's nothing to wait for
  const { code, person, role, name, ending } = game, how = ending?.how ?? "silent";
  const sent = useQuery(api.games.card, { code }), asked = game.quotes?.card, card = useMemo(() => (sent && asked ? { ...sent, asked } : sent), [sent, asked]); // your own words are only on your own copy
  const { answer, busy, error } = useStart(go), spare = card?.spare, extra = card?.extra ?? 0, // a longer game's no fair, so the extra doesn't count
     record = useMemo(() => (role === "you" && person !== "guest" && spare && spare > extra ? against(person, code, spare - extra) : ""), [role, person, code, spare, extra]);
  // Somebody made up comes with a dare: yours to send, or one you were sent.
  const from = useQuery(api.guests.coming, person === "guest" && game.from ? { code: game.from, key: playerKey() } : "skip"), time = person === "guest" && how === "right" && card ? took(card.spare, game.total) : null, sender = role === "you" && Boolean(from && (from.mine || from.code.length === 1)), dared = role === "you" && from && !from.mine ? beaten(time, from.beat) : "";
  const talking = useMumbling(), title = useRef<HTMLHeadingElement>(null);
  const last = { right: `${name}! That’s me!`, wrong: `It’s… ${name}.`, silent: `It’s ${name}, by the way.`, caught: lastOf(game.lines, "them")?.text ?? "You don’t know my name, do you?" }[how];
  useEffect(() => { cool(); hasPlayed(); }, []);
  useEnding(how, live, spare ? spare - extra : undefined);
  const { turn, over } = useBothLastWords(game, live, last, MOODS[how]);
  useScene({ look: shown ? "result" : "game", person, ...bodyOf(game.guest), open: true, mood: MOODS[how], talking, listening: false, suspicion: game.suspicion, partner: 1, ending: how, reading: false, tonight: game.tonight });
  useMusic(shown && !talking && !busy ? "card" : null);
  const [seen, setSeen] = useState(false); // the picture's had its moment
  useEffect(() => { const t = setTimeout(() => setSeen(true), ENDING_SECONDS[how] * 1000); return () => clearTimeout(t); }, []);
  useEffect(() => { if (seen && over) setShown(true); }, [seen, over]);
  const clip = useFilmEnding(game, { live, how, his: last, turn, shown, card, called: ending?.shown ?? null, changed: Boolean(ending?.first) });
  useShareableAddress(code, shown);
  useEffect(() => { if (shown) { scrollTo(0, 0); title.current?.focus({ preventScroll: true }); } }, [shown]);
  const bubble = useArrive<HTMLDivElement>();
  const mine = role === "you", hid = role === "them", tell = tellingLine(game), made = person === "guest", next = made ? "neighbour" : nextUp(person), ask = mine && !made && !hasForgotten(); // everybody should see it after their first round
  // They did say it. The signal went, and the clock on the server didn't know.
  const lost = mine && how === "silent" && !game.quit ? named.get(code) : undefined;
  const { quit } = game, other = quit && quit.by !== role && role !== "watcher";
  const first = ending?.first, saved = how === "right" && Boolean(first);
  const heading = quit ? (other ? (quit.told ? "They gave up!" : "Your friend’s gone home.") : quit.told ? "You gave up." : "That round’s over.") : lost ? "The signal went." : hid ? (how === "right" ? "They got it out of you." : "You kept it quiet!")
    : saved ? "That was close." : how === "right" ? "Best friends for life." : how === "wrong" ? `It’s not ${ending?.called ?? "that"}.` : how === "caught" ? "Rumbled!" : "You just… stood there.";
  if (!shown) return (
    <section className={`play ended ${how}`}>
      <Top go={go} />
      {turn === "theirs" ? <Bubble by="partner" box={bubble} text={game.aside?.text ?? ""} thinking={false} /> : <Bubble box={bubble} text={last} thinking={false} />}
      <div className="gap" />
      {how === "caught" && <div className="stamp"><span aria-hidden="true">{[0, 1, 2].map((i) => <svg key={i} viewBox="0 0 24 14"><path d="M3 11Q12 -1 21 8" /></svg>)}</span><strong>Rumbled!</strong></div>}
      {how !== "caught" && !quit && <p className="yours called">“This is… {first && <>{first}… I mean </>}{ending?.called ?? lost ?? "er…"}”</p>}
    </section>
  );
  return (
    <section className={`result ${how}`}>
      <Top go={go} />
      <h1 ref={title} tabIndex={-1}>{heading}</h1>
      {time ? <p className="spare">You got it in {secs(time)}.{(dared || sender) && <> <b>{dared || "Dare a friend to beat that."}</b></>}</p> : dared && <p className="spare"><b>{dared}</b></p>}
      {card?.spare && !time && <p className="spare">With {toSpare(card.spare)}.{saved && ` Halved, for starting with ${first}.`}{record && <> <b>{record}</b></>}</p>}
      {lost && <p>You said “{lost}”, but it didn’t get through in time. Not your fault. Have that one again.</p>}
      {card && !lost && <div className="post"><Mantelpiece cards={[card]} /></div>}
      <div className="onward">
        {(ask || (mine && made)) && !lost ? <button className="btn main huge" onClick={() => go("/who")}>{made ? "Make up another" : "Make up your own"}</button>
        : <button className="btn main huge" disabled={busy} onClick={() => answer(lost ? person : mine ? next : "neighbour", lost ? game.from ?? undefined : undefined)}>{lost ? "Same again" : mine ? <span className="next" data-who={next}><i aria-hidden="true" />{`Next: ${WHO[next].the}`}</span> : "Answer a door yourself"}</button>}
        {card && !lost && <Share card={card} mine={mine} clip={clip} dare={sender ? { code: game.from!, the: themOf(game).the, took: time } : null} />}
        {game.rang && person !== "guest" && !lost && <Ring from={person} rang={game.rang} good={how === "right"} />}
      </div>
      {game.gap && name && !lost && <Gap them={themOf(game)} name={name} gap={game.gap} go={go} />}
      {mine && game.mode === "solo" && !lost && <True code={code} />}
      <Signal />{error}
      <Went buttons={<>
        {mine && !lost && <Small icon={<Again />} disabled={busy} onClick={() => answer(person, game.from ?? undefined)}>Same again</Small>}
        {mine && !lost && <Small icon={<Else />} onClick={() => go("/")}>Somebody else</Small>}
        <Small icon={<Pair />} onClick={() => go("/friend")}>Play a friend</Small>
      </>}>
        <dl className="names">
          {how === "caught" ? <div><dt>You asked</dt><dd>Too much</dd></div> : <div><dt>{mine ? "You said" : "Introduced as"}</dt><dd>{first && `${first}, then `}{ending?.called || lost || "Nothing"}</dd></div>}
          <div className="real"><dt>Really called</dt><dd>{name}</dd></div>
        </dl>
        {tell && <p className="slip"><b>{hid && how !== "caught" ? "Where you slipped" : tell.title}</b> {/[“"]|^['‘]/.test(tell.text) ? tell.text : `“${tell.text}”`}{tell.more?.map((t, i) => <span key={i}>“{t}”</span>)}</p>}
        {name && mine && !lost && <Remember code={code} name={name} />}
        {game.quotes && <Asked person={homeOf(person)} asked={game.quotes.asked} shown={how === "caught" && tell ? [tell.text, ...(tell.more ?? [])] : []} />}
        {game.clues && game.clues.length > 0 && <Notepad clues={game.clues} big />}
        {person !== "guest" && <Street person={person} but={ending?.called} />}
        {game.paper && <Real story={game.paper} />}
        {mine && <Knows go={go} />}
      </Went>
    </section>
  );
}
