import { useEffect, useRef, useState } from "react";
import type { PersonId } from "../shared/game";
import { WHO, type Go } from "./types";
import "./gap.css";

export type Blank = { by: "ai" | "us" | "you" | null; line: string | null; thrown: number } | null;
const curly = (s: string) => s.replace(/(^|[\s(])'/g, "$1‘").replace(/'/g, "’");

/** The secret's out: the AI never had the name. If it wrote the line that let it slip, you see its gap, and then our code filling it. */
export function Gap({ person, name, gap, go }: { person: PersonId; name: string; gap: NonNullable<Blank>; go: Go }) {
  const box = useRef<HTMLElement>(null), [full, setFull] = useState(false), { he, his } = WHO[person], him = he === "she" ? "her" : "him";
  // The gap waits till you're looking at it.
  useEffect(() => {
    let t = 0;
    const eye = new IntersectionObserver(([e]) => { if (!e?.isIntersecting) return; eye.disconnect(); t = window.setTimeout(() => setFull(true), 1100); }, { threshold: 0.7 });
    eye.observe(box.current!);
    return () => { eye.disconnect(); clearTimeout(t); };
  }, []);
  const parts = gap.by === "ai" && gap.line ? curly(gap.line).split("{name}") : null;
  return (
    <section ref={box} className={`never${full ? " full" : ""}`}>
      <h2>{he === "she" ? "She" : "He"} never knew it either.</h2>
      {parts && <p className="wrote"><span className="sr">What the AI wrote, with the gap filled in:</span>“{parts.map((p, i) => <span key={i}>{i > 0 && <b className="blank"><i>{name}</i></b>}{p}</span>)}”</p>}
      <p>The AI playing {him} was never told {his} name{parts ? `. It wrote that line with a gap, and our code filled it.` : gap.by === "us" ? `. The line that let it slip was one of ours.` : gap.by === "you" ? `. You were the first to say it.` : `, only which clue to give.`}{gap.thrown > 0 && ` Our checks threw out ${gap.thrown === 1 ? "one" : gap.thrown} of its lines, too.`}</p>
      <a href="/built" onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go("/built"); }}>How it’s built</a>
    </section>
  );
}
