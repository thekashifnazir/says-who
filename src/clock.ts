import { useEffect, useRef, useState } from "react";
import { along } from "../shared/arrival";
import { LAST, NAME_SECONDS, SECONDS, type GameView } from "../shared/game";
import { fresh } from "./keys";
import { coming } from "./studio/coming";
import { WHO } from "./types";

/** How long the banner's up, in seconds. */
const NEWS = 3.5;
/** Any less than this is only the signal being slow, in milliseconds. */
const WRONG = 3000;

/**
 * How far out this phone's clock is, in milliseconds: they can be minutes wrong. The server says when it set its own, so if we saw
 * that happen, we know. News can only ever arrive late, from a slow signal or a phone that was asleep, so the best guess is the
 * biggest one so far.
 */
export function clockCheck() {
  let best: number | null = null;
  return { saw(setAt: number, now: number) { best = Math.max(best ?? -Infinity, setAt - now); }, get out() { return best !== null && Math.abs(best) > WRONG ? best : 0; } };
}
const check = clockCheck();

/** How long they were given to say the name, in seconds. More if they'd time to spare. */
export const nameTime = ({ endsAt, setAt, resumes }: Pick<GameView, "endsAt" | "setAt" | "resumes">) => (endsAt && setAt ? Math.ceil((endsAt - (resumes ?? setAt)) / 1000 - 0.05) : NAME_SECONDS);
/** What's left at a moment, in whole seconds, and whether it's standing still. */
export function reading({ endsAt, resumes, setAt, phase, total = SECONDS }: Pick<GameView, "endsAt" | "resumes" | "setAt" | "phase" | "total">, now: number): { left: number; stopped: boolean } {
  const most = phase === "introduce" ? nameTime({ endsAt, setAt, resumes }) : total, stopped = (phase === "door" || phase === "introduce") && Boolean(resumes) && now < resumes!;
  return { left: endsAt ? Math.min(most, Math.max(0, Math.ceil((endsAt - (stopped ? resumes! : now)) / 1000))) : most, stopped };
}

/** Seconds left, and how far up the path your partner is. */
export function useClock(game: GameView): { left: number; partner: number; stopped: boolean } {
  const told = useRef<number | null | undefined>(undefined), news = useRef<number | null>(null), before = useRef(false), [, tick] = useState(0);
  const here = game.phase === "introduce", twist = game.twist ?? null, setAt = game.setAt ?? null;
  if (told.current !== setAt) {
    if (setAt && (told.current !== undefined || fresh.has(game.code))) check.saw(setAt, Date.now());
    told.current = setAt;
  }
  const { left, stopped } = reading(game, Date.now() + check.out);
  useEffect(() => {
    if (!game.endsAt) return;
    const timer = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(timer);
  }, [game.endsAt]);
  // It's only news if it happened while we were looking, not if you've come back to it later.
  if (!twist) before.current = true; else news.current ??= before.current ? Date.now() : 0;
  coming.code = game.code; coming.twist = twist; coming.fresh = !here && Boolean(news.current) && Date.now() - news.current! < NEWS * 1000; coming.stopped = stopped; coming.he = WHO[game.person].he; coming.naming = !here ? "" : stopped ? "ask" : left > LAST ? "wait" : "stare";
  return { left, stopped, partner: here ? 1 : along(left, twist, game.total) };
}
