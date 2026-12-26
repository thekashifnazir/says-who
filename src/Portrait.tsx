import { useLayoutEffect, useRef } from "react";
import type { GuestLook } from "../shared/guest";
import { portrait, type Mood } from "./guestart";

/** A guest's round picture, for a button or the phone. `label` is what it's called for anybody who can't see it; without one it's decoration. */
export function Portrait({ look, they, mood = "warm", size, label }: { look: GuestLook; they?: string; mood?: Mood; /** Across, in pixels. */ size: number; label?: string }) {
  const at = useRef<HTMLCanvasElement>(null), key = JSON.stringify(look);
  useLayoutEffect(() => {
    const el = at.current!, k = Math.min(3, devicePixelRatio || 1); el.width = el.height = size * k;
    const c = el.getContext("2d"); if (c) portrait(c, look, size * k, { she: they === "she", mood });
  }, [key, they, mood, size]); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={at} style={{ width: size, height: size, borderRadius: "50%", background: "#6ec6ff", display: "block" }} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} />;
}
