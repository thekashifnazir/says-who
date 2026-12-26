/**
 * A guest, drawn flat: for the round pictures on buttons and the phone, the front of their Christmas card, and a phone that can't
 * do 3D. It's the same recipe and the same measurements as the 3D one in studio/guest.ts (there one's 1, here it's 100), so
 * they're recognisably the same person. Nothing's fetched, and three.js isn't needed.
 */
import type { Ending } from "../shared/game";
import { kind, type GuestLook } from "../shared/guest";
import { CREAM, HAIR, heart, loves, mix, NOSE, other, scribble, SKIN, TOP } from "./guestpaint";

type C = CanvasRenderingContext2D;
export type Mood = "warm" | "happy" | "fishy" | "hurt" | "awkward";
/** How they took it, for the card. */
export const TOOK: Record<Ending, Mood> = { right: "happy", wrong: "fishy", caught: "hurt", silent: "awkward" };
const INK = 0x14213d, WHITE = 0xffffff, CORAL = 0xff6f57, SKY = 0x83cdff, YELLOW = 0xffe04a, WOOD = 0xb9774a, TIN = 0xc9d4ff, LEAF = 0x43a85f, PINK = 0xff9fb4, BRASS = 0xffc93c;
const css = (n: number) => `#${n.toString(16).padStart(6, "0")}`, BOTH = [-1, 1] as const;

/** Fills whatever path `go` makes, and inks round it. */
function ink(c: C, fill: number | null, line: number, go: () => void) { c.beginPath(); go(); if (fill !== null) { c.fillStyle = css(fill); c.fill(); } if (line) { c.lineWidth = line; c.lineJoin = c.lineCap = "round"; c.strokeStyle = css(INK); c.stroke(); } }
/** A rounded square: the shape everything here's made of. */
function blob(c: C, x: number, y: number, w: number, h: number, n: number, turn = 0, taper = 0) {
  const co = Math.cos(turn), si = Math.sin(turn);
  for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2, u = Math.cos(a), v = Math.sin(a), py = Math.sign(v) * Math.abs(v) ** (2 / n), px = Math.sign(u) * Math.abs(u) ** (2 / n) * (1 - taper * py), X = px * w, Y = py * h; c[i ? "lineTo" : "moveTo"](x + X * co - Y * si, y + X * si + Y * co); }
  c.closePath();
}
const put = (c: C, x: number, y: number, turn: number, go: () => void) => { c.save(); c.translate(x, y); c.rotate(turn); go(); c.restore(); };
const inside = (c: C, shape: () => void, go: () => void) => { c.save(); c.beginPath(); shape(); c.clip(); go(); c.restore(); };

type Head = { W: number; H: number; n: number; k: number; eyeX: number; eyeY: number; eye: number; brow: number; mouth: number; wide: number; nose: [number, number] };
const HEADS: Record<GuestLook["head"], Head> = {
  round: { W: 85, H: 82, n: 2.2, k: 0, eyeX: 29, eyeY: -13, eye: 18.5, brow: -41, mouth: 43, wide: 36, nose: [18, 15] },
  tall: { W: 71, H: 93, n: 2.6, k: 0, eyeX: 25.5, eyeY: -13, eye: 17, brow: -42, mouth: 51, wide: 30, nose: [11.5, 21] },
  square: { W: 85, H: 78, n: 3.4, k: 0, eyeX: 31, eyeY: -12, eye: 18, brow: -38, mouth: 41, wide: 41, nose: [19, 14] },
  pear: { W: 76, H: 85, n: 2.4, k: -0.17, eyeX: 25.5, eyeY: -17, eye: 17, brow: -44, mouth: 42, wide: 38, nose: [14, 13] },
};

