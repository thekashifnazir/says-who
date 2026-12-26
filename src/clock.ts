import { useEffect, useRef, useState } from "react";
import { along } from "../shared/arrival";
import { NAME_SECONDS, SECONDS, type GameView } from "../shared/game";
import { fresh } from "./keys";
import { coming } from "./studio/coming";

/** How long the banner's up, in seconds. */
const NEWS = 3.5;

/**
 * Seconds left, and how far up the path your partner is. A phone's clock can be minutes out, so when we saw this part begin,
 * we go by that instead. If the server moves the end, ours moves by the same amount.
 */
export function useClock(game: GameView): { left: number; partner: number } {
  const seen = useRef<{ phase: string; told: number | null; ends: number | null } | null>(null), chat = useRef<typeof seen.current>(null), news = useRef<number | null>(null), before = useRef(false), [, tick] = useState(0);
  const here = game.phase === "introduce", total = here ? NAME_SECONDS : SECONDS, twist = game.twist ?? null;
  // Changed your mind about introducing them? It's the same chat, so it's the same clock.
  if (seen.current?.phase === "door") chat.current = seen.current;
  if (seen.current?.phase === "introduce" && game.phase === "door" && chat.current) seen.current = chat.current;
  if (seen.current?.phase !== game.phase) {
    const sawItStart = seen.current !== null || fresh.has(game.code);
    const honest = Date.now() + total * 1000;
    seen.current = { phase: game.phase, told: game.endsAt, ends: game.endsAt && sawItStart && Math.abs(game.endsAt - honest) > 4000 ? honest : game.endsAt };
  } else if (game.endsAt && seen.current.told && game.endsAt !== seen.current.told) {
    seen.current.ends! += game.endsAt - seen.current.told; seen.current.told = game.endsAt;
  }
  const { ends } = seen.current;
  useEffect(() => {
    if (!ends) return;
    const timer = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(timer);
  }, [ends]);
  const left = ends ? Math.min(total, Math.max(0, Math.ceil((ends - Date.now()) / 1000))) : total;
  // It's only news if it happened while we were looking, not if you've come back to it later.
  if (!twist) before.current = true; else news.current ??= before.current ? Date.now() : 0;
  coming.code = game.code; coming.twist = twist; coming.fresh = !here && Boolean(news.current) && Date.now() - news.current! < NEWS * 1000;
  return { left, partner: here ? 1 : along(left, twist) };
}
