import { BLUNT } from "../shared/tricks";
import { guessed } from "../shared/names";
import { useAction, useMutation, useQuery } from "convex/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { PARTNER, type GameView, type Line } from "../shared/game";
import { Clock, NO_SIGNAL, Signal, Strikes, Top, useArrive, useJob, useOffline, useScene, useShareableAddress } from "./bits";
import { against, beaten, secs, took, toSpare } from "./best";
import { useFilmAsking, useFilmEnding, useFilmFall } from "./clip";
import { nameTime, useClock } from "./clock";
import { begun, useHisFace } from "./falls";
import { LANDS, Note, useStillGoing } from "./Naming";
import { Hider, SendLink, StillThere } from "./Friend";
import { useStart } from "./Home";
import { Again, Bulb, Chats, News, Else, Pair } from "./icons";
import { hasPlayed, playerKey } from "./keys";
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
import { Notepad, Paper, Peek, Real, Sheet, Street, useHint } from "./Notes";
import { GAP, gave, GENTLY, isGreen, TIPS, useArrivals, useTip } from "./arrive";
import { Remember } from "./Remember";
import { Ring, type Rang } from "./Ring";
import { useTheirVoice, readyUms, um } from "./speak";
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
  const say = useAction(api.games.say), think = useAction(api.games.think), another = useMutation(api.games.another), ready = useMutation(api.games.ready), introduce = useMutation(api.games.introduce), notYet = useMutation(api.games.notYet), finished = useMutation(api.games.finished);
  const offline = useOffline(), [cut, setCut] = useState(""), [chose, setChose] = useState(""), chat = useJob(), naming = useJob(); // apart, so a slow answer can't hold up the name
  const { left, partner, stopped } = useClock(game), talking = useMumbling(), [listening, setListening] = useState(false);
  const here = game.phase === "introduce", { his, he } = themOf(game);
  const theirs = lastOf(game.lines, "them"), yours = lastOf(game.lines, "you");
  const thinking = !here && (game.thinking || chat.busy), clues = game.clues ?? [], solo = game.mode === "solo" && role === "you";
  const [noMore, setNoMore] = useState(false); // stories left to turn to
  const [hearing, setHearing] = useState(false), pondering = !here && solo && (thinking || hearing); // from the moment they let go, so nobody wonders if it worked
  const [typing, setTyping] = useState(false), [stirs, stir] = useState(0), [begin, setBegin] = useState<{ words: string } | undefined>(), corner = useRef<HTMLButtonElement>(null);
  // They pick the paper up when you do, and whenever it's what you're both on about.
  const [open, setOpen] = useState<"" | "paper" | "chat">(""), { paper } = game, latest = yours ? `${yours.text} ${thinking ? "" : theirs?.text ?? ""}` : "";
  const reading = !here && Boolean(paper) && (open === "paper" || aboutPaper(latest, paper!.text));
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
  useScene({ look: "game", person, ...bodyOf(game.guest), open: true, mood: fell ? (fell === "warm" ? "delighted" : "hurt") : theirs?.mood ?? "warm", talking, listening: listening && !fell, suspicion: fell ? 0 : game.suspicion, partner, ending: null, reading, tonight: game.tonight, thinking: pondering });
  useRoundMusic(code, person, here || (left <= 20 && game.lines.length > 1));
  const waiting = thinking || listening, heard = game.heard ?? null, notes = clues.length + (heard ? 1 : 0), green = useState(() => solo && isGreen(code))[0];
  // A quick answer needs no "Ooh…", so he waits to see. If it's a slow one, he says so.
  useEffect(() => { if (solo && person !== "guest") readyUms(person); }, [solo, person]);
  useEffect(() => {
    if (!pondering || person === "guest") return;
    const soon = setTimeout(() => um(person), UM_AFTER), later = setTimeout(() => um(person, true), UM_AGAIN);
    return () => { clearTimeout(soon); clearTimeout(later); };
  }, [pondering, person]);
  // What you said stays till he's answered it, and a moment longer.
  const [answered, setAnswered] = useState(false), count = useRef(game.lines.length);
  useEffect(() => {
    if (count.current === game.lines.length) return;
    count.current = game.lines.length; if (game.lines.at(-1)?.who !== "them") return;
    setAnswered(true); const t = setTimeout(() => setAnswered(false), 2500); return () => clearTimeout(t);
  }, [game.lines.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const said = !here && yours && (game.lines.at(-1)?.who === "you" || answered);
  // Everything else turns up when it's needed, one at a time, and there's one place for whatever's passing.
  const [folding, setFolding] = useState(false), openPaper = () => setOpen("paper"), { want, ask, hint } = useHint({ game, busy: stirs, waiting: waiting || here || !solo, typing, green, onStart: (words) => setBegin({ words }), onAsk: (words) => { stir((n) => n + 1); void chat.run(() => say({ code, key, words })); } });
  const [noted, setNoted] = useState(notes), known = role === "you" && !here && (solo ? notes > 0 && noted > 0 : game.goes > 0), [knows, setKnows] = useState(false), { tip, seen } = useTip({ clues: notes, suspicion: game.suspicion, know: knows, name: here && solo && !asking });
  const turns = useArrivals([["brows", solo && game.suspicion > 0], ["know", known], ["tip", solo && tip !== null && !said && !waiting && !folding], ["hint", want && !said && !tip && !folding && !here && solo]], green ? GENTLY : GAP);
  const passing = said ? "said" : folding ? "paper" : turns.has("tip") ? "tip" : turns.has("hint") ? "hint" : "";
  useEffect(() => { setKnows(turns.has("know")); }); // the tip about it waits till it's there
  useEffect(() => { if (passing === "tip") seen(); }, [passing, tip]); // eslint-disable-line react-hooks/exhaustive-deps
  // A clue's a moment: his words that gave it away light up, and it comes out of the bubble.
  const newest = heard ?? clues.at(-1), [lit, setLit] = useState<{ text: string; at: [number, number] } | null>(null), had = useRef(notes);
  useEffect(() => {
    if (notes > had.current && theirs && newest) { const at = gave(theirs.text, newest); setLit(at && { text: theirs.text, at }); turns.took(LANDS); }
    had.current = notes; setNoted(notes); // its button waits till it's landed
  }, [notes]); // eslint-disable-line react-hooks/exhaustive-deps
  const slip = useRef("");
  if (yours && game.lines.at(-1)?.who === "them") slip.current = BLUNT.test(yours.text) ? `You asked ${his} name.` : /\?.*\?|\b(what|how|who|where)\b/i.test(yours.text) && !guessed(yours.text).length ? "Too many questions in a row." : `That’s not ${his} name.`;
  const words = themOf(game), plainly = here && !asking && role === "you" && !fell;
  return (
    <section className="play">
      <Top go={go} menu={<Menu game={game} go={go} button={corner} known={role === "you" && !here && !turns.has("know") ? gotIt : undefined} tucked={[
        ...(solo && !here ? [{ icon: <Bulb />, words: "Give me a hint", onClick: ask }] : []), { icon: <Chats />, words: "Chat so far", onClick: () => setOpen("chat") }, ...(paper && !here ? [{ icon: <News />, words: "The Firecrawl Times", onClick: openPaper }] : []),
      ]} />}><Clock left={left} stopped={stopped && !here} here={here} green={green}>{solo && !here && <Strikes level={game.suspicion} why={slip.current} he={he} />}</Clock></Top>
      {open === "paper" && paper && <Paper story={paper} he={he} busy={waiting} onClose={() => setOpen("")} onAsk={() => { stir((n) => n + 1); void chat.run(() => say({ code, key, words: /\?$/.test(paper.text) ? paper.text : `Did you see this in the paper? ${paper.text}` })); }} onTurn={person === "guest" || noMore ? undefined : () => void another({ code, key }).then((yes) => { if (!yes) setNoMore(true); }).catch(() => {})} />}
      {open === "chat" && <Sheet className="before" label="Chat so far" onClose={() => setOpen("")}><h2>Chat so far</h2><ol>{game.lines.map((l, i) => <li key={i} className={l.who}><span className="sr">{l.who === "you" ? "You: " : "At the door: "}</span>{l.text}</li>)}</ol></Sheet>}
      {here && game.aside ? <Bubble by="partner" box={bubble} text={game.aside.text} thinking={false} /> : <Bubble box={bubble} text={theirs?.text ?? (role === "you" ? "Your friend’s at the door. Say hello!" : "…")} thinking={pondering || thinking} lit={lit?.text === theirs?.text ? lit?.at : undefined} />}
      <div className="gap" />
      {game.mode === "friend" && role === "you" && <StillThere code={code} me="you" />}
      <div className="controls">
        <Signal />
        {here ? naming.error : chat.error || naming.error}
        {here && !asking && <h1 ref={title} tabIndex={-1} className={plainly ? "sr" : `this ${fell ?? ""}`} aria-live="assertive">{role !== "you" ? "Time’s up. What’ll they say?" : fell === "cold" ? <><span className="sr">{capital(his)} face has fallen. </span>“…I mean…”</> : fell ? "Yes! That’s it!" : "“This is…”"}</h1>}
        {passing === "said" && !pondering && <div className="yours"><p><span>{role === "you" ? "You" : "They"} said</span> {yours!.text}</p></div>}
        {solo && !here && <Peek game={game} free={() => turns.free() && !passing && known === turns.has("know")} talking={talking} busy={stirs} waiting={waiting} green={green} button={corner} onCome={(on) => { setFolding(on); if (on) turns.took(); }} onOpen={openPaper} />}
        {passing === "tip" && tip && <p className={`tell pop ${tip}`} role="status">{TIPS[tip].replace("{He’s}", capital(words.hes)).replace("{him}", words.him).replace("{his}", his)}</p>}
        {passing === "hint" && hint}
        {here && cut && !passing && <p className="yours cut"><span>You didn’t get to say</span> {cut}…</p>}
        {role === "you" && <Note clues={clues} heard={heard} his={his} aim={green && !here ? `Find out ${his} name, without asking directly.` : undefined} onGot={turns.has("know") ? gotIt : undefined} off={naming.busy} ready={Boolean(heard)} />}
        {role === "watcher" ? <p className="yours">You’re watching. Don’t shout it out.</p>
          : <TalkBox stage={here ? "name" : "chat"} chose={chose === code} hurry={hurry} send="Say it" nudge={green && !here && game.goes === 0} onListening={setListening} onHearing={setHearing} onCut={setCut} begin={begin} onTyping={setTyping} onStir={() => stir((n) => n + 1)} onLive={live} onAhead={solo && !here ? (words) => { if (words.split(" ").length > 1) void think({ code, key, words }).catch(() => {}); } : undefined} more={fell === "cold"}
              label={here ? fell === "cold" ? "Quick! Hold and save it" : `Hold and say ${his} name` : "Hold to talk"} placeholder={!here ? "Say something" : fell === "cold" ? "I mean…" : `${capital(his)} name`}
              wait={here ? (naming.busy ? (offline ? NO_SIGNAL : "Here goes…") : asking ? "Your partner’s here…" : undefined) : offline ? NO_SIGNAL : thinking ? "Listen…" : undefined}
              onSay={here ? name : (words) => chat.run(() => say({ code, key, words, listened: tookToHear() ?? undefined }))} />}
        {here && role === "you" && game.before && <button type="button" className={`link notyet ${sorry ? "" : "past"}`} disabled={naming.busy || !sorry} onClick={() => { setChose(""); setCut(""); void naming.run(() => notYet({ code, key })); }}>Not yet, back to chatting</button>}
      </div>
    </section>
  );
}

/** `by` your partner, it's another colour, and it points at them. */
export const Bubble = ({ text, thinking, box, by, lit }: { by?: "partner"; text: string; thinking: boolean; box?: React.Ref<HTMLDivElement>; /** The words that gave something away. */ lit?: [from: number, to: number] }) => (
  thinking ? <div ref={box} tabIndex={-1} className="puffs" role="status" aria-label="Thinking"><b /><b /><b /><b /></div>
  : <div ref={box} tabIndex={-1} className={`bubble ${by ?? ""} ${text.length > 185 ? "epic" : text.length > 130 ? "vast" : text.length > 90 ? "long" : ""}`}>{by && <small>Your partner</small>}<p aria-live="polite">{by ? text.replaceAll("...", "…").replaceAll("'", "’") : lit ? <>{text.slice(0, lit[0])}<mark>{text.slice(...lit)}</mark>{text.slice(lit[1])}</> : text}</p></div>
);

const UM_AFTER = 450, UM_AGAIN = 2800; // milliseconds of thinking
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
  const mine = role === "you", hid = role === "them", tell = tellingLine(game), made = person === "guest", next = made ? "neighbour" : nextUp(person), retry = mine && !made && how !== "right"; // lost? The big button's another go at the same door, not somewhere else
  // They did say it. The signal went, and the clock on the server didn't know.
  const lost = mine && how === "silent" && !game.quit ? named.get(code) : undefined;
  const { quit } = game, other = quit && quit.by !== role && role !== "watcher";
  const first = ending?.first, saved = how === "right" && Boolean(first);
  const heading = quit ? (other ? (quit.told ? "They gave up!" : "Your friend’s gone home.") : quit.told ? "You gave up." : "That round’s over.") : lost ? "The signal went." : hid ? (how === "right" ? "They got it out of you." : "You kept it quiet!")
    : saved ? "That was close." : how === "right" ? "Best friends for life." : how === "wrong" ? `It’s not ${ending?.called ?? "that"}.` : how === "caught" ? "Three strikes!" : "You just… stood there.";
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
        {mine && made && !lost ? <button className="btn main huge" onClick={() => go("/who")}>Make up another</button>
        : retry && !lost ? <button className="btn main huge" disabled={busy} onClick={() => answer(person, game.from ?? undefined)}>{busy ? "Coming…" : `Try ${themOf(game).him} again`}</button>
        : <button className="btn main huge" disabled={busy} onClick={() => answer(lost ? person : mine ? next : "neighbour", lost ? game.from ?? undefined : undefined)}>{lost ? "Same again" : mine ? <span className="next" data-who={next}><i aria-hidden="true" />{`Next: ${WHO[next].the}`}</span> : "Answer a door yourself"}</button>}
        {card && !lost && <Share card={card} mine={mine} clip={clip} dare={sender ? { code: game.from!, the: themOf(game).the, took: time } : null} />}
        {game.rang && person !== "guest" && !lost && <Ring from={person} rang={game.rang} good={how === "right"} />}
      </div>
      {game.gap && name && !lost && <Gap them={themOf(game)} name={name} gap={game.gap} go={go} />}
      {mine && game.mode === "solo" && !lost && <True code={code} />}
      <Signal />{error}
      <Went buttons={<>
        {mine && !lost && !retry && <Small icon={<Again />} disabled={busy} onClick={() => answer(person, game.from ?? undefined)}>Same again</Small>}
        {mine && !lost && <Small icon={<Else />} onClick={() => go("/")}>Somebody else</Small>}
        {mine && !lost && !made && <Small icon={<Bulb />} onClick={() => go("/who")}>Make up your own</Small>}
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