function eyes(c: C, h: Head, mood: Mood) {
  const { eyeX, eyeY, eye } = h, up = mood === "hurt" || mood === "awkward" ? 1.12 : 1;
  for (const q of BOTH) {
    const x = q * eyeX;
    if (mood === "happy") ink(c, null, 7, () => { c.moveTo(x - eye * 0.95, eyeY + 6); c.quadraticCurveTo(x, eyeY - 20, x + eye * 0.95, eyeY + 6); });
    else {
      const ball = () => c.ellipse(x, eyeY, eye * up, eye * 1.08 * up, 0, 0, 7);
      ink(c, WHITE, 5, ball);
      inside(c, ball, () => { const dx = mood === "awkward" ? 8 : 3, dy = mood === "awkward" ? 5 : 1; ink(c, INK, 0, () => c.arc(x + dx, eyeY + dy, eye * 0.5, 0, 7)); ink(c, WHITE, 0, () => c.arc(x + dx + 3, eyeY + dy - 4, eye * 0.16, 0, 7)); });
    }
  }
}
function lids(c: C, h: Head, skin: number) { // half shut, and flat along the bottom of the lid
  for (const q of BOTH) { const x = q * h.eyeX; inside(c, () => c.ellipse(x, h.eyeY, h.eye + 2.5, h.eye * 1.08 + 2.5, 0, 0, 7), () => { c.fillStyle = css(skin); c.fillRect(x - 30, h.eyeY - 30, 60, 27); }); ink(c, null, 5, () => { c.moveTo(x - h.eye, h.eyeY - 3); c.lineTo(x + h.eye, h.eyeY - 3); }); }
}
function brows(c: C, h: Head, mood: Mood) {
  const fishy = mood === "fishy";
  for (const q of BOTH) {
    const lift = fishy ? (q > 0 ? -9 : 8) : mood === "hurt" ? -8 : mood === "happy" ? -6 : 0, tilt = fishy ? (q > 0 ? -0.12 : 0.24) : mood === "hurt" || mood === "awkward" ? q * 0.28 : q * 0.08;
    put(c, q * h.eyeX, h.brow + lift + 2, tilt, () => ink(c, INK, 5, () => { c.moveTo(-17, 3); c.quadraticCurveTo(0, fishy && q > 0 ? -15 : -10, 17, 3); c.quadraticCurveTo(0, fishy && q > 0 ? -4 : -1, -17, 3); }));
  }
}
function lips(c: C, h: Head, mood: Mood) {
  const { mouth: y, wide: w } = h;
  if (mood === "happy") { const open = () => { c.moveTo(-w, y - 9); c.quadraticCurveTo(0, y - 1, w, y - 9); c.quadraticCurveTo(w * 0.85, y + 24, 0, y + 25); c.quadraticCurveTo(-w * 0.85, y + 24, -w, y - 9); }; ink(c, INK, 5, open); inside(c, open, () => { ink(c, 0xff8f7d, 0, () => c.ellipse(0, y + 24, w * 0.6, 10, 0, 0, 7)); c.fillStyle = "#fff"; c.fillRect(-w * 0.8, y - 14, w * 1.6, 15); }); }
  else if (mood === "awkward") ink(c, INK, 4, () => c.ellipse(6, y, 7, 9, 0, 0, 7));
  else ink(c, null, 7, () => { c.moveTo(-w * 0.8, y + (mood === "fishy" ? 5 : mood === "hurt" ? 5 : -7)); c.quadraticCurveTo(mood === "fishy" ? -6 : 0, y + (mood === "warm" ? 13 : -8), w * 0.8, y + (mood === "fishy" ? 2 : mood === "hurt" ? 5 : -7)); });
}

function hair(c: C, k: GuestLook, h: Head, colour: number, tie: number, covered: boolean, layer: "back" | "front") {
  const { W, H } = h, kind = k.hair, y = h.brow - 31;
  if (kind === "none") return;
  if (layer === "back") {
    if (kind === "wisps") { for (const q of BOTH) for (const [x, yy, r] of [[0.98, -6, 20], [0.94, -28, 16]] as const) ink(c, colour, 5, () => c.arc(q * x * W, yy, r, 0, 7)); return; }
    if (kind === "long") ink(c, colour, 7, () => blob(c, 0, 14, W * 1.24, H * 1.12, 2.7));
    if (kind === "bun" && !covered) ink(c, colour, 6, () => c.arc(0, -H - 40, 31, 0, 7));
    ink(c, colour, 7, () => (covered ? blob(c, 0, -10, W * 1.07, H * 0.6, 2.5) : blob(c, 0, -H * 0.4, W * 1.1, H * 0.8, 2.5)));
    if (kind === "curly") for (const q of BOTH) for (const [x, yy, r] of [[1.0, -30, 23], [1.08, 0, 23], [0.98, 28, 20]] as const) ink(c, colour, 5, () => c.arc(q * x * W, yy, r, 0, 7));
    return;
  }
  if (kind === "long") for (const q of BOTH) ink(c, colour, 5, () => blob(c, q * (W + 1), 20, 20, H * 0.86, 2.4));
  if (kind !== "wisps" && kind !== "long" && kind !== "curly" && (covered || kind === "short")) for (const q of BOTH) ink(c, colour, 4, () => blob(c, q * W * 0.97, -20, 9, 21, 2.5));
  if (covered) return;
  if (kind === "wisps") for (const [x, r] of [[-12, -0.5], [2, -0.05], [16, 0.45]] as const) put(c, x, -H - 8, r, () => ink(c, colour, 4, () => c.roundRect(-4, -22, 8, 34, 4)));
  if (kind === "curly") for (const [x, yy, r] of [[0, 1.12, 32], [-0.56, 0.74, 27], [0.58, 0.72, 27], [-0.2, 0.94, 29], [0.22, 0.95, 30]] as const) ink(c, colour, 5, () => c.arc(x * W * 1.2, -yy * H * 1.05, r, 0, 7));
  if (kind === "short") ink(c, colour, 5, () => blob(c, 3, -H * 0.92, W * 0.8, 20, 2.8, 0.05));
  if (kind === "bun") ink(c, colour, 5, () => blob(c, 0, -H * 0.84, W * 0.74, 17, 2.4));
  if (kind === "long") for (const q of BOTH) ink(c, colour, 5, () => blob(c, q * W * 0.4, -H * 0.83, W * 0.54, 18, 2.3, q * 0.42));
  if (kind === "quiff") { ink(c, colour, 5, () => blob(c, 5, -H * 0.98, W * 0.76, 25, 2.3, 0.12)); ink(c, colour, 5, () => blob(c, 30, -H * 1.18, 32, 23, 2.2, 0.5)); }
  if (kind === "fringe") { ink(c, colour, 5, () => blob(c, 0, y - 15, W * 0.92, 25, 2.8)); for (const x of [-0.44, -0.15, 0.15, 0.44]) ink(c, colour, 4, () => blob(c, x * W * 1.05, y + 1, 17, 13, 2.3)); }
  if (kind === "rollers") for (const [x, yy, r] of [[-26, -1.2, -0.2], [26, -1.2, 0.2], [-42, -0.92, -0.3], [42, -0.92, 0.3], [0, -1.02, 0]] as const) put(c, x, yy * H, r, () => { ink(c, tie, 4, () => c.roundRect(-19, -15, 38, 30, 6)); ink(c, colour, 4, () => c.roundRect(-8, -17, 16, 34, 5)); });
}

