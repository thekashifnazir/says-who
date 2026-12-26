/** What a guest's colours are and what's written on them. The 3D one and the drawn ones share it, so they can't come out as different people. */
import type { GuestLook } from "../shared/guest";

export const SKIN = [0xffdcc2, 0xffc7a1, 0xe8b083, 0xc98a5a, 0xa5653f, 0x7d4a31], NOSE = [0xffb096, 0xff9a7c, 0xd98f62, 0xb27044, 0x8f4f30, 0x693a25];
export const HAIR = [0x2a2140, 0x5b3a2a, 0xa8602f, 0xe07a3c, 0xf0cc68, 0xe9e6f5];
export const TOP = [0xf3b32f, 0xf0604a, 0x6db8f5, 0x4fae6e, 0x8a68e0, 0xff8fc0, 0x2fa39c, 0xf3e3c0];
export const CREAM = 0xfff3df;
/** Somebody, before we know who. */
export const PLAIN: GuestLook = { head: "round", hair: "none", hat: "none", face: "none", top: "jumper", holds: "parcel", pet: "none", skin: 1, hairColour: 0, topColour: 2 };
export const mix = (a: number, b: number, k: number) => [16, 8, 0].reduce((sum, s) => { const x = (a >> s) & 255, y = (b >> s) & 255; return sum | (Math.round(x + (y - x) * k) << s); }, 0);
/** The colour that goes with the one they're wearing: hats, books, bags. Never the same one. */
export const other = (k: GuestLook) => TOP[(k.topColour + 3 + (k.hairColour % 3)) % 7]!;
/** What they love, ready to print. Letters and spaces only, and short enough to read from across the road. */
export const loves = (k: GuestLook) => { const all = (k.love ?? "").toUpperCase().replace(/[^\p{L}\d &'-]/gu, "").trim(); return all.length <= 13 ? all : (all.split(" ").findLast((w) => w.length > 2 && w.length <= 13) ?? all.slice(0, 13)); };

/** Handwriting nobody could read. */
export function scribble(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ink = "#14213d") {
  c.strokeStyle = ink; c.lineWidth = Math.max(2, h * 0.24); c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(x, y);
  for (let i = 0; i < 9; i++) c.quadraticCurveTo(x + (w * (i + 0.35)) / 9, y - h * (i % 3 ? 0.75 : 1.15), x + (w * (i + 1)) / 9, y + h * (i % 2 ? 0.25 : -0.15));
  c.stroke();
}
export function heart(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  c.fillStyle = color; c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 2, y - r * 0.3, x - r * 0.8, y - r * 1.5, x, y - r * 0.45); c.bezierCurveTo(x + r * 0.8, y - r * 1.5, x + r * 2, y - r * 0.3, x, y + r); c.fill();
}
