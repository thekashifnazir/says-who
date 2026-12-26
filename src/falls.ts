import { useMutation } from "convex/react";
import { useEffect, useRef } from "react";
import { api } from "../convex/_generated/api";
import type { GameView } from "../shared/game";
import { knownNames, nameIn } from "../shared/names";
import { NAMES_TO_LISTEN_FOR } from "./ears";
import { playerKey } from "./keys";

/**
 * "This is Barry..." The live words get here before you've let go, so he hears it as you say it, and his face goes. The phone only
 * says what it's heard. Whether that's his name is for the server, and all that comes back is warm or cold, once a round.
 */
const COMMON = new Set(NAMES_TO_LISTEN_FOR.map((n) => n.toLowerCase()));
const SETTLES = 160, UNSURE = 450; // milliseconds without the name changing. "Carl" might be on its way to being "Caroline"

/** How long to give a name in the live words before believing it. Null if there isn't one yet. */
export function settling(words: string): { name: string; ms: number } | null {
  const name = nameIn(words);
  if (!name) return null;
  const sure = knownNames(name).length > 0 || COMMON.has(name.toLowerCase()), on = words.slice(words.toLowerCase().lastIndexOf(name.toLowerCase()) + name.length);
  if (!sure && !/^\p{Lu}/u.test(words.match(new RegExp(name, "i"))?.[0] ?? "")) return null; // "This is my lovely", and there's more to come
  return { name, ms: /\p{L}|[.,!?…]/u.test(on) ? 0 : sure ? SETTLES : UNSURE }; // they've gone on to the next word, so that one's finished
}

/** What they started with, by game, for the clip. It stays on this phone. */
export const begun = new Map<string, string>();
/** An ordinary name that's fit to be written on something they'll share, or nothing. */
export const fitToShow = (words: string) => { const name = nameIn(words); return knownNames(name).length || COMMON.has(name.toLowerCase()) ? name : ""; };

/** Give it the live words as they change. */
export function useHisFace(game: GameView, on: boolean): (words: string) => void {
  const tell = useMutation(api.games.started), { code } = game, asked = useRef(""), name = useRef(""), timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (words) => {
    const now = on && !game.fell && asked.current !== code ? settling(words) : null;
    if (now?.name === name.current && now?.ms) return; // still settling
    clearTimeout(timer.current); name.current = now?.name ?? "";
    if (now) timer.current = window.setTimeout(() => {
      asked.current = code; begun.set(code, words);
      void tell({ code, key: playerKey(), words }).catch(() => {}); // then it ends the way it always did
    }, now.ms);
  };
}
