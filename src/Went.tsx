import { useEffect, useRef, useState, type ReactNode } from "react";
import "./went.css";

/** What to do next, and one button for how it went. That stays shut till it's wanted, so the end isn't a pile of panels. */
export function Went({ children, buttons }: { children: ReactNode; buttons: ReactNode }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) box.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [open]);
  return <>
    <div className="after">
      <button type="button" className="btn how-went" aria-expanded={open} aria-controls="went" onClick={() => setOpen(!open)}>How it went<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg></button>
      {buttons}
    </div>
    <div id="went" className="went" ref={box} hidden={!open}>{open && children}</div>
  </>;
}
