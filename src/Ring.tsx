import type { PersonId } from "../shared/game";
import { QUOTING } from "../shared/asked";
import { pic } from "./pic";
import { WHO } from "./types";
import "./ring.css";

export type Rang = { to: PersonId; says: string; quote?: string | null } | null;
const curly = (s: string) => s.replace(/'/g, "’");

/** Whoever you've just left, on the phone to whoever's next, about you. It's true, too: the next one brings it up. */
export const Ring = ({ from, rang: { to, says, quote }, good }: { from: PersonId; rang: NonNullable<Rang>; good: boolean }) => (
  <section className="ring">
    <svg viewBox="0 0 48 48" aria-hidden="true"><path className="on" d="M9 15q15-11 30 0l1 6q-5 3-9 0l-1-4q-6-2-12 0l-1 4q-4 3-9 0z" /><path d="M14 40q-3 0-3-4 1-8 8-12h10q7 4 8 12 0 4-3 4z" /><circle cx="24" cy="32" r="5" /><path className="ding" d="M3 8l3 3M45 8l-3 3M24 1v4" /></svg>
    <p><b>{WHO[from].the.replace(/^./, (c) => c.toUpperCase())}’s ringing {WHO[to].the}</b><q>{curly(says)}{quote && <> {QUOTING[from]} ‘{quote}’</>}</q></p>
    <i data-who={to} style={{ backgroundImage: `url(${pic(`/street/${to}-${good ? "hopeful" : "unimpressed"}.webp`)})` }} role="img" aria-label={good ? `${WHO[to].title}, impressed.` : `${WHO[to].title}, one eyebrow up.`} />
  </section>
);
