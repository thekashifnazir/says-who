import { useEffect, useState } from "react";

/** Says there's more further down, till you've gone to look. */
export function More() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let seen = false;
    const look = () => { seen ||= scrollY > 40; setOn(!seen && document.documentElement.scrollHeight - innerHeight > 80); };
    const t = setTimeout(look, 700), size = new ResizeObserver(look);
    size.observe(document.body); addEventListener("scroll", look, { passive: true });
    return () => { clearTimeout(t); size.disconnect(); removeEventListener("scroll", look); };
  }, []);
  if (!on) return null;
  const down = () => scrollBy({ top: innerHeight * 0.78, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return <button type="button" className="more" onClick={down}><span>More below</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg></button>;
}