function hat(c: C, k: GuestLook, h: Head, tint: number, felt: number) {
  const kind = k.hat, y = h.brow - (kind === "hardhat" ? 41 : kind === "headband" || kind === "goggles" ? 31 : 35), t = Math.min(0.97, Math.abs((y + 10) / h.H)), r = h.W * (1 + h.k * t) * (1 - t ** h.n) ** (1 / h.n) + 11, box = (fill: number, x: number, yy: number, w: number, hh: number, rr = 6, line = 5) => ink(c, fill, line, () => c.roundRect(x, yy, w, hh, rr));
  switch (kind) {
    case "crown": put(c, 3, y - 4, -0.09, () => ink(c, tint, 6, () => { c.moveTo(-r, 12); for (let i = 0; i <= 8; i++) c.lineTo((i / 4 - 1) * r * 1.04, i % 2 ? -22 : -52); c.lineTo(r, 12); c.quadraticCurveTo(0, 20, -r, 12); })); return;
    case "bobble": ink(c, CREAM, 5, () => c.arc(2, y - 70, 21, 0, 7)); ink(c, tint, 7, () => blob(c, 0, y - 14, r, 46, 2.4)); box(CREAM, -r * 1.07, y - 14, r * 2.14, 27, 13); return;
    case "cap": ink(c, tint, 7, () => blob(c, 0, y - 12, r, 42, 2.4)); ink(c, tint, 5, () => blob(c, 0, y + 6, r * 0.8, 10, 2.4)); ink(c, CREAM, 4, () => c.arc(0, y - 54, 6, 0, 7)); return;
    case "beret": box(mix(tint, INK, 0.35), -r, y - 9, r * 2, 17, 8); ink(c, tint, 7, () => blob(c, -10, y - 22, r * 1.27, 22, 2.2, -0.19)); return;
    case "chef": for (const [x, yy, q] of [[0, -66, 42], [-50, -48, 33], [50, -48, 33], [0, -58, 38]] as const) ink(c, WHITE, 6, () => c.arc((x * r) / 85, y + yy, q, 0, 7)); box(WHITE, -r, y - 27, r * 2, 35, 4, 6); return;
    case "hardhat": ink(c, YELLOW, 7, () => blob(c, 0, y - 6, r * 1.02, 46, 2.4)); box(0xffbf46, -14, y - 56, 28, 50, 12, 4); box(YELLOW, -r * 1.18, y - 3, r * 2.36, 11); return;
    case "trilby": ink(c, felt, 7, () => blob(c, 0, y - 32, r * 0.88, 36, 3)); box(INK, -r * 0.9, y - 20, r * 1.8, 16, 4, 0); ink(c, felt, 6, () => blob(c, 0, y, r * 1.36, 8, 2.3)); return;
    case "headband": box(tint, -r + 6, y - 6, r * 2 - 12, 18, 8); return;
    case "goggles": box(INK, -r + 6, y - 4, r * 2 - 12, 15, 6, 0); for (const q of BOTH) { ink(c, tint, 5, () => c.arc(q * 25, y - 5, 23, 0, 7)); ink(c, SKY, 0, () => c.arc(q * 25, y - 5, 15, 0, 7)); }
  }
}

