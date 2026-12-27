import { pic } from "./pic";
import { useQuery } from "convex/react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { api } from "../convex/_generated/api";
import type { GameView, PersonId } from "../shared/game";
import { Bulb, Pencil } from "./icons";
import { ideas } from "./ideas";
import { due, STAYS } from "./peek";
import { aboutPaper, themOf, WHO } from "./types";
import "./below.css";

/** The bits of paper round the edges: what you've worked out, today's paper, and what the street's calling them. */

const AT_ONCE = 900, SOON = 1500, WASTED = 1800, NEW = 4500, LATER = 9000; // milliseconds of nothing before we offer: before the first clue in your first rounds, in trouble, after a go that earned nothing, in your first rounds, and after that
type HintProps = { game: GameView & { heard?: string | null }; busy: unknown; waiting: boolean; typing: boolean; green: boolean; onStart: (words: string) => void; /** Says it for them. */ onAsk: (words: string) => void };
/** Hints tapped, by round. */
const used = new Map<string, number>(), BOSS_HINTS = 2;
/** A player who'd have liked the hints never knew they were buttons. So there's a button on them. */
export const Tap = () => <i className="tap" aria-hidden="true">Tap<br />to ask</i>;
/** One idea for what to try, once they're stuck. The idea's the button: it starts the sentence, opens the paper, or shows the next one. `busy` changes with every key and word. */
export function useHint({ game, busy, waiting, typing, green, onStart, onAsk }: HintProps): { want: boolean; ask: () => void; hint: ReactNode } {
  const { goes, clues = [], thinking } = game, [on, setOn] = useState(false), [n, setN] = useState(0), [wasted, setWasted] = useState(false), had = useRef({ goes, clues: clues.length });
  const all = ideas({ ...game, heard: null }), trouble = all.some((i) => i.way === "calm");
  useEffect(() => { setN(0); }, [goes, trouble]);
  useEffect(() => { if (thinking || had.current.goes === goes) return; setWasted(had.current.clues === clues.length); had.current = { goes, clues: clues.length }; }, [thinking, goes, clues.length]);
  // Anything typed or said puts it away, and then the quiet's timed again.
  useEffect(() => {
    setOn(false);
    if (waiting) return;
    const t = setTimeout(() => setOn(true), green && !clues.length ? AT_ONCE : trouble ? SOON : wasted ? WASTED : green ? NEW : LATER);
    return () => clearTimeout(t);
  }, [busy, waiting, trouble, wasted, green, goes, clues.length]);
  const { way, idea, such, start, ask: whole } = all[n % all.length]!;
  // The boss only stands for two. After that it's your own wits.
  const spent = game.person === "boss" && way !== "calm" && (used.get(game.code) ?? 0) >= BOSS_HINTS;
  const tap = () => { if (way !== "calm") used.set(game.code, (used.get(game.code) ?? 0) + 1); if (whole) onAsk(whole); else if (typing) onStart(start); else setN(n + 1); };
  return { want: on && !waiting && !game.heard && !spent, ask: () => { setOn(true); }, hint: <button key={idea} type="button" className={`idea pop ${way}`} onMouseDown={(e) => { if (typing) e.preventDefault(); }} onClick={tap}><i className="bulb" aria-hidden="true"><Bulb /></i>{whole ? <><em>{way === "calm" ? idea.split(". ")[0] + ". Say:" : wasted && goes > 0 ? `Nice chat, but it won’t get ${themOf(game).his} name. Try:` : game.person === "boss" ? (used.get(game.code) ? "Last hint! Say it, or tap it:" : "First of two hints. Say it, or tap it:") : "Say it, or tap it:"}</em><b>“{whole}”</b><Tap /></> : <><b>{idea}</b> <span>{typing && <Pencil />}{such}</span></>}</button> };
}

/** "Starts with K" says nothing new once there's "Starts with Ke". */
export const neat = (clues: string[]) => clues.filter((c) => !/^Starts with/.test(c) || !clues.some((d) => d !== c && d.startsWith(c)));

