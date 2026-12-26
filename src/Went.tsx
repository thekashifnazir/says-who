import { useEffect, useRef, useState, type ReactNode } from "react";
import { Notes } from "./icons";
import "./went.css";

/** A small picture and a word. For whatever isn't the main thing. */
export const Small = ({ icon, children, ...rest }: { icon: ReactNode; children: ReactNode } & React.ComponentProps<"button">) => <button type="button" className="small-one" {...rest}><i aria-hidden="true">{icon}</i>{children}</button>;

/** The quiet row at the end. "How it went" stays shut till it's wanted, so the end isn't a pile of panels. */
export function Went({ children, buttons }: { children: ReactNode; buttons: ReactNode }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) box.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [open]);
  return <>
    <div className="after">
      <Small icon={<Notes />} aria-expanded={open} aria-controls="went" onClick={() => setOpen(!open)}>How it went</Small>
      {buttons}
    </div>
    <div id="went" className="went" ref={box} hidden={!open}>{open && children}</div>
  </>;
}