/** What they love in big letters, over their name in terrible ones. */
function sticker(c: C, love: string, hue: string, w: number) {
  const h = w * 0.7; c.save(); c.translate(-w / 2, -h / 2); c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = hue; c.fillRect(0, 0, w, h * (love ? 0.62 : 0.28));
  if (love) { c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `${w * 0.15}px "Bagel Fat One", sans-serif`; c.fillText("I", w * 0.37, h * 0.17); heart(c, w * 0.55, h * 0.17, w * 0.075, "#fff"); c.font = `${Math.min(w * 0.21, (w * 1.33) / love.length)}px "Bagel Fat One", sans-serif`; c.fillText(love, w / 2, h * 0.44); }
  scribble(c, w * 0.13, h * (love ? 0.85 : 0.7), w * 0.74, w * (love ? 0.085 : 0.17)); c.restore();
}
function thing(c: C, k: GuestLook, colour: number, love: string, hue: string) {
  const box = (fill: number, x: number, y: number, w: number, h: number, r = 5, line = 6) => ink(c, fill, line, () => c.roundRect(x, y, w, h, r)), tag = (x: number, y: number, w: number) => put(c, x, y, 0, () => sticker(c, love, hue, w)), leaf = (x: number, y: number, r: number) => ink(c, LEAF, 4, () => blob(c, x, y, 8, 34, 2, r));
  switch (k.holds) {
    case "parcel": box(0xd09a5e, -52, -38, 104, 76); box(0xf0d9a8, -45, -36, 14, 72, 0, 0); return tag(10, 0, 72);
    case "mug": ink(c, null, 12, () => c.arc(34, 0, 14, 0, 7)); box(WHITE, -31, -27, 62, 54, 8); return tag(0, 0, 54);
    case "clipboard": box(WOOD, -37, -47, 74, 94); box(WHITE, -32, -34, 64, 76, 2, 0); box(TIN, -13, -53, 26, 13, 4, 4); return tag(0, -6, 60);
    case "toolbox": ink(c, null, 9, () => c.arc(0, -29, 24, Math.PI, 0)); box(CORAL, -53, -29, 106, 58, 9); return tag(4, 1, 66);
    case "tray": for (const [x, t] of [[-36, PINK], [0, CREAM], [36, 0xc9a2ff]] as const) { box(CORAL, x - 11, -22, 22, 18, 4, 4); ink(c, t, 4, () => blob(c, x, -27, 16, 11, 2.1)); ink(c, CORAL, 0, () => c.arc(x, -38, 4, 0, 7)); } box(TIN, -66, -5, 132, 9, 4); return tag(0, 24, 62);
    case "instrument": put(c, 0, 0, -0.5, () => { box(0x6b3d2b, -7, -124, 14, 100, 3, 5); box(0x6b3d2b, -11, -138, 22, 26, 4, 5); ink(c, 0xe8964a, 6, () => blob(c, 0, -18, 29, 27, 2.2)); ink(c, 0xe8964a, 6, () => blob(c, 0, 24, 40, 36, 2.2)); ink(c, 0xe8964a, 0, () => blob(c, 0, 2, 22, 20, 2)); ink(c, INK, 0, () => c.arc(0, -10, 12, 0, 7)); tag(0, 27, 50); }); return;
    case "ball": ink(c, CREAM, 6, () => c.arc(0, 0, 46, 0, 7)); for (const [x, y] of [[-33, -23], [33, -23], [0, -40], [-25, 33], [25, 33]] as const) inside(c, () => c.arc(0, 0, 43, 0, 7), () => ink(c, colour, 0, () => blob(c, x, y, 10, 10, 2.6))); return tag(0, 1, 54);
    case "book": box(CREAM, -34, -43, 74, 90, 4); box(colour, -37, -46, 72, 92); return tag(-1, -8, 60);
    case "plant": ink(c, LEAF, 6, () => blob(c, 0, -64, 20, 42, 2.4)); for (const [q, y] of [[-1, -62], [1, -74]] as const) { ink(c, LEAF, 5, () => { c.roundRect(q > 0 ? 16 : -42, y - 8, 26, 16, 8); }); ink(c, LEAF, 5, () => c.roundRect(q * 34 - 8, y - 24, 16, 32, 8)); } ink(c, PINK, 4, () => c.arc(2, -109, 9, 0, 7)); ink(c, CORAL, 6, () => { c.moveTo(-34, -23); c.lineTo(34, -23); c.lineTo(26, 23); c.lineTo(-26, 23); c.closePath(); }); return tag(0, 1, 50);
    case "bag": put(c, -20, -56, -0.24, () => box(0xe9ab5c, -9, -40, 18, 80, 9, 4)); leaf(10, -56, 0.1); leaf(24, -56, 0.36); box(colour, -43, -42, 86, 84, 6); return tag(0, 0, 70);
    case "umbrella": ink(c, null, 9, () => c.arc(11, -20, 11, Math.PI, 0)); box(WOOD, -4, -20, 8, 40, 3, 4); ink(c, colour, 6, () => { c.moveTo(-22, 12); c.lineTo(22, 12); c.lineTo(0, 112); c.closePath(); }); box(WHITE, -40, 20, 56, 40, 3, 5); return tag(-12, 40, 52);
    case "basket": ink(c, null, 9, () => c.arc(0, -22, 45, Math.PI, 0)); for (const x of [-26, 0, 25]) ink(c, x ? CREAM : 0xf5c79a, 4, () => blob(c, x, -32, 12, 16, 2)); ink(c, 0xd9a25c, 6, () => blob(c, 0, 0, 54, 33, 3)); box(WOOD, -57, -30, 114, 11, 5, 5); return tag(0, 4, 60);
  }
}

