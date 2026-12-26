import { pic } from "./pic";
import { useQuery } from "convex/react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { api } from "../convex/_generated/api";
import type { GameView, PersonId } from "../shared/game";
import { WHO } from "./types";
import "./below.css";

/** The bits of paper round the edges: what you've worked out, today's paper, and what the street's calling them. */

/** What sort of thing to ask, till you've had a go. */
export function Nudge({ person }: { person: PersonId }) {
  const [n, setN] = useState(0), { ask } = WHO[person];
  useEffect(() => { const t = setInterval(() => setN((i) => i + 1), 3500); return () => clearInterval(t); }, []);
  return <p className="nudge">Say anything. <b key={n}>{ask[n % ask.length]}.</b></p>;
}

/** What you've worked out so far. Each new clue lands with a pop. `heard` is a name they let slip: you still have to decide it's theirs. `tip` borrows the page for a few seconds. */
export function Notepad({ clues, heard, big = false, tip }: { clues: string[]; heard?: string | null; big?: boolean; tip?: string }) {
  return (
    <div className={`notepad ${big ? "big" : ""}`} role="status" aria-label="Your notes">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z" /></svg>
      {tip ? <span className="tip">{tip}</span> : clues.length || heard ? <ul>{clues.map((c) => <li key={c}>{c}</li>)}{heard && <li key="heard" className="guess">{heard}?</li>}</ul> : <span className="none">No clues yet</span>}
    </div>
  );
}

/** Once a game, the first time an eyebrow goes up. Null the rest of the time. */
export function useTip({ paper, suspicion, person, wondering = false }: GameView): string | undefined {
  const [on, setOn] = useState(false), told = useRef(false), due = Boolean(paper) && suspicion > 0;
  useEffect(() => {
    if (!due || told.current) return;
    told.current = true;
    setOn(true);
    setTimeout(() => setOn(false), 7000);
  }, [due]);
  // And each time they start to wonder why you keep asking.
  const [odd, setOdd] = useState(false);
  useEffect(() => { setOdd(wondering); if (!wondering) return; const id = setTimeout(() => setOdd(false), 5000); return () => clearTimeout(id); }, [wondering]);
  const They = WHO[person].he === "he" ? "He" : "She";
  return odd ? `${They}’s wondering. Chat about ${paper ? "the paper" : `${WHO[person].his} day`}.` : on ? `Chat about the paper. ${They}’ll calm down.` : undefined;
}

type Story = NonNullable<GameView["paper"]>;
const safe = (url?: string) => (url && /^https:\/\//.test(url) ? url : undefined);
const Read = ({ story }: { story: Story }) => (safe(story.url) ? <a href={safe(story.url)} target="_blank" rel="noreferrer">Read it on {story.site}</a> : <span>From {story.site}</span>);
/** Somebody else's picture, so it may not load. Then it's just not there. */
function Picture({ story }: { story: Story }) {
  const [broken, setBroken] = useState(false), src = safe(story.picture);
  return src && !broken ? <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} /> : null;
}

/** Folded up by the door. Tap it to read today's true story. */
export function Paper({ story, person, wave, onRead }: { story: Story; person: PersonId; wave: boolean; onRead: (open: boolean) => void }) {
  const box = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={`folded ${wave ? "wave" : ""}`} onClick={() => { box.current?.showModal(); onRead(true); }}>
        <svg viewBox="0 0 32 26" aria-hidden="true"><path d="M2 5l5-3h23v21H5q-3 0-3-3z" /><path className="fold" d="M7 2v18q0 3-2 3" /><path d="M11 7h15M11 12h6M11 16h6M21 12h5v5h-5z" /></svg><span>Today’s paper</span>
      </button>
      <dialog ref={box} className="paper" aria-label="Today’s paper" onClose={() => onRead(false)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div>
          <h2>Today’s paper</h2>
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
  <div className="paper real"><div><h2>That story was real</h2><Picture story={story} /><p className="story">{story.text}</p><p className="from"><Read story={story} /></p></div></div>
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
export function Street({ person, but, small = false }: { person: PersonId; but?: string | null; small?: boolean }) {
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
  if (!street) return null;
  const { he, title } = WHO[person], He = he === "he" ? "He" : "She";
  const names = street.names.filter((n) => n.name.toLowerCase() !== but?.toLowerCase() || n.count > 1).slice(0, small ? 6 : 14);
  const day = when(street.day), most = Math.max(1, ...names.map((n) => n.count)), glum = names.length > 0;
  return (
    <section className={`street crowd ${seen ? "seen" : ""}`} aria-label={`What ${he}’s been called`}>
      <h2>{day === "Today" ? `Today ${he}’s ${but ? "also " : ""}been called` : `${day} ${he} was called`}</h2>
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
      {street.played > 0 && <p className="tally">{street.right * 4 >= street.played ? `${street.right} out of ${street.played} got it right` : street.played === 1 ? "One person’s had a go" : `${street.played} people have had a go`}</p>}
    </section>
  );
}