/** What you've worked out so far. Each new clue lands with a pop. `heard` is a name they let slip: you still have to decide it's theirs. */
export function Notepad({ clues, heard, big = false }: { clues: string[]; heard?: string | null; big?: boolean }) {
  return (
    <div className={`notepad ${big ? "big" : ""}`} role="status" aria-label="Your notes">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z" /></svg>
      {clues.length || heard ? <ul>{neat(clues).map((c) => <li key={c}>{c}</li>)}{heard && <li key="heard" className="guess">{heard}?</li>}</ul> : <span className="none">No clues yet</span>}
    </div>
  );
}

type Story = NonNullable<GameView["paper"]>;
const safe = (url?: string) => (url && /^https:\/\//.test(url) ? url : undefined);
const Read = ({ story }: { story: Story }) => (safe(story.url) ? <a href={safe(story.url)} target="_blank" rel="noreferrer">Read it on {story.site}</a> : <span>From {story.site}</span>);
/** Somebody else's picture, so it may not load. Then it's just not there. */
function Picture({ story }: { story: Story }) {
  const [broken, setBroken] = useState(false), src = safe(story.picture);
  return src && !broken ? <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} /> : null;
}

/** The name's ours and the news isn't, so where it came from is always underneath. */
const Masthead = () => <div className="masthead"><h2>The Firecrawl Times</h2><p>Real news, found by Firecrawl</p></div>;

/** Which games have had it, so going back to the chat or a refresh of the screen doesn't start it off again. */
const shows = new Set<string>();
type PeekProps = { game: GameView; /** Nothing else is where it goes, and nothing's just turned up. */ free: () => boolean; talking: boolean; busy: unknown; waiting: boolean; green: boolean; /** Where it lives afterwards. */ button: RefObject<HTMLButtonElement | null>; onCome: (here: boolean) => void; onOpen: () => void };
/**
 * The paper puts its head round the door, once, so there's something to chat about. Then it folds itself up into the menu, so
 * you know where it lives. It never takes the focus, and it never comes while you're in the middle of something.
 */
