import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { arrangeStill, type Slots } from "./arrange";
import type { Guest } from "./crowd";
import type { LookName } from "./face";
import { plan, type Beat, type Side } from "./layout";
import type { Studio as Room } from "./scene";
import "./studio.css";

export type StudioState = { beat: Beat; talker?: Side | null; hostTalking?: boolean; hostLook?: LookName | null; hostAway?: boolean; guests?: Guest[]; done?: boolean; winner?: Side | null; gunge?: string; names?: Record<Side, string> };
type Props = StudioState & { mode: "home" | "talk"; slots: RefObject<Slots>; room?: RefObject<Room | null>; onNo3D?: () => void; /** Off the screen for now, so it stops drawing. */ away?: boolean; className?: string; children: ReactNode };

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const NOBODY: Guest[] = [];
/** A machine that couldn't keep up once won't be asked again until the browser's reopened. */
const flatHere = () => { try { return sessionStorage.getItem("flat") === "yes"; } catch { return false; } };
const keepFlat = () => { try { sessionStorage.setItem("flat", "yes"); } catch { /* it'll just find out again */ } };
/** The still pictures, by shape. They were taken in this same studio, so nothing moves when the real one takes over. */
const STILLS = [[1.78, "wide"], [1.6, "laptop"], [0.75, "tablet"], [0.46, "phone"]] as const;
const stillFor = (aspect: number) => [...STILLS].sort((x, y) => Math.abs(Math.log(x[0] / aspect)) - Math.abs(Math.log(y[0] / aspect)))[0]![1];

/** The room. Words and buttons are passed in as ordinary page elements; the studio only decides where they hang. */
export function Studio({ mode, slots, room, onNo3D, away = false, className = "", children, beat, talker = null, hostTalking = false, hostLook = null, hostAway = false, guests = NOBODY, done = false, winner = null, gunge = "", names }: Props) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), live = useRef<Room | null>(null);
  const [state, setState] = useState<"waiting" | "live" | "flat">("waiting");
  const [still, setStill] = useState("");
  const cue = { beat, talker, hostTalking, hostLook, hostAway, guests, done, winner, gunge, names };
  const latest = useRef(cue);
  latest.current = cue;
  const off = useRef(away), go = useRef(() => {});
  useEffect(() => { off.current = away; go.current(); }, [away]);

  // Until the 3D is ready, or if it never is, the words hang in front of the still picture.
  useLayoutEffect(() => {
    if (state === "live") return;
    const place = () => {
      const { width: w, height: h } = box.current!.getBoundingClientRect();
      if (mode === "home") setStill(stillFor(w / h));
      arrangeStill(slots.current, w, h, plan(w, h, mode), mode, latest.current.beat);
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(box.current!);
    void document.fonts.ready.then(() => { if (!live.current && box.current) place(); });
    return () => watch.disconnect();
  }, [state, mode, slots, beat]);

  useEffect(() => {
    let gone = false, stop = () => {};
    const giveUp = () => { stop(); stop = () => {}; keepFlat(); setState("flat"); onNo3D?.(); };
    if (flatHere()) { giveUp(); return; }
    const el = canvas.current!, frame = box.current!;
    void import("./scene").then(({ createStudio }) => {
      if (gone) return;
      const r = createStudio(el, slots.current, mode, calm(), () => { if (!gone) giveUp(); });
      live.current = r;
      if (room) room.current = r;
      r.cue(latest.current);
      let seen = true;
      const start = go.current = () => r.run(seen && !document.hidden && !off.current);
      const watch = new IntersectionObserver(([e]) => { seen = e!.isIntersecting; start(); });
      const size = new ResizeObserver(() => r.resize());
      const look = (e: PointerEvent) => { const b = frame.getBoundingClientRect(); r.look(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); };
      const lost = (e: Event) => { e.preventDefault(); r.run(false); if (!gone) giveUp(); };
      watch.observe(frame); size.observe(frame);
      document.addEventListener("visibilitychange", start);
      addEventListener("pointermove", look, { passive: true }); addEventListener("pointerdown", look, { passive: true });
      el.addEventListener("webglcontextlost", lost);
      stop = () => {
        watch.disconnect(); size.disconnect(); document.removeEventListener("visibilitychange", start); go.current = () => {};
        removeEventListener("pointermove", look); removeEventListener("pointerdown", look); el.removeEventListener("webglcontextlost", lost);
        r.dispose(); live.current = null; if (room) room.current = null;
      };
      start();
      setState("live");
    }).catch(() => { if (!gone) giveUp(); });
    return () => { gone = true; stop(); };
    // One studio for the life of the page. Everything after that goes through cue().
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { live.current?.cue(latest.current); }, [beat, talker, hostTalking, hostLook, hostAway, guests, done, winner, gunge, names?.a, names?.b, state]);

  return (
    <div ref={box} inert={away} className={`studio ${mode} ${beat} ${state} ${className}`}>
      {still && <img className="still" src={`/studio/${still}.webp`} alt="" />}
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
