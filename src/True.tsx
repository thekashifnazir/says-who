import { useMutation, useQuery } from "convex/react";
import { useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import type { GuestSeen, Who } from "../shared/game";
import { STRIP, stripAt } from "../shared/twos";
import { playerKey, read, save } from "./keys";
import { capital, themOf } from "./types";
import "./true.css";

/** How often they've spotted it, kept in this browser. `last` is so looking at a round again doesn't count twice. */
export type Score = { right: number; of: number; last?: string };
export const tally = (had: Score, code: string, right: boolean): Score => (had.last === code ? had : { right: had.right + (right ? 1 : 0), of: had.of + 1, last: code });
function kept(): Score {
  try { const s = JSON.parse(read("spotted") ?? "null") as Score | null; if (typeof s?.right === "number" && typeof s.of === "number") return s; } catch { /* somebody's been fiddling. Start again */ }
  return { right: 0, of: 0 };
}
const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
export const soFar = ({ right, of }: Score) => (right === 0 ? `They’ve fooled you ${times(of)} so far.` : right === of ? (of === 1 ? "That’s one you’ve caught." : `You’ve caught them out every time, and that’s ${of}.`) : `You’ve caught them out ${times(right)} out of ${of}.`);
const curly = (s: string) => s.replace(/(^|[\s(])'/g, "$1‘").replace(/'/g, "’");

/** He, She or They, whoever made the other one up. */
export const fibber = ({ person, they }: { person: Who; they?: GuestSeen["they"] }) => capital(themOf({ person, ...(they ? { guest: { title: "", line: "", they } } : {}) }).he);

/** After the card: one real sentence from the paper, one he's made up, and one tap. */
export function True({ code }: { code: string }) {
  const key = playerKey(), two = useQuery(api.twos.view, { code, key }), choose = useMutation(api.twos.choose);
  const [tapped, setTapped] = useState<0 | 1 | null>(null), [broken, setBroken] = useState(false), box = useRef<HTMLElement>(null);
  if (!two) return null;
  const { told, lines } = two, He = fibber(two), does = He === "They" ? "do" : "does", right = told && told.picked === told.real;
  if (told) save("spotted", JSON.stringify(tally(kept(), code, Boolean(right))));
  const pick = (n: 0 | 1) => {
    if (tapped !== null) return;
    setTapped(n);
    choose({ code, key, pick: n }).catch(() => setTapped(null)); // the signal went, so they can have another go
    box.current?.focus({ preventScroll: true });
  };
  return (
    <section ref={box} className={`true ${told ? "told" : ""}`} tabIndex={-1} aria-labelledby="true-title">
      <h2 id="true-title">One of these is true. {He} made up the other.</h2>
      <div className="two">
        {lines.map((line, i) => {
          const real = told?.real === i;
          return told ? (
            <div key={i} className={real ? "real" : "fib"}>
              <p>{real ? <mark>{curly(line)}</mark> : <s>{curly(line)}</s>}</p>
              <p className="verdict">{real ? <>That one’s true. <a href={told.url} target="_blank" rel="noreferrer">{told.site}</a></> : `${He} made that up. ${He} ${does} that.`}</p>
            </div>
          ) : <button key={i} type="button" aria-pressed={tapped === i} disabled={tapped !== null && tapped !== i} onClick={() => pick(i as 0 | 1)}>{curly(line)}</button>;
        })}
      </div>
      {told?.picture && !broken && (
        <a className="page" href={told.url} target="_blank" rel="noreferrer" aria-label={`The page on ${told.site}, with that line lit up`}>
          <span style={{ height: `${100 / STRIP}%`, top: `${(-100 * stripAt(told.boxes)) / STRIP}%` }}>
            <img src={told.picture} alt="" width={680} height={480} referrerPolicy="no-referrer" onError={() => setBroken(true)} />
            {told.boxes.map((b, i) => <i key={i} style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }} />)}
          </span>
        </a>
      )}
      <p className="score" role="status">{told ? <><b>{right ? "Got it!" : `${He} got you.`}</b> {soFar(kept())}</> : ""}</p>
    </section>
  );
}