export function Peek({ game, free, talking, busy, waiting, green, button, onCome, onOpen }: PeekProps) {
  const { code, paper, suspicion, lines, goes } = game, [here, setHere] = useState(false), card = useRef<HTMLDivElement>(null), held = useRef(false);
  const began = useRef(Date.now()), heard = useRef(0), typed = useRef(0), first = useRef(true);
  useEffect(() => { heard.current = Date.now(); }, [talking, waiting, lines.length]);
  useEffect(() => { if (first.current) first.current = false; else typed.current = Date.now(); }, [busy]);
  const state = useRef({ off: false, suspicion, lines, paper, free, goes }); state.current = { off: talking || waiting, suspicion, lines, paper, free, goes };
  const fold = () => {
    const el = card.current, to = button.current, done = () => { if (el?.contains(document.activeElement)) to?.focus({ preventScroll: true }); setHere(false); };
    if (!el || !to || matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
    const a = el.getBoundingClientRect(), b = to.getBoundingClientRect();
    el.animate([{ transform: "none" }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px, ${b.top + b.height / 2 - a.top - a.height / 2}px) scale(0.15)`, opacity: 0.3 }], { duration: 420, easing: "ease-in", fill: "forwards" }).onfinish = () => {
      done(); to.animate([{ transform: "none" }, { transform: "scale(1.15) rotate(-3deg)" }, { transform: "none" }], 300);
    };
  };
  useEffect(() => {
    if (!paper || here) return;
    const look = setInterval(() => {
      const { off, suspicion, lines, paper, free, goes } = state.current, now = Date.now();
      if (off || !paper || !free() || document.documentElement.dataset.room === "tiny" || document.querySelector("dialog[open]")) return;
      const said = (who: "you" | "them") => lines.some((l) => l.who === who && aboutPaper(l.text, paper.text));
      if (due(shows.has(code), { since: now - began.current, quiet: now - heard.current, typed: now - typed.current, eyebrows: suspicion, mentioned: said("them"), chatted: said("you"), shy: green && goes === 0 })) { shows.add(code); setHere(true); }
    }, 300);
    return () => clearInterval(look);
  }, [code, paper, here, green]);
  // Seven seconds, not counting while somebody's pointing at it or has tabbed to it.
  useEffect(() => {
    onCome(here);
    if (!here) return;
    let left = STAYS;
    const tick = setInterval(() => { if (!held.current && (left -= 250) <= 0) { clearInterval(tick); fold(); } }, 250);
    return () => { clearInterval(tick); held.current = false; };
  }, [here]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (waiting) setHere(false); }, [waiting]); // you've got going without it
  if (!paper) return null;
  const why = suspicion > 0 ? `Chat about this. It calms ${themOf(game).him} down.` : "Something to chat about";
  const keep = (e: { preventDefault: () => void }) => e.preventDefault(); // or a phone would put its keyboard away
  return (
    <>
      <p className="sr" role="status">{here ? `The Firecrawl Times. ${paper.text} ${why}.`.replace("..", ".") : ""}</p>
      {here && (
        <div ref={card} className={`peek ${suspicion > 0 ? "calm" : "news"}`} onPointerEnter={(e) => { held.current = e.pointerType === "mouse"; }} onPointerLeave={() => { held.current = false; }} onFocus={() => { held.current = true; }} onBlur={() => { held.current = false; }} onKeyDown={(e) => { if (e.key === "Escape") fold(); }}>
          <button type="button" className="open" aria-label={`Read The Firecrawl Times. ${why}`} onClick={() => { setHere(false); onOpen(); }}>
            <Picture story={paper} /><span><b>The Firecrawl Times</b><q>{paper.text}</q><em>{why}</em></span>
          </button>
          <button type="button" className="shut" aria-label="Fold the paper up" onMouseDown={keep} onClick={fold}>×</button>
        </div>
      )}
    </>
  );
}

/** Something that opens over the door, from the menu. It's only there while it's open. */
export function Sheet({ className, label, onClose, children, foot }: { className: string; label: string; onClose: () => void; children: ReactNode; /** Buttons to go before the way back. They're given a way to shut it. */ foot?: (shut: () => void) => ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { box.current?.showModal(); box.current!.scrollTop = 0; }, []);
  return (
    <dialog ref={box} className={className} aria-label={label} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div>{children}{foot?.(() => box.current?.close())}<button type="button" className={`btn ${foot ? "" : "main"}`} onClick={() => box.current?.close()}>Back to the door</button></div>
    </dialog>
  );
}
/** Today's true story. */
export const Paper = ({ story, he, onClose, onAsk, onTurn, busy }: { story: Story; he: string; onClose: () => void; /** Says it for them. */ onAsk: () => void; /** Another story, if there can be one. */ onTurn?: () => void; busy: boolean }) => (
  <Sheet className="paper" label="The Firecrawl Times, today’s paper" onClose={onClose} foot={(shut) => <>
    <button type="button" className="btn main" disabled={busy} onClick={() => { shut(); onAsk(); }}>{he === "he" ? "Ask him about it" : "Ask her about it"}</button>
    {onTurn && <button type="button" className="btn" disabled={busy} onClick={onTurn}>Another story</button>}
  </>}>
    <Masthead />
    <Picture story={story} />
    <p className="story">{story.text}</p>
    <p className="from"><Read story={story} /></p>
    <p className="hint">Chat about it and {he}’ll calm down.</p>
  </Sheet>
);

/** That story was real, once it's over. */
export const Real = ({ story }: { story: Story }) => (
  <div className="paper real"><div><Masthead /><h3>That story was real</h3><Picture story={story} /><p className="story">{story.text}</p><p className="from"><Read story={story} /></p></div></div>
);

const londonDay = (at: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
/** The board shows the last day anybody played, and that isn't always today. */
const when = (day: string) => (!day || day >= londonDay(Date.now()) ? "Today" : day === londonDay(Date.now() - 86_400_000) ? "Yesterday" : "Last time");

/** How people say a name when they're not sure of it. The favourite's always shouted, and long names get no umming. */
const BLURT = [["", "!"], ["", "?"], ["Er… ", ""], ["", "!"], ["Um, ", "?"], ["", "…"]] as const;
const blurt = (name: string, i: number) => { const [um, end] = BLURT[i % BLURT.length]!; return `${name.length > 7 ? "" : um}${name}${name.length > 7 ? end || "?" : end}`; };

/** Every bubble's tail points at whoever's being shouted at, wherever the bubbles have wrapped to. */
function aim(crowd: HTMLElement) {
  const them = crowd.querySelector("img")!, x = them.offsetLeft + them.offsetWidth / 2, y = them.offsetTop + them.offsetHeight * 0.45;
  for (const li of crowd.querySelectorAll("li")) {
    const w = li.offsetWidth / 2, h = li.offsetHeight / 2, dx = x - li.offsetLeft - w, dy = y - li.offsetTop - h, side = Math.abs(dx) * h > Math.abs(dy) * w * 1.6, flat = Math.max(0, w - h * 0.8);
    const fx = side ? Math.sign(dx) * w : Math.max(-flat, Math.min(flat, (dx * h) / Math.abs(dy || 1))), fy = side ? Math.max(-h / 4, Math.min(h / 4, (dy * w) / Math.abs(dx || 1))) : Math.sign(dy) * h;
    li.style.setProperty("--tx", `${w + fx}px`); li.style.setProperty("--ty", `${h + fy}px`);
    const turn = (Math.atan2(-(dx - fx), dy - fy) * 180) / Math.PI, from = side ? -Math.sign(dx) * 90 : dy < 0 ? 180 : 0;
    li.style.setProperty("--aim", `${from + Math.max(-38, Math.min(38, ((turn - from + 540) % 360) - 180))}deg`);
  }
}

/** What everybody's called them today, live: a crowd, all blurting it out at once. The more often, the bigger. */
export function Street({ person, but, small = false, children }: { person: PersonId; but?: string | null; small?: boolean; /** A switch, under the heading. */ children?: ReactNode }) {
  const street = useQuery(api.games.street, { person });
  const crowd = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(false), ready = Boolean(street);
  useEffect(() => {
    const el = crowd.current;
    if (!el) return;
    const size = new ResizeObserver(() => aim(el)), view = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { setSeen(true); view.disconnect(); } }, { threshold: 0.3 });
    size.observe(el); view.observe(el);
    void document.fonts.ready.then(() => aim(el));
    return () => { size.disconnect(); view.disconnect(); };
  }, [ready]);
  useLayoutEffect(() => { if (crowd.current) aim(crowd.current); });
  if (!street) return children ? <section className="street crowd" data-who={person}><h2>…</h2>{children}</section> : null;
  const { he, title } = WHO[person], He = he === "he" ? "He" : "She";
  const names = street.names.filter((n) => n.name.toLowerCase() !== but?.toLowerCase() || n.count > 1).slice(0, small ? 6 : 14);
  const day = when(street.day), most = Math.max(1, ...names.map((n) => n.count)), glum = names.length > 0;
  return (
    <section data-who={person} className={`street crowd ${seen ? "seen" : ""}`} aria-label={`What ${he}’s been called`}>
      <h2>{day === "Today" ? `Today ${he}’s ${but ? "also " : ""}been called` : `${day} ${he} was called`}</h2>
      {children}
      <div ref={crowd} className="shouts">
        {names.length ? (
          <ul>{names.map(({ name, count }, i) => (
            <li key={name} style={{ "--i": i, zIndex: names.length - i, "--size": `${1 + 0.75 * Math.sqrt((count - 1) / Math.max(1, most - 1))}rem` } as CSSProperties}>
              <svg viewBox="0 0 24 26" aria-hidden="true"><path d="M3 0Q6 14 12 23Q19 13 21 0" /></svg>
              <b key={count}>{blurt(name, i)}</b>{count > 1 && <small>{count} times</small>}
            </li>
          ))}</ul>
        ) : <p className="hush">{but ? "Nothing else. Yet." : `Nothing yet. ${He}’s hopeful.`}</p>}
        <img src={pic(`/street/${person}-${glum ? "unimpressed" : "hopeful"}.webp`)} alt={glum ? `${title}, one eyebrow up, not impressed by any of them.` : `${title}, smiling, still hoping somebody knows.`} width="300" height="380" loading="lazy" />
      </div>
      {street.played > 0 && <p className="tally">{street.right * 4 >= street.played ? `${street.right} right out of ${street.played === 1 ? "one go" : `${street.played} goes`}` : street.played === 1 ? "One go so far" : `${street.played} goes so far`}</p>}
    </section>
  );
}
