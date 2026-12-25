import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Ending, Mood, PersonId } from "../../shared/game";
import { view } from "../look";
import { stillFace, stillFor } from "./layout";
import type { Cue, Doorstep } from "./scene";
import "./door.css";

type Props = {
  person: PersonId; open: boolean; mood: Mood; talking: boolean; listening: boolean; suspicion: number;
  /** 0 at the gate to 1 on the step behind them. */
  partner: number;
  ending: Ending | null; /** They've lifted the paper and they're looking at it. */ reading?: boolean; onNo3D: () => void; children?: ReactNode;
};

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** In milliseconds: his three knocks, and how often he tries again. */
const RAPS = [0, 210, 430], AGAIN = 6000;

/** The front door and whoever's behind it. The words and buttons are ordinary page elements laid over the top; --face-x and --face-y say where the mouth is. */
export function Door({ person, open, mood, talking, listening, suspicion, partner, ending, reading = false, onNo3D, children }: Props) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), live = useRef<Doorstep | null>(null);
  const [state, setState] = useState<"waiting" | "live" | "flat">("waiting");
  const [shape, setShape] = useState<ReturnType<typeof stillFor>>(() => stillFor(innerWidth, innerHeight));
  const cue: Cue = { person, open, mood, talking, listening, suspicion, partner, ending, reading }, latest = useRef(cue);
  latest.current = cue;
  view.whole = !open;
  // Without 3D, being caught is two pictures: their face, then your own front door.
  const [slammed, setSlammed] = useState(false);
  useEffect(() => { setSlammed(false); if (ending !== "caught") return; const id = setTimeout(() => setSlammed(true), 2300); return () => clearTimeout(id); }, [ending, person]);
  const scene = slammed && ending === "caught" ? "slam" : ending ?? (open ? "open" : "shut"), src = `/studio/${person}-${scene}-${shape}.webp`;
  // The old picture stays underneath until the new one's in, and the last one stays until the 3D has faded up over it.
  const [under, setUnder] = useState(src), [covered, setCovered] = useState(false);
  useEffect(() => { if (state !== "live") return; const id = setTimeout(() => setCovered(true), 450); return () => clearTimeout(id); }, [state]);
  useEffect(() => { if (state === "waiting" || state === "flat") for (const next of open ? (ending === "caught" ? ["slam"] : []) : ["open"]) new Image().src = `/studio/${person}-${next}-${shape}.webp`; }, [state, person, open, ending, shape]);
  const point = (x: number, y: number) => { const s = box.current?.style; s?.setProperty("--face-x", `${Math.round(x)}px`); s?.setProperty("--face-y", `${Math.round(y)}px`); };

  // Until the 3D is ready, or if it never is, there's a still picture taken on this same doorstep.
  useLayoutEffect(() => {
    if (state === "live") return;
    const place = () => { const { width: w, height: h } = box.current!.getBoundingClientRect(); setShape(stillFor(w, h)); point(...stillFace(w, h, open)); };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, [state, open]);

  useEffect(() => {
    let gone = false, stop = () => {};
    const giveUp = () => { stop(); stop = () => {}; setState("flat"); onNo3D(); };
    const el = canvas.current!, frame = box.current!;
    void import("./scene").then(({ createDoorstep }) => {
      if (gone) return;
      const d = createDoorstep(el, latest.current, calm(), point, () => { if (!gone) giveUp(); });
      live.current = d;
      let seen = true;
      const start = () => d.run(seen && !document.hidden);
      const watch = new IntersectionObserver(([e]) => { seen = e!.isIntersecting; start(); }), size = new ResizeObserver(() => d.resize());
      const look = (e: PointerEvent) => { const b = frame.getBoundingClientRect(); d.look(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); };
      const lost = (e: Event) => { e.preventDefault(); d.run(false); if (!gone) giveUp(); };
      watch.observe(frame); size.observe(frame);
      document.addEventListener("visibilitychange", start);
      addEventListener("pointermove", look, { passive: true });
      el.addEventListener("webglcontextlost", lost);
      stop = () => {
        watch.disconnect(); size.disconnect(); document.removeEventListener("visibilitychange", start);
        removeEventListener("pointermove", look); el.removeEventListener("webglcontextlost", lost);
        d.dispose(); live.current = null;
      };
      start();
      setState("live");
    }).catch(() => { if (!gone) giveUp(); });
    return () => { gone = true; stop(); };
    // One doorstep for the life of the page. Everything after that goes through cue().
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // No 3D? He still knocks. The page hears it just the same, and the picture of the door shakes.
  useEffect(() => {
    if (state !== "flat" || open || calm()) return;
    let waits: number[] = [];
    const knock = () => {
      waits = RAPS.map((ms, i) => window.setTimeout(() => {
        dispatchEvent(new CustomEvent("knock", { detail: { rap: i + 1 } }));
        for (const p of box.current?.querySelectorAll(".still") ?? []) p.animate([{ transform: "none" }, { transform: "translateX(-5px) scale(1.012)" }, { transform: "translateX(4px) scale(1.012)" }, { transform: "none" }], 170);
      }, ms));
    };
    const first = setTimeout(knock, 700), more = setInterval(knock, AGAIN);
    return () => { clearTimeout(first); clearInterval(more); waits.forEach(clearTimeout); };
  }, [state, open]);

  useEffect(() => { live.current?.cue(latest.current); }, [person, open, mood, talking, listening, suspicion, partner, ending, reading, state]);

  return (
    <div ref={box} className={`doorstep ${state} ${open ? "open" : "shut"} ${ending ?? ""}`}>
      {!covered && <img className="still" src={under} alt="" />}
      {!covered && src !== under && <img key={src} className="still next" src={src} alt="" onLoad={() => { if (state !== "live") setTimeout(() => setUnder(src), 320); }} />}
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
