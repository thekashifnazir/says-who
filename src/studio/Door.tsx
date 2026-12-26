import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Ending, Mood, Who } from "../../shared/game";
import { view } from "../look";
import { pic } from "../pic";
import { faceAt, plan, stillAt, stillFace, type Still } from "./layout";
import { drawDoorstep } from "./drawn";
import type { Cue, Doorstep, Seen } from "./scene";
import "./door.css";

type Props = {
  person: Who; /** How they look, when it's "guest". */ guest?: Seen; open: boolean; mood: Mood; talking: boolean; listening: boolean; /** Working out what to say. */ thinking?: boolean; suspicion: number;
  /** 0 at the gate to 1 on the step behind them. */
  partner: number;
  ending: Ending | null; /** They've lifted the paper and they're looking at it. */ reading?: boolean; /** What they've turned up with. */ tonight?: string | null; /** False until the page knows who's there. Nothing's shown before that. */ told?: boolean; onNo3D: () => void; children?: ReactNode;
};

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const address = (s: Still) => pic(`/studio/${s.name}.webp`);
/** The tiny blurred ones. Your neighbour's are written into index.html, because he's there first. */
const TINY = import.meta.glob<string>("../fronts/{gym,boss}-*.webp", { eager: true, query: "?inline", import: "default" });
const tiny = (name: string) => { const mine = TINY[`../fronts/${name.replace("front-", "")}.webp`]; return mine ? `url(${mine})` : name.startsWith("front-") ? `var(--${name})` : undefined; };
const place = (s: Still) => ({ left: s.x, top: s.y, width: s.w, height: s.h, backgroundImage: tiny(s.name) });
/** In milliseconds: his three knocks, and how often he tries again. */
const RAPS = [0, 210, 430], AGAIN = 6000;

/** Instead of a photograph, for somebody nobody's ever seen before. */
function Drawn({ who, scene, size: [w, h] }: { who?: Seen; scene: Parameters<typeof drawDoorstep>[4]; size: [w: number, h: number] }) {
  const at = useRef<HTMLCanvasElement>(null), look = JSON.stringify(who);
  useLayoutEffect(() => {
    const el = at.current!, k = Math.min(2, devicePixelRatio || 1), go = () => { el.width = w * k; el.height = h * k; const c = el.getContext("2d"); if (c) { c.scale(k, k); drawDoorstep(c, w, h, who, scene); } };
    go(); let gone = false; void document.fonts.load('40px "Bagel Fat One"').then(() => { if (!gone) go(); }, () => {}); return () => { gone = true; };
  }, [look, scene, w, h]); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={at} className="still drawn" />;
}

