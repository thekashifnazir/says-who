import { useEffect, useState } from "react";
import { Pencil } from "./icons";
import { capital, type Go, type Them } from "./types";
import "./gap.css";

export type Blank = { by: "ai" | "us" | "you" | null; line: string | null; thrown: number } | null;
const curly = (s: string) => s.replace(/(^|[\s(])'/g, "$1‘").replace(/'/g, "’");

/** The secret's out: the AI never had the name. If it wrote the line that let it slip, you see its gap, and then our code filling it. */
export function Gap({ them, name, gap, go }: { them: Them; name: string; gap: NonNullable<Blank>; go: Go }) {
  const [open, setOpen] = useState(false), [full, setFull] = useState(false), { he, his, him } = them;
  // The gap waits till you've seen it empty.
  useEffect(() => { if (!open) return setFull(false); const t = setTimeout(() => setFull(true), 1100); return () => clearTimeout(t); }, [open]);
  const parts = gap.by === "ai" && gap.line ? curly(gap.line).split("{name}") : null;
  return (
    <section className={`never${full ? " full" : ""}`}>
      <h2><button type="button" aria-expanded={open} aria-controls="never" onClick={() => setOpen(!open)}><i aria-hidden="true"><Pencil /></i>{capital(he)} never knew it either.<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg></button></h2>
      <div id="never" hidden={!open}>
      {parts && <p className="wrote"><span className="sr">What the AI wrote, with the gap filled in:</span>“{parts.map((p, i) => <span key={i}>{i > 0 && <b className="blank"><i>{name}</i></b>}{p}</span>)}”</p>}
      <p>The AI playing {him} was never told {his} name{parts ? `. It wrote that line with a gap, and our code filled it.` : gap.by === "us" ? `. The line that let it slip was one of ours.` : gap.by === "you" ? `. You were the first to say it.` : `, only which clue to give.`}{gap.thrown > 0 && ` Our checks threw out ${gap.thrown === 1 ? "one" : gap.thrown} of its lines, too.`}</p>
      <a href="/built" onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go("/built"); }}>How it’s built</a>
      </div>
    </section>
  );
}
