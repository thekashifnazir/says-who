import { useMutation } from "convex/react";
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { api } from "../convex/_generated/api";
import type { GameView } from "../shared/game";
import { useJob } from "./bits";
import { useStart } from "./Home";
import { playerKey } from "./keys";
import { capital, themOf, type Go } from "./types";
import { setMuted, useMuted } from "./voice";
import { Small } from "./Went";
import { Loud, Quiet } from "./icons";
import "./menu.css";

type Way = "again" | "quit" | "home";
/** Something that lives in the menu, so it needn't be on the screen. */
export type Tucked = { icon: ReactNode; words: string; onClick: () => void };
/**
 * Everything that isn't him, and the way out of a round. One small button opens it, and nothing in it happens on one tap. The clock keeps going, so it's no use for
 * thinking time. Going ends the round for good on the server, because he might be about to tell you his name.
 */
export function Menu({ game, go, tucked = [], known, button }: { game: GameView & { from?: string | null }; go: Go; tucked?: Tucked[]; /** They think they've got it, before there's a note to press. */ known?: () => void; button?: Ref<HTMLButtonElement> }) {
  const { code, person, role, mode } = game, key = playerKey(), box = useRef<HTMLDialogElement>(null), [way, setWay] = useState<Way | null>(null);
  const leave = useMutation(api.games.leave), job = useJob(), { answer, busy, error } = useStart(go), { he, his } = themOf(game), playing = role !== "watcher", friend = mode === "friend";
  const shut = () => { setWay(null); box.current?.close(); }, muted = useMuted();
  // Going somewhere else? The round's ended on the way out, so its results don't flash up first.
  const going = useRef(false), out = useRef(() => {}); out.current = () => { if (going.current && playing) void leave({ code, key, tell: false }).catch(() => {}); };
  useEffect(() => () => out.current(), []);
  const sure = () => {
    if (way === "quit") return void job.run(() => leave({ code, key, tell: true }));
    going.current = true;
    if (way === "again") answer(person, game.from ?? undefined); else go("/");
  };
  const say = friend ? "Your friend will be told you’ve gone." : "That’s the end of this round.";
  const asks = { again: ["Start again?", "It’ll be a new name, and a new clock."], quit: ["Give up?", `${capital(he)}’ll tell you ${his} name. No hard feelings.`], home: ["Back to the main menu?", playing ? say : "They’ll carry on without you."] } as const;
  return (
    <>
<button ref={button} type="button" className="corner" aria-haspopup="dialog" onClick={() => { setWay(null); box.current?.showModal(); }}><svg viewBox="0 0 24 14" aria-hidden="true"><path d="M3 2h18M3 7h18M3 12h18" /></svg>Menu</button>
      <dialog ref={box} className="menu" aria-labelledby="menu-title" onClose={() => setWay(null)} onClick={(e) => { if (e.target === e.currentTarget) shut(); }}>
        <div>
          <h2 id="menu-title">{way ? asks[way][0] : "Menu"}</h2>
          <p>{way ? asks[way][1] : "The clock’s still going."}</p>
          {job.error || error}
          {way ? <>
            <button type="button" className="btn go-on" disabled={job.busy || busy} onClick={sure}>{job.busy || busy ? "One second…" : { again: "Start again", quit: "Give up", home: "Main menu" }[way]}</button>
            <button type="button" className="btn main" autoFocus onClick={shut}>Carry on</button>
          </> : <>
            <button type="button" className="btn main" autoFocus onClick={shut}>Carry on</button>
            <div className="tucked">
              {tucked.map(({ icon, words, onClick }) => <Small key={words} icon={icon} onClick={() => { shut(); onClick(); }}>{words}</Small>)}
              <Small icon={muted ? <Quiet /> : <Loud />} aria-pressed={!muted} aria-label="Sound" onClick={() => setMuted(!muted)}>{muted ? "Sound’s off" : "Sound’s on"}</Small>
            </div>
            {known && <button type="button" className="btn go-on" onClick={() => { shut(); known(); }}>I know {his} name!</button>}
            {role === "you" && !friend && <button type="button" className="btn" onClick={() => setWay("again")}>Start again</button>}
            {role === "you" && <button type="button" className="btn" onClick={() => setWay("quit")}>Give up</button>}
            <button type="button" className="btn" onClick={() => setWay("home")}>Main menu</button>
          </>}
        </div>
      </dialog>
    </>
  );
}
