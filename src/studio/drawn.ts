/** The doorstep with a guest on it, drawn flat, for before the 3D's arrived and for phones that never get it. The three of them have pictures; nobody could have taken one of a guest. */
import type { Ending } from "../../shared/game";
import { drawGuest, TOOK } from "../guestart";
import { mix, PLAIN } from "../guestpaint";
import { COLOURS } from "../theme";
import { faceAt, plan, seen, type V3 } from "./layout";
import type { Seen } from "./scene";

const css = (n: number) => `#${n.toString(16).padStart(6, "0")}`, INK = "#14213d", BULBS = ["#ff6f57", "#ffe04a", "#6ddc7b", "#83cdff", "#ff8fc0"];

export function drawDoorstep(c: CanvasRenderingContext2D, W: number, H: number, who: Seen | undefined, scene: Ending | "open" | "shut" | "slam") {
  const p = plan(W, H), shut = scene === "shut" || scene === "slam", { hall } = COLOURS.guest, { z, half, h } = p.door, shot = shut ? p.shut : p.open, at = (x: number, y: number, q = z): [number, number] => seen(shot, W, H, [x, y, q] as V3), line = Math.max(3, H / 190);
  const box = (x0: number, y0: number, x1: number, y1: number, fill: string, r = 0, ink = line) => { c.beginPath(); c.roundRect(x0, y0, x1 - x0, y1 - y0, r); c.fillStyle = fill; c.fill(); if (ink) { c.lineWidth = ink; c.strokeStyle = INK; c.stroke(); } };
  const dusk = (x0: number, y0: number, x1: number, y1: number) => {
    const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "#2742a6"); g.addColorStop(0.55, "#7a6fe0"); g.addColorStop(0.72, "#f0a6e6"); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    const w = x1 - x0, t = y1 - y0, ground = y0 + t * 0.62; c.fillStyle = "#22357f"; for (let i = 0; i < 4; i++) { const x = x0 + ((i - 0.3) * w) / 3; c.beginPath(); c.moveTo(x, ground); c.lineTo(x, ground - t * 0.13); c.lineTo(x + w * 0.15, ground - t * 0.2); c.lineTo(x + w * 0.3, ground - t * 0.13); c.lineTo(x + w * 0.3, ground); c.fill(); }
    c.fillStyle = "#b9c4ff"; c.fillRect(x0, ground, w, y1 - ground); c.fillStyle = "#fff"; for (let i = 0; i < 34; i++) { c.beginPath(); c.arc(x0 + ((i * 397 + 60) % 1000) * (w / 1000), y0 + ((i * i * 131 + i * 57) % 700) * (t / 1000), (1 + (i % 3)) * (H / 520), 0, 7); c.fill(); }
  };
  /** Stood with their mouth where the page thinks it is. */
  const them = () => { const [x, y] = faceAt(p, W, H, !shut), k = Math.abs(at(0, 1, shut ? z : 0)[1] - at(0, 0, shut ? z : 0)[1]) / 100; c.save(); c.translate(x, y + 236 * k); c.scale(k, k); drawGuest(c, who?.look ?? PLAIN, { she: who?.they === "she", legs: 500, mood: scene in TOOK ? TOOK[scene as Ending] : "warm" }); c.restore(); };

  c.clearRect(0, 0, W, H); c.lineJoin = c.lineCap = "round";
  if (!shut) {
    const [l, top] = at(-half, h), [r] = at(half, h); dusk(0, 0, W, H); them();
    for (const [x0, x1] of [[-20, l], [r, W + 20]] as const) box(x0, -20, x1, H + 20, css(hall.frame)); if (top > 0) box(-20, -20, W + 20, top, css(hall.frame));
  } else {
    // The wall, the floor, the frame, the door, and somebody behind the glass.
    const [l, top] = at(-half, h), [r, foot] = at(half, 0), w = r - l, t = foot - top, f = w * 0.09; c.fillStyle = css(hall.wall); c.fillRect(0, 0, W, H); c.fillStyle = css(hall.stripe); for (let i = 1; i * w * 0.42 < W; i++) { c.fillRect(l - i * w * 0.42, 0, w * 0.18, H); c.fillRect(r + i * w * 0.42 - w * 0.18, 0, w * 0.18, H); }
    c.fillStyle = css(hall.floor); c.fillRect(0, foot, W, H); box(-20, foot - t * 0.07, W + 20, foot, css(hall.trim)); box(l - f, top - f, r + f, foot, css(hall.frame), f * 0.3); box(l, top, r, foot, css(hall.door), 4);
    const gx = l + w * 0.13, gy = top + t * 0.08, gw = w * 0.74, gh = t * 0.5;
    c.save(); c.beginPath(); c.roundRect(gx, gy, gw, gh, 6); c.clip(); dusk(gx, gy, gx + gw, gy + gh * 1.4); if (scene === "shut" && (who?.made ?? 9) > 3) { c.filter = `blur(${Math.max(1.5, w / 90)}px)`; them(); c.filter = "none"; } c.fillStyle = "#ffffff26"; for (let x = gx; x < gx + gw; x += w / 22) c.fillRect(x, gy, w / 60, gh); c.restore();
    c.beginPath(); c.roundRect(gx, gy, gw, gh, 6); c.lineWidth = line * 3.2; c.strokeStyle = INK; c.stroke(); c.lineWidth = line * 1.6; c.strokeStyle = css(hall.trim); c.stroke();
    box(l + w * 0.36, top + t * 0.64, r - w * 0.36, top + t * 0.69, css(hall.brass), 5); for (const x of [0.14, 0.54]) box(l + w * x, top + t * 0.74, l + w * (x + 0.32), top + t * 0.93, css(hall.deep), 4, line * 0.7);
    c.beginPath(); c.arc(r - w * 0.12, top + t * 0.665, w * 0.055, 0, 7); c.fillStyle = css(hall.brass); c.fill(); c.lineWidth = line; c.strokeStyle = INK; c.stroke();
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(l - f / 2 + ((w + f) * i) / 8, top - f * 0.5 + Math.sin((i / 8) * Math.PI) * f * 0.7, f * 0.26, 0, 7); c.fillStyle = BULBS[i % 5]!; c.fill(); c.lineWidth = line * 0.6; c.stroke(); }
  }
  if (scene === "wrong") { // all over you, but you can still see their face
    const [x, y] = faceAt(p, W, H, true), k = Math.min(W * 0.42, H * 0.24); c.beginPath(); c.rect(0, 0, W, H); for (let i = 0; i <= 120; i++) { const a = -(i / 120) * Math.PI * 2, q = k * (1 + 0.07 * Math.sin(a * 5) + 0.05 * Math.sin(a * 9 + 1)); c[i ? "lineTo" : "moveTo"](x + Math.cos(a) * q, y - k * 0.3 + Math.sin(a) * q * 1.15); } c.closePath(); c.fillStyle = "#7ed321"; c.fill("evenodd"); c.lineWidth = line * 1.6; c.strokeStyle = css(mix(0x7ed321, 0x14213d, 0.45)); c.stroke();
  }
}