/** All their animals sit up straight for a drawing. */
function pet(c: C, kind: GuestLook["pet"], n: number, pocket: number) {
  const eyes = (x: number, y: number, r: number) => { for (const q of BOTH) { ink(c, WHITE, 3, () => c.arc(q * x, y, r, 0, 7)); ink(c, INK, 0, () => c.arc(q * x + 1, y + 1, r * 0.6, 0, 7)); } }, dab = (fill: number, x: number, y: number, r: number, line = 0) => ink(c, fill, line, () => c.arc(x, y, r, 0, 7)), lump = (fill: number, x: number, y: number, w: number, h: number, line = 5, turn = 0) => ink(c, fill, line, () => blob(c, x, y, w, h, 2.3, turn));
  switch (kind) {
    case "dog": { const a = [0xc98a4b, 0xf3e3cf, 0x8a6250][n % 3]!, b = [0x8f5a2c, 0xc98a4b, 0x4f352c][n % 3]!; lump(a, 2, 2, 36, 30); lump(a, -4, -40, 31, 29); for (const q of BOTH) { lump(b, -4 + q * 31, -47, 10, 21, 4, q * -0.4); lump(a, q * 15, 14, 9, 12, 4); } put(c, -4, -40, 0, () => { lump(CREAM, 0, 9, 17, 12, 4); lump(PINK, 2, 23, 6, 9, 3); dab(INK, 0, 2, 6); eyes(12, -8, 7); }); return; }
    case "rabbit": { const a = [0xfffaf4, 0xd9c2ab, 0xaaa0b2][n % 3]!; for (const [x, r] of [[-15, -0.16], [15, 0.9]] as const) put(c, x, -54, r, () => { lump(a, 0, -24, 9, 27, 4); lump(PINK, 0, -24, 4, 18, 0); }); lump(a, 0, 2, 32, 30); lump(a, -3, -36, 27, 26); for (const q of BOTH) lump(a, q * 13, 12, 9, 10, 4); put(c, -3, -36, 0, () => { eyes(12, -7, 6.5); ink(c, WHITE, 3, () => c.roundRect(-4, 8, 8, 8, 1)); dab(PINK, 0, 3, 4.5); }); return; }
    case "cat": { const a = [0xf2a04e, 0x8d93ad, 0x5b5375][n % 3]!, b = mix(a, WHITE, 0.45); lump(a, -20, 30, 7, 28, 4); lump(a, 0, 0, 33, 24); for (const q of BOTH) ink(c, a, 4, () => { c.moveTo(2 + q * 27, -58); c.lineTo(2 + q * 6, -50); c.lineTo(2 + q * 27, -34); c.closePath(); }); lump(a, 2, -30, 29, 24); for (const x of [-5, 14]) lump(b, x, 15, 8, 8, 4); put(c, 2, -30, 0, () => { lump(b, 0, 9, 12, 8, 0); dab(PINK, 0, 4, 3.5); for (const q of BOTH) { ink(c, WHITE, 3, () => { c.arc(q * 12, -4, 7, 0, Math.PI); c.closePath(); }); dab(INK, q * 12, -1, 3); } }); return; }
    case "bird": { const a = [0x4fc46a, 0x55b6f2, 0xff7d63][n % 3]!; lump(mix(a, INK, 0.2), 0, 28, 7, 20, 4); lump(YELLOW, 0, -56, 5, 13, 4); lump(a, 0, 0, 20, 25); lump(mix(a, WHITE, 0.6), 0, 3, 12, 16, 0); for (const q of BOTH) lump(mix(a, INK, 0.2), q * 20, 2, 6, 18, 4, q * -0.12); lump(a, 0, -32, 20, 20); put(c, 0, -32, 0, () => { eyes(9, -5, 6); ink(c, BRASS, 3, () => { c.moveTo(-7, 2); c.lineTo(7, 2); c.lineTo(0, 15); c.closePath(); }); }); return; }
    case "ferret": { const a = [0xf3e2c6, 0xd6ab7e, 0xfffaf2][n % 3]!, b = [0x7a5138, 0x5a3726, 0xd8b48c][n % 3]!; lump(b, 0, 16, 13, 30); for (const q of BOTH) dab(a, q * 15, -27, 6, 4); lump(a, 0, -13, 21, 18); lump(b, 0, -17, 18, 7, 0); lump(0xfffaf2, 0, -7, 9, 6, 0); eyes(8.5, -17, 4.8); dab(PINK, 0, -10, 3); ink(c, pocket, 5, () => c.roundRect(-27, 16, 54, 40, 6)); for (const q of BOTH) lump(b, q * 13, 15, 6, 8, 3); return; }
    case "fish": { const a = [0xff8a3c, 0xff6fa0, 0xffd24a][n % 3]!; dab(0xdff1ff, 0, 0, 41, 6); inside(c, () => c.arc(0, 0, 38, 0, 7), () => { c.fillStyle = "#a8dbff"; c.fillRect(-45, -14, 90, 60); for (const [x, q] of [[-14, CORAL], [2, WHITE], [16, YELLOW]] as const) dab(q, x, 31, 6); }); ink(c, a, 4, () => { c.moveTo(-10, 2); c.lineTo(-26, -8); c.lineTo(-26, 12); c.closePath(); }); lump(a, 2, 2, 16, 12, 4); dab(WHITE, 9, -1, 5, 2); dab(INK, 10, -1, 2.6); ink(c, WHITE, 5, () => c.ellipse(0, -34, 27, 6, 0, 0, 7)); }
  }
}

