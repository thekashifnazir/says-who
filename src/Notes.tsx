import { pic } from "./pic";
import { useQuery } from "convex/react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref, type RefObject } from "react";
import { api } from "../convex/_generated/api";
import type { GameView, PersonId } from "../shared/game";
import { Bulb, Pencil } from "./icons";
import { ideas } from "./ideas";
import { due, FRESH, showing, STAYS, type Shown } from "./peek";
import { read, save } from "./keys";
import { aboutPaper, WHO } from "./types";
import "./below.css";

/** The bits of paper round the edges: what you've worked out, today's paper, and what the street's calling them. */

const FIRST = 6000, LATER = 11000; // milliseconds of nothing before we offer: the first game at a door, and after that
/**
 * One idea for what to try, and "Give me a hint" for the next one. It's there all through your first game with each of them, except
 * while you're getting on with it. After that it waits till you're stuck, or in trouble. `busy` changes with every key and word.
 */
export function Ideas({ game, busy, waiting, typing, onStart, onPaper, onCalm, onGot, hold, children }: { /** The paper's got the floor. */ hold: boolean; game: GameView & { heard?: string | null }; busy: unknown; waiting: boolean; typing: boolean; onStart: (words: string) => void; onPaper: () => boolean; onCalm: (on: boolean) => void; /** They've got the name, and they're going for it. */ onGot: () => void; children?: ReactNode }) {
  const { code, person, goes } = game, key = `first ${person}`, first = useState(() => { const was = read(key); if (!was) save(key, code); return !was || was === code; })[0];
  const [on, setOn] = useState(first), [asked, setAsked] = useState(false), [n, setN] = useState(0), begun = useRef(false), all = ideas(game), trouble = all.some((i) => i.way === "calm");
  useEffect(() => { setN(0); }, [goes, trouble, game.heard]);
  // Anything typed or said puts it away, and then the quiet's timed again.
  useEffect(() => {
    if (begun.current) { setOn(false); setAsked(false); } else begun.current = true;
    if (waiting) return;
    const t = setTimeout(() => setOn(true), first ? FIRST : trouble ? 1500 : LATER);
    return () => clearTimeout(t);
  }, [busy, waiting, trouble, first]);
  const { way, idea, such, start } = all[n % all.length]!, shown = (way === "got" || asked || (on && !hold)) && !waiting, starts = typing || (way === "calm" && Boolean(game.paper)), words = <><b>{idea}</b> <span>{typing && way !== "got" && <Pencil />}{such}</span></>;
  useEffect(() => { onCalm(shown && way === "calm"); }, [shown, way]); // eslint-disable-line react-hooks/exhaustive-deps
  const tap = () => { if (way === "got") return onGot(); if (way === "calm" && onPaper()) return; if (typing) onStart(start); };
  return (
    <div className="ideas">
      <div className="now" aria-live="polite">{!shown ? children : way === "got" || starts ? <button key={idea} type="button" className={`idea ${way}`} onClick={tap}>{words}</button> : <div key={idea} className="idea">{words}</div>}</div>
      <button type="button" className="chip hint" onMouseDown={(e) => e.preventDefault()} onClick={() => { if (shown) setN(n + 1); else { setOn(true); setAsked(true); } }}><Bulb /><span>{"Give\u00a0me a\u00a0hint"}</span></button>
    </div>
  );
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

/** What's been shown, by game, so going back to the chat or a refresh of the screen doesn't start it off again. */
const shows = new Map<string, Shown>();
type PeekProps = { game: GameView; /** Not the time for it: they're introducing somebody. */ away: boolean; talking: boolean; busy: unknown; waiting: boolean; button: RefObject<HTMLButtonElement | null>; /** True while it's on its way or out, so the hint can wait its turn. */ onCome: (coming: boolean) => void };
/**
 * The paper puts its head round the door, so there's something to chat about, then folds itself up into its button so you
 * know where it lives. It never takes the focus, and it never comes while you're in the middle of something.
 */
export function Peek({ game, away, talking, busy, waiting, button, onCome }: PeekProps) {
  const { code, person, paper, suspicion, lines } = game, [what, setWhat] = useState<"news" | "calm" | null>(null), card = useRef<HTMLDivElement>(null), held = useRef(false);
  const began = useRef(Date.now()), heard = useRef(0), typed = useRef(0), first = useRef(true);
  useEffect(() => { heard.current = Date.now(); }, [talking, waiting, lines.length]);
  useEffect(() => { if (first.current) first.current = false; else typed.current = Date.now(); }, [busy]);
  const state = useRef({ off: false, suspicion, lines, paper }); state.current = { off: away || talking || waiting, suspicion, lines, paper };
  const fold = () => {
    const el = card.current, to = button.current, done = () => { if (el?.contains(document.activeElement)) to?.focus({ preventScroll: true }); setWhat(null); };
    if (!el || !to || matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
    const a = el.getBoundingClientRect(), b = to.getBoundingClientRect();
    el.animate([{ transform: "none" }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px, ${b.top + b.height / 2 - a.top - a.height / 2}px) scale(0.15)`, opacity: 0.3 }], { duration: 420, easing: "ease-in", fill: "forwards" }).onfinish = () => {
      done(); to.animate([{ transform: "none" }, { transform: "scale(1.15) rotate(-3deg)" }, { transform: "none" }], 300);
    };
  };
  useEffect(() => {
    if (!paper || what || away) return;
    const look = setInterval(() => {
      const { off, suspicion, lines, paper } = state.current, now = Date.now(), shown = shows.get(code) ?? FRESH;
      if (off || !paper || document.documentElement.dataset.room === "tiny" || document.querySelector("dialog[open]")) return;
      const said = (who: "you" | "them") => lines.some((l) => l.who === who && aboutPaper(l.text, paper.text));
      const next = due(shown, { since: now - began.current, quiet: now - heard.current, typed: now - typed.current, eyebrows: suspicion, mentioned: said("them"), chatted: said("you") });
      if (next) { shows.set(code, showing(shown, next, suspicion)); setWhat(next); }
    }, 300);
    return () => clearInterval(look);
  }, [code, paper, what, away]);
  // Seven seconds, not counting while somebody's pointing at it or has tabbed to it.
  useEffect(() => {
    if (!what) return;
    let left = STAYS;
    const tick = setInterval(() => { if (!held.current && (left -= 250) <= 0) { clearInterval(tick); fold(); } }, 250);
    return () => { clearInterval(tick); held.current = false; };
  }, [what]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (away) setWhat(null); }, [away]);
  // The hint waits for it, but not for ever, and not once you've got going without it.
  const goes = game.goes > 0, [late, setLate] = useState(false), coming = Boolean(paper) && (what !== null || (!late && !goes && !shows.get(code)?.first));
  useEffect(() => { const t = setTimeout(() => setLate(true), 14_000); return () => clearTimeout(t); }, []);
  useEffect(() => { onCome(coming); }, [coming]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!paper) return null;
  const why = what === "calm" ? `Chat about this. It calms ${WHO[person].he === "he" ? "him" : "her"} down.` : "Something to chat about";
  const keep = (e: { preventDefault: () => void }) => e.preventDefault(); // or a phone would put its keyboard away
  return (
    <>
      <p className="sr" role="status">{what ? `The Firecrawl Times. ${paper.text} ${why}.`.replace("..", ".") : ""}</p>
      {what && !away && (
        <div ref={card} className={`peek ${what}`} onPointerEnter={(e) => { held.current = e.pointerType === "mouse"; }} onPointerLeave={() => { held.current = false; }} onFocus={() => { held.current = true; }} onBlur={() => { held.current = false; }} onKeyDown={(e) => { if (e.key === "Escape") fold(); }}>
          <button type="button" className="open" aria-label={`Read The Firecrawl Times. ${why}`} onClick={() => { setWhat(null); button.current?.click(); }}>
            <Picture story={paper} /><span><b>The Firecrawl Times</b><q>{paper.text}</q><em>{why}</em></span>
          </button>
          <button type="button" className="shut" aria-label="Fold the paper up" onMouseDown={keep} onClick={fold}>×</button>
        </div>
      )}
    </>
  );
}

/** Folded up by the door. Tap it to read today's true story. */
export function Paper({ story, person, wave, onRead, button }: { story: Story; person: PersonId; wave: boolean; onRead: (open: boolean) => void; button?: Ref<HTMLButtonElement> }) {
  const box = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button ref={button} type="button" className={`folded ${wave ? "wave" : ""}`} onClick={() => { box.current?.showModal(); box.current!.scrollTop = 0; onRead(true); }}>
        <svg viewBox="0 0 32 26" aria-hidden="true"><path d="M2 5l5-3h23v21H5q-3 0-3-3z" /><path className="fold" d="M7 2v18q0 3-2 3" /><path d="M11 7h15M11 12h6M11 16h6M21 12h5v5h-5z" /></svg><span>The Firecrawl <br />Times</span>
      </button>
      <dialog ref={box} className="paper" aria-label="The Firecrawl Times, today’s paper" onClose={() => onRead(false)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div>
          <Masthead />
          <Picture story={story} />
          <p className="story">{story.text}</p>
          <p className="from"><Read story={story} /></p>
          <p className="hint">Chat about it and {WHO[person].he}’ll calm down.</p>
          <button type="button" className="btn main" onClick={() => box.current?.close()}>Back to the door</button>
        </div>
      </dialog>
    </>
  );
}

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