/** The front door and whoever's behind it. The words and buttons are ordinary page elements laid over the top; --face-x and --face-y say where the mouth is. */
export function Door({ person, guest, open, mood, talking, listening, thinking = false, suspicion, partner, ending, reading = false, tonight = null, told = true, onNo3D, children }: Props) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), live = useRef<Doorstep | null>(null);
  const [state, setState] = useState<"waiting" | "live" | "flat">("waiting");
  const [size, setSize] = useState<[w: number, h: number] | null>(null); // measured before anything's painted
  const cue: Cue = { person, guest, open, mood, talking, listening, thinking, suspicion, partner, ending, reading, tonight }, latest = useRef(cue);
  latest.current = cue;
  view.whole = !open; const made = guest?.made ?? 9;
  // Without 3D, being caught is two pictures: their face, then your own front door.
  const [slammed, setSlammed] = useState(false);
  useEffect(() => { setSlammed(false); if (ending !== "caught") return; const id = setTimeout(() => setSlammed(true), 2300); return () => clearTimeout(id); }, [ending, person]);
  const scene = slammed && ending === "caught" ? "slam" : ending ?? (open ? "open" : "shut"), drawn = person === "guest", still = size && !drawn ? stillAt(person, scene, ...size) : null;
  // The old picture stays underneath until the new one's in, and the last one stays until the 3D has faded up over it.
  const [under, setUnder] = useState<Still | null>(null), [covered, setCovered] = useState(false);
  const other = under && !under.name.includes(person); // never the last one's face while the next one's loads
  const base = other ? still : under ?? still;
  useEffect(() => { if ((!under || other) && still) setUnder(still); }, [under, still, other]);
  useEffect(() => { if (state !== "live") return; const id = setTimeout(() => setCovered(true), 500); return () => clearTimeout(id); }, [state]);
  // Fetch the next one early, but only if there's no 3D. Otherwise it'd be in the way of the 3D arriving.
  const next = open ? (ending === "caught" ? "slam" : "") : "open", after = next && size && !drawn && address(stillAt(person, next, ...size));
  useEffect(() => { if (state === "flat" && after) new Image().src = after; }, [state, after]);
  const point = (x: number, y: number) => { const s = box.current?.style; s?.setProperty("--face-x", `${Math.round(x)}px`); s?.setProperty("--face-y", `${Math.round(y)}px`); };

  // Until the 3D is ready, or if it never is, there's a still picture taken on this same doorstep.
  useLayoutEffect(() => {
    if (state === "live" || !told) return; // the space changes shape with the page, so not before we know which page
    const measure = () => { const { width: w, height: h } = box.current!.getBoundingClientRect(); setSize((was) => (was?.[0] === w && was[1] === h ? was : [w, h])); const { person } = latest.current; point(...((person === "guest" ? null : stillFace(stillAt(person, open ? "open" : "shut", w, h), open)) ?? faceAt(plan(w, h), w, h, open))); };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, [state, open, told]);

  useEffect(() => {
    let gone = false, stop = () => {};
    const giveUp = () => { stop(); stop = () => {}; setState("flat"); onNo3D(); };
    const el = canvas.current!, frame = box.current!;
    const code = import("./scene"); // on its way while we wait
    if (!told) { code.catch(() => {}); return; }
    void code.then(({ createDoorstep }) => {
      if (gone) return;
      const d = createDoorstep(el, latest.current, calm(), point, () => { if (!gone) giveUp(); }, () => { if (!gone) setState("live"); });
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
    }).catch(() => { if (!gone) giveUp(); });
    return () => { gone = true; stop(); };
    // One doorstep for the life of the page. Everything after that goes through cue().
  }, [told]); // eslint-disable-line react-hooks/exhaustive-deps

  // No 3D? He still knocks. The page hears it just the same, and the picture of the door shakes.
  useEffect(() => {
    if (state !== "flat" || open || made < 6 || calm()) return;
    let waits: number[] = [], heard = 0;
    const knock = () => {
      if (document.hidden || box.current!.getBoundingClientRect().bottom <= 0) return; // nobody's looking at the door
      waits = RAPS.map((ms, i) => window.setTimeout(() => {
        void import("./sfx").then(({ sfx }) => sfx.knock(heard++ < 9 ? 1 : 0.5)).catch(() => {});
        dispatchEvent(new CustomEvent("knock", { detail: { rap: i + 1 } }));
        for (const p of box.current?.querySelectorAll(".still") ?? []) p.animate([{ transform: "none" }, { transform: "translateX(-5px) scale(1.012)" }, { transform: "translateX(4px) scale(1.012)" }, { transform: "none" }], 170);
      }, ms));
    };
    const first = setTimeout(knock, 700), more = setInterval(knock, AGAIN);
    return () => { clearTimeout(first); clearInterval(more); waits.forEach(clearTimeout); };
  }, [state, open, made < 6]); // eslint-disable-line react-hooks/exhaustive-deps

  // Nor any gunge to land or door to shut, but you still hear it.
  useEffect(() => {
    if (state !== "flat" || (ending !== "wrong" && ending !== "caught")) return;
    const timer = setTimeout(() => void import("./sfx").then(({ sfx }) => (ending === "wrong" ? sfx.splat() : sfx.slam())).catch(() => {}), ending === "wrong" ? 1200 : 2450);
    return () => clearTimeout(timer);
  }, [state, ending]);

  useEffect(() => { live.current?.cue(latest.current); }, [person, guest, open, mood, talking, listening, thinking, suspicion, partner, ending, reading, tonight, state]);

  return (
    <div ref={box} className={`doorstep ${state} ${open ? "open" : "shut"} ${ending ?? ""}`}>
      {!covered && drawn && size && <Drawn who={guest} scene={scene} size={size} />}
      {!covered && !drawn && base && <img key={`${base.name} base`} className="still" src={address(base)} style={place(base.name === still?.name ? still : base)} alt="" decoding="sync" fetchPriority="high" />}
      {!covered && !drawn && still && base && still.name !== base.name && <img key={still.name} className="still next" src={address(still)} style={place(still)} alt="" onLoad={() => { if (state !== "live") setTimeout(() => setUnder(still), 320); }} />}
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