function clothes(c: C, k: GuestLook, colour: number, body: () => void) {
  const top = k.top, dark = mix(colour, INK, 0.28), shirt = colour === TOP[7] ? SKY : 0xfffdf8, line = (y0: number, y1: number, fill: number, h = 0) => { c.fillStyle = css(fill); c.fillRect(-130, y0, 260, h || y1 - y0); };
  const vee = (fill: number, w: number, y: number) => ink(c, fill, 5, () => { c.moveTo(-w, -115); c.lineTo(0, y); c.lineTo(w, -115); c.closePath(); }), bar = (fill: number, x: number, y: number, w: number, h: number) => ink(c, fill, 5, () => c.rect(x, y, w, h)), dots = (fill: number, x: number, ...ys: number[]) => { for (const y of ys) ink(c, fill, 3, () => c.arc(x, y, 6.5, 0, 7)); }, seam = () => ink(c, null, 4, () => { c.moveTo(0, -10); c.lineTo(0, 118); });
  inside(c, body, () => {
    c.translate(0, -106);
    if (top === "cardigan") { seam(); vee(shirt, 42, 0); dots(dark, 13, 20, 50, 80); }
    if (top === "suit") { seam(); vee(WHITE, 38, 10); ink(c, colour, 5, () => { c.moveTo(-10, -100); c.lineTo(10, -100); c.lineTo(10, -20); c.lineTo(0, -6); c.lineTo(-10, -20); c.closePath(); }); dots(INK, 12, 40, 72); }
    if (top === "whitecoat") { seam(); vee(colour, 40, 5); dots(INK, 12, 40, 72); }
    if (top === "uniform") { seam(); ink(c, INK, 0, () => { c.moveTo(-10, -100); c.lineTo(10, -100); c.lineTo(10, -20); c.lineTo(0, -6); c.lineTo(-10, -20); c.closePath(); }); dots(BRASS, 13, 20, 50, 80); }
    if (top === "jumper") { line(-42, -33, CREAM); line(34, 43, CREAM); for (let i = -3; i <= 3; i++) ink(c, CREAM, 0, () => blob(c, i * 25, 0, 9, 13, 1.4)); }
    if (top === "waistcoat" || top === "hivis") { const lime = top === "hivis", drop = lime ? 55 : 80; for (const q of BOTH) ink(c, lime ? 0xe3f04a : colour, 5, () => { c.moveTo(q * 2, -98 + drop); c.lineTo(q * 80, -98); c.lineTo(q * 90, lime ? 98 : 96); c.lineTo(q * 2, lime ? 98 : 88); c.closePath(); }); if (lime) for (const y of [12, 56]) bar(0xdfe6f5, -130, y, 260, 17); else dots(BRASS, 10, 5, 33, 60); }
    if (top === "apron") { for (const q of BOTH) bar(colour, q * 47 - 8, -120, 16, 80); bar(colour, -62, -52, 124, 170); bar(dark, -34, 28, 68, 44); }
    if (top === "overalls") { for (const q of BOTH) bar(colour, q * 50 - 9, -120, 18, 95); bar(colour, -130, 50, 260, 80); bar(colour, -66, -34, 132, 170); c.fillStyle = css(colour); c.fillRect(-64, 47, 128, 60); bar(dark, -27, -12, 54, 34); for (const q of BOTH) dots(BRASS, q * 50, -26); }
  });
}

