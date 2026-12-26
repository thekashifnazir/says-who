import { useEffect, useRef, useState } from "react";
import { saying, type Ending, type GameView, type Mood } from "../shared/game";
import { feels, pauseNote } from "../shared/met";
import { firstSound } from "./listen";
import { HIS_TURN } from "./noises";
import { hush } from "./mumble";
import { heard, speak, useVoice, type Talk } from "./speak";
import { coming } from "./studio/coming";

/** Your partner, out loud. They've their own voice, and their own turn: never over him, and never over the noises. */
const HURRY = 1800; // milliseconds to wait for a recording. It's short, and everybody's waiting

/** Says one of their two lines. Finishes when they do. */
function say(game: GameView, line: number, text: string, mood: Mood) {
  const code = `${game.code} partner`;
  if (game.aside?.line === line) heard(code, game.aside);
  return speak({ code, person: "partner", mode: "solo" }, line, text, mood, line ? 1.5 : 1.1, HURRY);
}
const useAside = (game: GameView) => useEffect(() => { if (game.aside) heard(`${game.code} partner`, game.aside); }, [game.code, game.aside]);

/** "Have you two met?" They ask as soon as they're here. `onAsked` is when they've finished. */
export function useAsking(game: GameView, onAsked?: () => void) {
  const here = game.phase === "introduce", done = useRef(onAsked);
  done.current = onAsked;
  useAside(game);
  useEffect(() => {
    if (!here || !coming.stopped || !game.aside) return; // come back to it later, and it's been asked
    let on = true;
    void say(game, 0, game.aside.text, "warm").then(() => { if (on) done.current?.(); });
    return () => { on = false; };
  }, [here]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** When they can start, in milliseconds from the end of the round: after the gunge has landed, or the door. Everything's quieter while they talk. */
const THEIR_TURN: Record<Ending, number> = { right: 0, wrong: 2900, caught: 2950, silent: 2200 };
const BREATH = 250, LAST_WORD = 300, LOUD = 1.7; // his last words have a brass band to beat
/** The end, one at a time: the noise, then him, then your partner. Says whose turn it is, and `over` once they've both been. */
export function useBothLastWords(game: Talk, live: boolean, his: string, mood: Mood): { turn: "his" | "theirs"; over: boolean } {
  const { ending, quit } = game as Talk & { quit?: unknown }, how = ending?.how ?? "silent", [turn, setTurn] = useState<"his" | "theirs">("his"), [over, setOver] = useState(!live), text = game.aside?.line === 1 ? game.aside.text : "";
  useVoice(game); useAside(game);
  useEffect(() => {
    if (!live) return;
    let on = true;
    const began = performance.now(), wait = (ms: number) => new Promise<void>((yes) => setTimeout(yes, Math.max(0, ms))), till = (ms: number) => wait(ms - (performance.now() - began));
    void (async () => {
      await till(HIS_TURN[how]);
      if (on) await speak(game, how === "caught" ? game.lines.length - 1 : game.lines.length, his, mood, LOUD);
      if (on && text && !quit) {
        await wait(BREATH); await till(THEIR_TURN[how]);
        if (!on) return;
        setTurn("theirs");
        await say(game, 1, text, feels(how));
        await wait(LAST_WORD);
      }
      if (on) setOver(true);
    })();
    // Whatever goes wrong with the sound, the card still comes.
    const late = setTimeout(() => setOver(true), 9000 + saying(his) * 1000);
    return () => { on = false; clearTimeout(late); hush(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { turn, over };
}

/**
 * How long you stood there: from the end of the question to the first key, or the first sound after you pressed the button.
 * Gives back a way to ask for it, in seconds, or nothing if we can't be sure: you'd come back to the page, or looked away from it.
 */
export function usePause(here: boolean, listening: boolean, stirs: number) {
  const asked = useRef(0), began = useRef(0), pressed = useRef(0), keys = useRef(stirs);
  if (!here) asked.current = began.current = 0;
  const start = (at: number) => { if (asked.current && !began.current) began.current = at; };
  useEffect(() => { if (keys.current !== stirs) { keys.current = stirs; start(performance.now()); } }, [stirs]);
  useEffect(() => { if (listening) pressed.current = performance.now(); else if (pressed.current) { start(Math.max(firstSound(), pressed.current)); pressed.current = 0; } }, [listening]);
  useEffect(() => { const away = () => { if (document.hidden) asked.current = 0; }; document.addEventListener("visibilitychange", away); return () => document.removeEventListener("visibilitychange", away); }, []);
  return {
    asked: () => { asked.current = performance.now(); began.current = 0; },
    seconds: () => { if (pressed.current) start(Math.max(firstSound(), pressed.current)); const s = (began.current - asked.current) / 1000; return asked.current && began.current && pauseNote(s) ? s : undefined; },
  };
}
