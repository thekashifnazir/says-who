import { useMutation } from "convex/react";
import { useEffect, useRef } from "react";
import { api } from "../convex/_generated/api";
import { LAST, MID_WORD, type GameView } from "../shared/game";
import { playerKey } from "./keys";
import "./naming.css";

/** Working out who he is, with everything you've found out right where you say it. Only what's already on your notepad. */

/** "Starts with M" is a few small words and one big one. */
export function split(clue: string): [small: string, big: string, after: string] {
  const lead = /^(Starts with|Ends with|Sounds a bit like) (.+)$/.exec(clue);
  if (lead) return [lead[1]!.replace("a bit ", ""), lead[2]!, ""];
  const count = /^(\S+) (letters?|syllables?|vowels?)$/.exec(clue);
  return count ? ["", count[1]!, count[2]!] : ["", clue, ""];
}

export function Pad({ clues, heard }: { clues: string[]; heard?: string | null }) {
  if (!clues.length && !heard) return null;
  const parts = clues.filter((c) => !clues.some((d) => d !== c && d.startsWith(c))).map(split); // "Starts with Dou" says everything "Starts with D" did
  return (
    <ul className={`clue-pad n${Math.min(4, parts.length + (heard ? 1 : 0))}`} aria-label="Your clues">
      {parts.map(([small, big, after]) => <li key={small + big + after} className={big.length > 7 ? "long" : ""}>{small && <>{small} </>}<b>{big}</b>{after && <> {after}</>}</li>)}
      {heard && <li className={heard.length > 7 ? "long" : ""}>You heard <b>{heard}?</b></li>}
    </ul>
  );
}

/** Nothing for most of it. Then everybody's looking at you. */
export const Counting = ({ left, grace }: { left: number; grace?: boolean }) => (left > LAST ? null : <b className="counting" key={left} aria-hidden="true">{grace ? "Go on…" : left}</b>);

const RECENT = 3000; // milliseconds since the last key
/**
 * Tells the server if you're halfway through saying it as the time runs out, so it can give you a moment more. Gives back what the
 * box should go by: it sends whatever's there just before the end, but not while you're still going, till you've had your moment.
 */
export function useStillGoing(game: GameView, left: number, listening: boolean, stirs: number): number | undefined {
  const tell = useMutation(api.games.stillGoing), stirred = useRef(-RECENT), sent = useRef(0), count = useRef(stirs);
  if (count.current !== stirs) { count.current = stirs; stirred.current = performance.now(); }
  const here = game.phase === "introduce" && game.role === "you", going = listening || performance.now() - stirred.current < RECENT, { code, grace } = game;
  useEffect(() => {
    if (!here || grace || left > 4 || !going || performance.now() - sent.current < 700) return;
    sent.current = performance.now();
    void tell({ code, key: playerKey() }).catch(() => {}); // then it just ends when it ends
  }, [here, grace, left, going, stirs]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!here) return undefined;
  if (going && !grace) return MID_WORD;
  return grace && listening && left <= 2 ? 1 : left; // it takes a moment to turn the last of what you said into words
}
