import { useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import type { GameView, PersonId } from "../shared/game";
import { WHO } from "./types";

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
export function useTip({ paper, suspicion, person }: GameView): string | undefined {
  const [on, setOn] = useState(false), told = useRef(false), due = Boolean(paper) && suspicion > 0;
  useEffect(() => {
    if (!due || told.current) return;
    told.current = true;
    setOn(true);
    setTimeout(() => setOn(false), 7000);
  }, [due]);
  return on ? `Chat about the paper. ${WHO[person].he === "he" ? "He" : "She"}’ll calm down.` : undefined;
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

/** What everybody's called them today, live. The more often, the bigger. */
export function Street({ person, but, small = false }: { person: PersonId; but?: string | null; small?: boolean }) {
  const street = useQuery(api.games.street, { person });
  if (!street) return null;
  const { he } = WHO[person], He = he === "he" ? "He" : "She";
  const names = street.names.filter((n) => n.name.toLowerCase() !== but?.toLowerCase() || n.count > 1).slice(0, small ? 6 : 14);
  const day = when(street.day), most = Math.max(1, ...names.map((n) => n.count));
  return (
    <section className={`street ${small ? "small" : ""}`} aria-label={`What ${he}’s been called`}>
      <h2>{day === "Today" ? `Today ${he}’s ${but ? "also " : ""}been called` : `${day} ${he} was called`}</h2>
      {names.length ? (
        <ul>{names.map(({ name, count }) => <li key={name} style={{ fontSize: `${(small ? 1 : 1.05) + (small ? 0.7 : 1.5) * Math.sqrt((count - 1) / Math.max(1, most - 1))}rem` }}><b key={count}>{name}</b>{count > 1 && <small>{count} times</small>}</li>)}</ul>
      ) : <p>{but ? "Nothing else yet." : `Nothing yet. ${He}’s hopeful.`}</p>}
      {street.played > 0 && <p className="tally">{street.right ? `${street.right} out of ${street.played} got it right` : "Nobody’s got it right yet"}</p>}
    </section>
  );
}