/** Draws them standing with their feet about here and their head 280 above, at a hundred to one of studio/guest.ts. */
export function drawGuest(c: C, look: GuestLook, { she = false, mood = "warm" as Mood, legs: long = 95 } = {}) {
  const k = kind(look), h = HEADS[k.head], n = k.skin * 7 + k.hairColour * 5 + k.topColour * 3 + k.head.length + k.hair.length * 2 + k.holds.length, skin = SKIN[k.skin]!, locks = HAIR[k.hairColour]!, colour = TOP[k.topColour]!, two = other(k), love = loves(k), hue = ["#f0503c", "#2742a6", "#1f8a83"][n % 3]!;
  const [bw, bn, bt] = ({ round: [105, 2.4, -0.08], tall: [95, 2.7, 0.04], square: [103, 2.9, 0.1], pear: [103, 2.45, -0.12] } as const)[k.head], covered = !["none", "headband", "goggles"].includes(k.hat), cloth = ({ suit: mix(colour, INK, 0.45), whitecoat: 0xfbfcff, waistcoat: 0xfffdf8, apron: 0xe3ecff, overalls: colour === TOP[7] ? SKY : 0xfffdf8 } as Partial<Record<GuestLook["top"], number>>)[k.top] ?? colour;
  const legs = k.top === "overalls" ? colour : k.top === "suit" || k.top === "waistcoat" ? mix(colour, INK, 0.62) : 0x2a3a78, up = 198 + h.H * 0.99, body = () => blob(c, 0, -106, bw, 121, bn, 0, bt), hips = bw * 0.92;
  c.save();
  if (k.hair === "long") put(c, 0, -up, 0, () => hair(c, k, h, locks, two, covered, "back"));
  ink(c, legs, 7, () => c.roundRect(-hips, -53, hips * 2, long, 24)); ink(c, cloth, 8, body); clothes(c, k, colour, body);
  ink(c, skin, 5, () => c.roundRect(-34, -232, 68, 38, 12));
  if (k.top === "jumper") ink(c, mix(colour, INK, 0.28), 5, () => c.roundRect(-50, -222, 100, 24, 12));
  else if (k.top !== "hivis") for (const q of BOTH) ink(c, k.top === "whitecoat" ? 0xe7ebfb : k.top === "uniform" ? mix(colour, WHITE, 0.55) : ["cardigan", "apron", "overalls"].includes(k.top) && colour === TOP[7] ? SKY : WHITE, 4, () => blob(c, q * 25, -203, 27, 14, 3, q * -0.4));
  if (k.top === "waistcoat") { for (const q of BOTH) ink(c, CORAL, 5, () => blob(c, q * 17, -193, 19, 13, 1.8, q * -0.12)); ink(c, CORAL, 4, () => c.arc(0, -193, 7.5, 0, 7)); }
  const arm = (q: number, x: number, y: number) => { const go = (w: number, fill: number) => { c.beginPath(); c.moveTo(q * (bw - 20), -168); c.quadraticCurveTo(q * (bw + 22), -120, x, y); c.lineWidth = w; c.lineCap = "round"; c.strokeStyle = css(fill); c.stroke(); }; go(44, INK); go(32, cloth); ink(c, skin, 5, () => c.arc(x, y, 22, 0, 7)); }, busy = ["dog", "rabbit", "fish"].includes(k.pet), pocket = k.pet === "ferret";
  put(c, busy ? 37 : pocket ? -42 : 47, busy || pocket ? -170 : -150, 0.07, () => { ink(c, WHITE, 5, () => c.roundRect(-24, -17, 48, 34, 3)); sticker(c, "", hue, 44); });
  if (pocket) put(c, 43, -158, 0, () => pet(c, "ferret", n, mix(cloth, INK, 0.14)));
  arm(-1, -66, -72); put(c, k.holds === "umbrella" || k.holds === "mug" ? -68 : -46, -92, k.holds === "umbrella" ? 0 : -0.06, () => thing(c, k, two, love, hue)); if (k.holds !== "tray") ink(c, skin, 5, () => c.arc(-70, k.holds === "umbrella" ? -82 : -54, 20, 0, 7));
  if (busy) { arm(1, 86, -80); put(c, 90, -122, 0, () => pet(c, k.pet, n, 0)); ink(c, skin, 5, () => c.arc(86, -84, 21, 0, 7)); } else arm(1, 86, -96);
  if (k.pet === "cat" || k.pet === "bird") put(c, (-103 * bw) / 103, k.pet === "cat" ? -200 : -212, 0, () => pet(c, k.pet, n, 0));
  put(c, 0, -up, 0, () => {
    if (k.hair !== "long") hair(c, k, h, locks, two, covered, "back");
    if (k.hair !== "long") for (const q of BOTH) ink(c, skin, 5, () => blob(c, q * (h.W + 5), 3, 14.5, 20, 2.2));
    if (she) for (const q of BOTH) { ink(c, null, 9, () => c.arc(q * (h.W + 9), 34, 9, 0, 7)); c.lineWidth = 4; c.strokeStyle = css(BRASS); c.stroke(); }
    const skull = () => blob(c, 0, 0, h.W, h.H, h.n, 0, h.k), beard = locks === HAIR[0] ? 0x5a4d7d : locks === HAIR[1] ? 0x82573f : locks, hairy = !she && (k.face === "beard" || k.face === "stubble");
    if (hairy && k.face === "beard") ink(c, beard, 7, () => blob(c, 0, h.H * 0.7, h.W * 0.72, h.H * 0.45, 2.3));
    ink(c, skin, 8, skull);
    if (hairy) inside(c, skull, () => ink(c, k.face === "beard" ? beard : mix(skin, INK, 0.2), k.face === "beard" ? 4 : 0, () => { c.moveTo(-h.W - 9, h.mouth - 46); c.bezierCurveTo(-h.W * 0.7, h.mouth - 12, h.W * 0.7, h.mouth - 12, h.W + 9, h.mouth - 46); c.lineTo(h.W + 9, 120); c.lineTo(-h.W - 9, 120); c.closePath(); }));
    if (hairy && k.face === "beard") ink(c, null, 8, skull);
    eyes(c, h, mood); if (mood === "fishy") lids(c, h, skin); brows(c, h, mood); lips(c, h, mood);
    ink(c, NOSE[k.skin]!, 5, () => blob(c, 0, h.eyeY + 23, h.nose[0], h.nose[1], 2.1));
    if (!she && k.face === "moustache") for (const q of BOTH) ink(c, beard, 4, () => blob(c, q * 20, h.mouth - 19, 25, 10.5, 2.2, q * 0.28));
    if (/glass|mono/.test(k.face)) { const big = k.face === "bigglasses", one = k.face === "monocle", r = h.eye * (big ? 1.36 : 1.28); if (!one) ink(c, null, 5, () => { c.moveTo(-8, h.eyeY - 3); c.lineTo(8, h.eyeY - 3); }); for (const q of one ? [1] : BOTH) { c.beginPath(); c.arc(q * h.eyeX * (big ? 1.1 : 1.02), h.eyeY, r, 0, 7); c.strokeStyle = css(INK); c.lineWidth = big ? 14 : one ? 11 : 6; c.stroke(); if (big || one) { c.strokeStyle = css(big ? CORAL : BRASS); c.lineWidth = big ? 8 : 5; c.stroke(); } } if (one) for (let i = 0; i < 6; i++) ink(c, BRASS, 0, () => c.arc(h.eyeX + r + 1 + i * 1.5, h.eyeY + 12 + i * 12, 2.8, 0, 7)); }
    hair(c, k, h, locks, two, covered, "front"); hat(c, k, h, two, mix(locks, 0x8a6a4a, 0.5));
  });
  c.restore();
}

/** Their head and shoulders, filling a square canvas `size` across, for a round button. The background's the button's own. */
export function portrait(c: C, look: GuestLook, size: number, { she = false, mood = "warm" as Mood } = {}) {
  // From the top of the hat to under the collar, so a chef's still got his hat on.
  const k = kind(look), tall = { none: 128, headband: 128, goggles: 132, cap: 132, beret: 132, hardhat: 140, trilby: 150, crown: 146, bobble: 172, chef: 186 }[k.hat] + (k.hat === "none" && ["bun", "curly", "rollers", "wisps", "quiff"].includes(k.hair) ? 22 : 0), span = Math.max(tall + 118, HEADS[k.head].W * 2.6 + 14), scale = size / span;
  c.save(); c.scale(scale, scale); c.translate(span / 2, span - 118 + 198 + HEADS[k.head].H * 0.99); drawGuest(c, k, { she, mood }); c.restore();
}
