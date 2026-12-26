/**
 * Whoever you've forgotten, made up out of parts: any head, with any hair, hat, face, clothes, thing in their hand and animal.
 * Each part's measured off the head or the body it goes on, so they all fit each other. Skin and hair come out of the recipe as
 * numbers that were picked by chance, and nothing in here knows what anybody does for a living.
 */
import * as T from "three";
import { kind, type GuestLook } from "../../shared/guest";
import { CREAM, HAIR, heart, loves, mix, NOSE, other as second, PLAIN, scribble, SKIN, TOP } from "../guestpaint";
import { cloth, hold, Limb, type Looks, type Now, type Pose, printed, trunk } from "./body";
import { Face, type Build, type Surf } from "./face";
import { ball, box, CORAL, ease, flat, frontOf, INK, part, print, put, SKY, squircle, WHITE, words, YELLOW } from "./toys";

const WOOD = 0xb9774a, TIN = 0xc9d4ff, LEAF = 0x43a85f, PINK = 0xff9fb4, BRASS = 0xffc93c, CARDBOARD = 0xd09a5e;
const { sin, cos, abs, max, min, PI } = Math;

type Line = "thick" | "thin" | "none"; type Three = readonly [number, number, number];
/** A part, painted and put somewhere. */
const at = (geo: T.BufferGeometry, color: number | T.Material, x: number, y: number, z: number, line: Line = "thin", turn?: Three) => { const m = put(part(geo, color, { line, cast: line !== "none" }), x, y, z); if (turn) m.rotation.set(...turn); return m; };
const tube = (top: number, bottom: number, h: number, n = 22) => new T.CylinderGeometry(top, bottom, h, n);
const rod = (r: number, l: number) => new T.CapsuleGeometry(r, l, 4, 10);
const ring = (r: number, thick: number, arc = PI * 2) => new T.TorusGeometry(r, thick, 8, 26, arc);
const group = (...x: T.Object3D[]) => { const g = new T.Group(); g.add(...x); return g; };

/** Their name's on everything they own, in handwriting nobody could read. That's the whole trouble. What they love is as clear as day. */
const label = (love: string, hue: string) => printed(print(300, 210, (c) => {
  c.fillStyle = "#fff"; c.fillRect(0, 0, 300, 210); c.fillStyle = hue;
  if (!love) { c.fillRect(0, 0, 300, 60); scribble(c, 24, 134, 250, 44); return; }
  c.fillRect(0, 0, 300, 130); words(c, "I", 112, 36, 46, "#fff"); heart(c, 164, 36, 23, "#fff"); words(c, love, 150, 92, min(64, 400 / love.length), "#fff");
  scribble(c, 40, 172, 220, 26);
}));
const sticker = (ink: T.Material, w: number, x: number, y: number, z: number) => put(new T.Mesh(new T.PlaneGeometry(w, w * 0.7), ink), x, y, z);

/* ---------------- heads ---------------- */
type Skull = { W: number; H: number; D: number; geo: T.BufferGeometry; surf: Surf; face: Build; /** How wide it is at a height. */ half: (y: number) => number };
function skull(kind: GuestLook["head"], big: boolean): Skull {
  const eyes = big ? 1.12 : 1, same = { line: 0.057, tongue: 0xff8f7d, bushy: 1.1 };
  const plain = (W: number, H: number, D: number, n: number, face: Build): Skull => ({ W, H, D, geo: squircle(W, H, D, n), surf: frontOf(W, H, D, n), face, half: (y) => W * max(0.05, 1 - abs(y / H) ** n) ** (1 / n) });
  if (kind === "tall") return plain(0.71, 0.93, 0.7, 2.6, { eyeX: 0.255, eyeY: 0.13, eyeW: 0.165 * eyes, eyeH: 0.18 * eyes, browY: 0.42, mouthY: -0.51, mouthW: 0.3, ...same });
  if (kind === "square") return plain(0.85, 0.78, 0.74, 3.4, { eyeX: 0.31, eyeY: 0.12, eyeW: 0.18 * eyes, eyeH: 0.185 * eyes, browY: 0.38, mouthY: -0.41, mouthW: 0.41, ...same });
  if (kind === "round") return plain(0.85, 0.82, 0.77, 2.2, { eyeX: 0.29, eyeY: 0.13, eyeW: 0.18 * eyes, eyeH: 0.195 * eyes, browY: 0.41, mouthY: -0.43, mouthW: 0.36, ...same });
  const W = 0.76, H = 0.85, D = 0.75, n = 2.4, k = -0.17, { geo, surf } = trunk(W, H, D, n, k);
  return { W, H, D, geo, surf, half: (y) => W * (1 + (k * y) / H) * max(0.05, 1 - abs(y / H) ** n) ** (1 / n), face: { eyeX: 0.255, eyeY: 0.17, eyeW: 0.165 * eyes, eyeH: 0.185 * eyes, browY: 0.44, mouthY: -0.42, mouthW: 0.38, ...same } };
}

/** Under a hat, only what shows below it. */
function hair(kind: GuestLook["hair"], s: Skull, c: number, tie: number, covered: boolean, g: T.Group) {
  const { W, H, D, surf } = s, y = s.face.browY + 0.31, both = (f: (q: number) => void) => { f(-1); f(1); };
  if (kind === "none") return;
  if (kind === "wisps") {
    both((q) => { for (const [x, yy, z, r] of [[0.98, 0.06, -0.24, 0.2], [0.94, 0.28, -0.22, 0.16]] as const) g.add(at(ball(r, 16), c, q * x * W, yy, z)); });
    if (!covered) for (const [x, r] of [[-0.12, 0.5], [0.02, 0.05], [0.16, -0.45]] as const) g.add(at(rod(0.035, 0.3), c, x, H + 0.1, -0.05, "thin", [0, 0, r]));
    return;
  }
  g.add(covered ? at(squircle(W * 1.08, H * 0.6, D * 0.86, 2.5), c, 0, 0.12, -D * 0.4) : at(squircle(W * 1.1, H * 0.8, D * 0.95, 2.5), c, 0, H * 0.4, -D * 0.36, "thick"));
  if (kind === "long") { g.add(at(squircle(W * 1.2, H * 1.1, D * 0.42, 2.7), c, 0, -0.2, -D * 0.55, "thick")); both((q) => g.add(at(squircle(0.21, H * 0.86, 0.3, 2.4), c, q * (W + 0.04), -0.26, 0.08))); }
  if (kind === "curly") both((q) => { for (const [x, yy, z, r] of [[1.0, 0.3, 0, 0.23], [1.08, 0.0, -0.12, 0.23], [0.98, -0.28, -0.22, 0.2]] as const) g.add(at(ball(r, 16), c, q * x * W, yy, z)); });
  if (kind === "short" || (covered && kind !== "long" && kind !== "curly")) both((q) => g.add(at(squircle(0.1, 0.22, 0.2, 2.5), c, q * W * 0.97, 0.2, 0.08)));
  if (covered) return;
  if (kind === "curly") for (const [x, yy, z, r] of [[-0.56, 0.72, 0.16, 0.27], [-0.2, 0.92, 0.26, 0.29], [0.22, 0.93, 0.24, 0.3], [0.58, 0.7, 0.14, 0.27], [0, 1.06, -0.15, 0.34]] as const) g.add(at(ball(r, 18), c, x * (W / 0.8), yy * (H / 0.82), z));
  if (kind === "short") g.add(at(squircle(W * 0.8, 0.2, D * 0.62, 2.8), c, 0.04, H * 0.92, 0.1, "thin", [0.1, 0, -0.05]));
  if (kind === "bun") g.add(at(ball(0.32, 22), c, 0, H + 0.38, -0.12), at(ring(0.2, 0.05), tie, 0, H + 0.15, -0.1, "none", [PI / 2, 0, 0]), at(squircle(W * 0.72, 0.16, 0.34, 2.4), c, 0, H * 0.84, D * 0.34));
  if (kind === "long") both((q) => g.add(at(squircle(W * 0.52, 0.17, 0.32, 2.3), c, q * W * 0.4, H * 0.8, D * 0.42, "thin", [0, 0, q * -0.42])));
  if (kind === "quiff") g.add(at(squircle(W * 0.74, 0.25, 0.4, 2.3), c, 0.05, H * 0.98, 0.24, "thin", [-0.25, 0, -0.12]), at(squircle(0.32, 0.23, 0.3, 2.2), c, 0.3, H * 1.16, 0.34, "thin", [-0.2, 0, -0.5]));
  if (kind === "fringe") { g.add(at(squircle(W * 0.9, 0.24, D * 0.5, 2.8), c, 0, y + 0.12, D * 0.36)); for (const x of [-0.44, -0.15, 0.15, 0.44]) g.add(at(squircle(0.17, 0.15, 0.1, 2.3), c, x * W * 1.05, y - 0.02, surf(x * W, y) + 0.05)); }
  // Halfway through getting ready, and come round anyway.
  if (kind === "rollers") for (const [x, yy, z, r] of [[-0.42, 0.9, 0.3, 0.3], [0, 1.0, 0.34, 0], [0.42, 0.9, 0.3, -0.3], [-0.26, 1.16, -0.05, 0.2], [0.26, 1.16, -0.05, -0.2]] as const) { const at0 = [x * (W / 0.8), yy * (H / 0.82), z] as const, turn = [0, 0, PI / 2 + r] as const; g.add(at(tube(0.16, 0.16, 0.36, 16), tie, ...at0, "thin", turn), at(tube(0.18, 0.18, 0.16, 16), c, ...at0, "thin", turn)); }
}

function hat(kind: GuestLook["hat"], s: Skull, felt: number, tint: number, bald: boolean, g: T.Group) {
  // Clear of the eyebrows, even the one that goes up: that's how you know you're in trouble.
  const y = s.face.browY + (kind === "hardhat" ? 0.41 : kind === "headband" || kind === "goggles" ? 0.31 : 0.35), r = s.half(y - 0.1) + 0.11, d = (r / s.W) * s.D * 1.04, dome = (h: number, k = 1, n = 2.4) => squircle(r * k, h, d * k, n);
  switch (kind) {
    case "crown": { // it's been on since lunch
      const h = new T.CylinderGeometry(r * 1.02, r * 0.98, 0.42, 60, 1, true), p = h.attributes.position!;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, 0.05 + 0.3 * abs((((Math.atan2(p.getX(i), p.getZ(i)) / (PI * 2)) * 10 + 10.5) % 1) * 2 - 1));
      h.computeVertexNormals(); const e = h.clone(), q = e.attributes.position!; for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) * 0.985, q.getY(i) + (q.getY(i) > 0 ? 0.07 : 0), q.getZ(i) * 0.985);
      const paper = at(h, tint, 0.03, y + 0.14, 0, "none", [-0.1, 0, 0.1]); (paper.material as T.Material).side = T.DoubleSide; paper.add(new T.Mesh(e, flat(INK))); paper.scale.z = d / r; g.add(paper); return;
    }
    case "bobble": g.add(at(dome(0.46), tint, 0, y + 0.14, 0, "thick"), at(squircle(r * 1.07, 0.14, d * 1.07, 3), CREAM, 0, y, 0), at(ball(0.21, 18), CREAM, 0.02, y + 0.7, 0)); return;
    case "cap": g.add(at(dome(0.44, 1.02), tint, 0, y + 0.08, -0.02, "thick"), at(squircle(r * 0.72, 0.055, 0.36, 2.6), tint, 0, y - 0.02, d + 0.1, "thin", [0.12, 0, 0]), at(ball(0.06, 10), CREAM, 0, y + 0.53, -0.02)); return;
    case "beret": g.add(at(squircle(r * 1.27, 0.21, d * 1.24, 2.2), tint, -0.1, y + 0.2, 0, "thick", [-0.08, 0, 0.19]), at(squircle(r * 1.02, 0.08, d * 1.02, 3), mix(tint, INK, 0.35), 0, y + 0.02, 0), at(rod(0.04, 0.1), tint, -0.16, y + 0.45, 0, "thin", [0, 0, 0.2])); return;
    case "chef": { const band = at(tube(r * 0.98, r * 0.95, 0.34, 30), WHITE, 0, y + 0.1, 0, "thick"); band.scale.z = d / r; g.add(band); for (const [x, yy, z, q] of [[-0.42, 0.5, 0.1, 0.33], [0.42, 0.5, 0.1, 0.33], [0, 0.6, 0.26, 0.36], [0, 0.66, -0.2, 0.42]] as const) g.add(at(ball(q, 20), WHITE, x * r * 1.2, y + yy, z)); return; }
    case "hardhat": g.add(at(dome(0.5, 1.03), YELLOW, 0, y + 0.02, -0.02, "thick"), at(squircle(r * 1.18, 0.05, d * 1.24, 2.4), YELLOW, 0, y - 0.03, 0.03), at(squircle(0.15, 0.57, d * 1.06, 2.5), mix(YELLOW, CORAL, 0.3), 0, y + 0.02, -0.02)); return;
    case "trilby": g.add(at(squircle(r * 1.36, 0.05, d * 1.32, 2.3), felt, 0, y, 0, "thick", [0.06, 0, 0.04]), at(squircle(r * 0.88, 0.38, d * 0.86, 3), felt, 0, y + 0.3, -0.02, "thick"), at(squircle(r * 0.92, 0.09, d * 0.9, 3.2), INK, 0, y + 0.1, -0.02, "none"), at(squircle(0.06, 0.24, 0.05, 2), CORAL, r * 0.78, y + 0.3, 0.16, "thin", [0, 0, -0.35])); return;
    case "headband": case "goggles": {
      const w = s.half(y - 0.06) + (bald ? 0.05 : 0.09), deep = (w / s.W) * s.D + (bald ? 0.06 : 0.17); g.add(at(squircle(w, 0.1, deep, 2.8), kind === "goggles" ? INK : tint, 0, y - 0.04, 0));
      if (kind === "goggles") for (const q of [-1, 1]) g.add(at(tube(0.21, 0.23, 0.16, 26), tint, q * 0.25, y + 0.05, deep - 0.03, "thin", [PI / 2 - 0.25, 0, 0]), at(tube(0.15, 0.15, 0.03, 22), SKY, q * 0.25, y + 0.03, deep + 0.05, "none", [PI / 2 - 0.25, 0, 0]));
    }
  }
}

function features(kind: GuestLook["face"], s: Skull, c: number, skin: number, g: T.Group) {
  const { surf, W, H, face: f } = s, beard = c === HAIR[0] ? 0x5a4d7d : c === HAIR[1] ? 0x82573f : c; // as dark as the ink, it'd swallow the mouth
  if (kind === "moustache") for (const q of [-1, 1]) g.add(at(squircle(0.25, 0.105, 0.12, 2.2), beard, q * 0.2, f.mouthY + 0.2, surf(q * 0.2, f.mouthY + 0.2) + 0.03, "thin", [0, q * 0.35, q * -0.28]));
  if (kind === "beard" || kind === "stubble") {
    // Painted on the skin, with the mouth painted on that.
    g.add(cloth(surf, kind === "stubble" ? mix(skin, INK, 0.2) : beard, -W * 0.93, W * 0.93, (u) => f.mouthY + 0.13 + 0.36 * abs(u) ** 5, () => -H * 0.985, { lift: 0.006, order: 0, edge: kind === "beard" ? 0.02 : 0 }));
    if (kind === "beard") for (const [x, y, z, w] of [[0, -H * 0.98, 0.3, 0.36], [-0.36, -H * 0.86, 0.24, 0.24], [0.36, -H * 0.86, 0.24, 0.24]] as const) g.add(at(squircle(w, 0.2, 0.24, 2.2), beard, x, y, z));
  }
  if (kind === "glasses" || kind === "bigglasses" || kind === "monocle") {
    const big = kind === "bigglasses", r = f.eyeW * (big ? 1.34 : 1.26), colour = big ? CORAL : kind === "monocle" ? BRASS : INK;
    for (const q of kind === "monocle" ? [1] : [-1, 1]) { const m = at(ring(r, big ? 0.045 : 0.032), colour, q * f.eyeX * (big ? 1.1 : 1.02), f.eyeY, surf(q * f.eyeX, f.eyeY) + 0.1, big ? "thin" : "none", [0, q * 0.2, 0]); m.scale.y = 1.06; g.add(m); }
    if (kind === "monocle") for (let i = 0; i < 6; i++) g.add(at(ball(0.026, 8), BRASS, f.eyeX * 1.02 + r + i * 0.015, f.eyeY - 0.12 - i * 0.12, surf(f.eyeX + r, f.eyeY - i * 0.1) + 0.07, "none"));
    else g.add(at(rod(0.03, 0.08), colour, 0, f.eyeY + 0.04, surf(0, f.eyeY) + 0.1, "none", [0, 0, PI / 2]));
  }
}

/* ---------------- clothes ---------------- */
type Dress = { body: number; sleeve: number; cuff: number; legs: number };
function clothes(kind: GuestLook["top"], c: number, surf: Surf, w: number, front: T.Group, torso: T.Group): Dress {
  const dark = mix(c, INK, 0.28), shirt = c === TOP[7] ? SKY : 0xfffdf8, blue = 0x2a3a78, add = (...x: T.Object3D[]) => front.add(...x);
  const collar = (colour: number) => { for (const q of [-1, 1]) torso.add(at(squircle(0.27, 0.14, 0.12, 3), colour, q * 0.25, 2.03, 0.42, "thin", [0.35, 0, q * 0.55])); };
  const vee = (depth: number) => (u: number) => 1.0 - depth + abs(u) * depth, buttons = (x: number, ys: number[], colour: number) => { for (const y of ys) add(at(ball(0.065, 12), colour, x, y, surf(x, y) + 0.05)); };
  const opening = () => add(cloth(surf, INK, -0.02, 0.02, () => 0.1, () => -1.05, { lift: 0.03, order: 2, edge: 0 }));
  const tie = (colour: number) => add(cloth(surf, colour, -0.1, 0.1, () => 1, (u) => 0.08 + abs(u) * 0.12, { lift: 0.05, order: 3 }));
  /** The two halves of something worn open, cut off where the shoulders are. */
  const shoulder = (x: number) => 1.21 * max(0, 0.8 - abs(x / w) ** 2.4) ** (1 / 2.4);
  const halves = (colour: number, drop: number, bottom: (away: number) => number, order: number) => { for (const q of [-1, 1]) { const away = (u: number) => (q < 0 ? 1 - u : u + 1); add(cloth(surf, colour, q < 0 ? -0.9 : 0.02, q < 0 ? -0.02 : 0.9, (u) => min(0.98 - (2 - away(u)) * drop, shoulder(0.02 + away(u) * 0.44)), (u) => bottom(away(u)), { lift: 0.04, order })); } };
  switch (kind) {
    case "cardigan": add(cloth(surf, shirt, -0.42, 0.42, () => 1.08, vee(0.95), { edge: 0.05 })); opening(); buttons(0.13, [-0.2, -0.5, -0.8], dark); collar(shirt); return { body: c, sleeve: c, cuff: dark, legs: blue };
    case "suit": { const cloak = mix(c, INK, 0.45); add(cloth(surf, WHITE, -0.38, 0.38, () => 1.1, vee(1.1), { edge: 0.045 })); tie(c); opening(); buttons(0.12, [-0.4, -0.72], INK); collar(WHITE); return { body: cloak, sleeve: cloak, cuff: WHITE, legs: mix(c, INK, 0.62) }; }
    case "whitecoat": add(cloth(surf, c, -0.4, 0.4, () => 1.1, vee(1.05), { edge: 0.045 })); opening(); buttons(0.12, [-0.4, -0.72], INK); collar(0xe7ebfb); return { body: 0xfbfcff, sleeve: 0xfbfcff, cuff: 0xe7ebfb, legs: blue };
    case "uniform": tie(INK); opening(); buttons(0.13, [-0.2, -0.5, -0.8], BRASS); collar(mix(c, WHITE, 0.55)); for (const q of [-1, 1]) torso.add(at(box(0.36, 0.09, 0.3, 0.04), dark, q * 0.78, 1.97, 0.06, "thin", [0, 0, q * -0.42])); return { body: c, sleeve: c, cuff: dark, legs: mix(c, INK, 0.55) };
    case "jumper": torso.add(at(ring(0.42, 0.13), dark, 0, 2.1, 0.02, "thin", [PI / 2 - 0.1, 0, 0]));
      for (const y of [0.42, -0.34]) add(cloth(surf, CREAM, -0.98, 0.98, () => y, () => y - 0.09, { edge: 0 }));
      for (let i = -3; i <= 3; i++) add(at(squircle(0.09, 0.13, 0.03, 1.4), CREAM, i * 0.25, 0, surf(i * 0.25, 0) + 0.02, "none")); return { body: c, sleeve: c, cuff: dark, legs: blue };
    case "waistcoat": halves(c, 0.42, (a) => -0.86 - a * 0.06, 2); buttons(0.1, [-0.05, -0.33, -0.6], BRASS); collar(WHITE);
      for (const q of [-1, 1]) torso.add(at(squircle(0.19, 0.13, 0.09, 1.8), CORAL, q * 0.17, 1.93, 0.6, "thin", [0, 0, q * 0.12])); torso.add(at(ball(0.075, 12), CORAL, 0, 1.93, 0.65)); return { body: 0xfffdf8, sleeve: 0xfffdf8, cuff: 0xe7ebfb, legs: mix(c, INK, 0.6) };
    case "apron": add(cloth(surf, c, -0.62, 0.62, () => 0.52, () => -1.12, { lift: 0.04, order: 2 }), cloth(surf, dark, -0.34, 0.34, () => -0.28, () => -0.72, { lift: 0.07, order: 4 }));
      for (const q of [-1, 1]) add(cloth(surf, c, q * 0.47 - 0.08, q * 0.47 + 0.08, () => 0.98, () => 0.5, { lift: 0.04, order: 3 })); collar(shirt); return { body: 0xe3ecff, sleeve: 0xe3ecff, cuff: WHITE, legs: blue };
    case "overalls": add(cloth(surf, c, -0.66, 0.66, () => 0.34, () => -1.12, { lift: 0.04, order: 2 }), cloth(surf, c, -0.88, 0.88, () => -0.5, () => -1.12, { lift: 0.035 }), cloth(surf, dark, -0.27, 0.27, () => 0.12, () => -0.22, { lift: 0.07, order: 4 }));
      for (const q of [-1, 1]) add(cloth(surf, c, q * 0.5 - 0.09, q * 0.5 + 0.09, () => 0.98, () => 0.3, { lift: 0.05, order: 3 }), at(ball(0.085, 14), BRASS, q * 0.5, 0.26, surf(0.5, 0.26) + 0.08)); return { body: shirt, sleeve: shirt, cuff: mix(shirt, INK, 0.12), legs: c };
    case "hivis": halves(0xe3f04a, 0.3, () => -0.98, 2);
      for (const y of [-0.12, -0.56]) add(cloth(surf, 0xdfe6f5, -0.95, 0.95, () => y, () => y - 0.17, { lift: 0.065, order: 4, edge: 0.02 })); add(cloth(surf, INK, -0.02, 0.02, () => 0.4, () => -0.98, { lift: 0.08, order: 6, edge: 0 })); return { body: c, sleeve: c, cuff: dark, legs: blue };
  }
}

/* ---------------- what they've brought ---------------- */
type Thing = { g: T.Group; /** Where it goes, from the hand that's got it. */ at: Three; /** Better in the right hand, when that's free: you drink with it, or lean on it. */ right?: true };
/** What they love, and whose it is, is on all of it. */
function thing(kind: GuestLook["holds"], c: number, ink: T.Material): Thing {
  const it = (where: Three, turn: Three, ...x: T.Object3D[]): Thing => { const g = group(...x); g.rotation.set(...turn); return { g, at: where }; };
  switch (kind) {
    case "parcel": return it([0.3, 0.27, -0.02], [0.05, 0.22, 0.07], at(box(1.04, 0.76, 0.6, 0.06), CARDBOARD, 0, 0, 0, "thick"), at(box(0.16, 0.78, 0.62, 0.02), 0xf0d9a8, -0.38, 0, 0, "none"), sticker(ink, 0.72, 0.1, 0, 0.309));
    case "mug": return { right: true, ...it([-0.06, 0.28, 0.18], [0, 0, 0], at(tube(0.31, 0.29, 0.54, 28), WHITE, 0, 0, 0, "thick"), at(ring(0.15, 0.05), WHITE, 0.34, 0, 0), at(tube(0.265, 0.265, 0.02), 0x7a4a2c, 0, 0.266, 0, "none"), at(new T.CylinderGeometry(0.314, 0.296, 0.4, 24, 1, true, -0.95, 1.9), ink, 0, 0, 0, "none")) };
    case "clipboard": return it([0.16, 0.36, 0.1], [-0.22, 0.16, 0.08], at(box(0.74, 0.94, 0.06, 0.05), WOOD, 0, 0, 0, "thick"), at(box(0.64, 0.76, 0.02, 0.01), WHITE, 0, -0.04, 0.04, "none"), sticker(ink, 0.62, 0, 0.08, 0.055), at(box(0.26, 0.1, 0.09, 0.03), TIN, 0, 0.44, 0.05), ...[-0.22, -0.3, -0.37].map((y) => at(box(0.48, 0.035, 0.01, 0.004), 0xc1c6d2, 0, y, 0.054, "none")));
    case "toolbox": return it([0.26, 0.14, 0.04], [0.03, 0.18, 0.05], at(box(1.06, 0.58, 0.46, 0.07), CORAL, 0, 0, 0, "thick"), at(ring(0.24, 0.045, PI), INK, 0, 0.29, 0, "none"), sticker(ink, 0.66, 0.06, -0.02, 0.236), at(box(0.1, 0.12, 0.06, 0.02), BRASS, -0.4, 0.1, 0.24), at(rod(0.04, 0.34), WOOD, -0.3, 0.4, 0, "thin", [0, 0, 0.5]), at(box(0.2, 0.1, 0.1, 0.03), TIN, -0.4, 0.56, 0, "thin", [0, 0, 0.5]));
    case "tray": return it([0.24, 0.3, 0.12], [0, 0, 0], at(squircle(0.66, 0.045, 0.4, 3), TIN, 0, 0, 0, "thick"), at(box(0.66, 0.46, 0.02, 0.02), WHITE, 0, -0.17, 0.42), sticker(ink, 0.62, 0, -0.17, 0.433), ...([[-0.36, 0.05, PINK], [0, 0.12, CREAM], [0.36, 0.02, 0xc9a2ff], [-0.18, -0.16, YELLOW], [0.2, -0.18, PINK]] as const).flatMap(([x, z, top]) => [at(tube(0.13, 0.095, 0.16, 14), CORAL, x, 0.12, z), at(squircle(0.155, 0.11, 0.155, 2.1), top, x, 0.24, z), at(ball(0.04, 8), CORAL, x, 0.36, z, "none")]));
    case "instrument": return it([0.24, 0.1, 0.12], [0.02, 0.1, 0.5], at(squircle(0.4, 0.36, 0.12, 2.2), 0xe8964a, 0, -0.24, 0, "thick"), at(squircle(0.29, 0.27, 0.12, 2.2), 0xe8964a, 0, 0.18, 0, "thick"), at(tube(0.12, 0.12, 0.02), INK, 0, 0.12, 0.125, "none", [PI / 2, 0, 0]), at(box(0.13, 0.86, 0.09, 0.03), 0x6b3d2b, 0, 0.74, 0.05), at(box(0.22, 0.24, 0.08, 0.04), 0x6b3d2b, 0, 1.24, 0.03),
      ...[-0.035, 0.035].map((x) => at(box(0.012, 1.0, 0.012, 0.002), CREAM, x, 0.6, 0.13, "none")), ...[-1, 1].flatMap((q) => [1.19, 1.3].map((y) => at(ball(0.04, 8), BRASS, q * 0.14, y, 0.03))), put(group(sticker(ink, 0.5, 0, 0, 0)), 0, -0.27, 0.13));
    case "ball": return it([0.1, 0.38, 0.06], [0, 0, 0], at(ball(0.46, 28), CREAM, 0, 0, 0, "thick"), ...([[-0.34, 0.24], [0.34, 0.24], [0, 0.4], [-0.25, -0.33], [0.25, -0.33]] as const).map(([x, y]) => { const z = Math.sqrt(max(0.01, 0.2116 - x * x - y * y)), m = at(squircle(0.1, 0.1, 0.03, 2.6), c, x, y, z, "none"); m.lookAt(x * 3, y * 3, z * 3); return m; }), at(new T.SphereGeometry(0.466, 18, 12, PI / 2 - 0.62, 1.24, PI / 2 - 0.45, 0.9), ink, 0, 0, 0, "none"));
    case "book": return it([0.12, 0.38, 0.06], [-0.12, 0.16, 0.09], at(box(0.74, 0.92, 0.17, 0.04), c, 0, 0, 0, "thick"), at(box(0.68, 0.86, 0.12, 0.01), CREAM, 0.05, 0, 0, "none"), sticker(ink, 0.62, 0, 0.1, 0.089), at(box(0.44, 0.05, 0.01, 0.004), CREAM, 0, -0.26, 0.088, "none"), at(box(0.08, 0.3, 0.02, 0.01), CORAL, 0.2, -0.52, 0));
    case "plant": return it([0.08, 0.28, 0.06], [0, 0, 0], at(tube(0.34, 0.26, 0.46), CORAL, 0, 0, 0, "thick"), at(tube(0.37, 0.37, 0.08), CORAL, 0, 0.24, 0), at(squircle(0.2, 0.42, 0.2, 2.4), LEAF, 0, 0.64, 0, "thick"), at(ball(0.09, 12), PINK, 0.02, 1.09, 0), at(new T.CylinderGeometry(0.335, 0.27, 0.36, 24, 1, true, -0.8, 1.6), ink, 0, -0.03, 0, "none"),
      ...([[-1, 0.62], [1, 0.74]] as const).flatMap(([q, y]) => [at(rod(0.075, 0.14), LEAF, q * 0.25, y, 0, "thin", [0, 0, PI / 2]), at(rod(0.075, 0.16), LEAF, q * 0.34, y + 0.12, 0)]), ...([[-0.08, 0.54], [0.09, 0.66], [-0.04, 0.8], [0.07, 0.46]] as const).map(([x, y]) => at(box(0.05, 0.015, 0.02, 0.004), CREAM, x, y, 0.2, "none")));
    case "bag": return it([0.16, 0.12, 0.1], [0, 0.16, 0.04], at(box(0.86, 0.84, 0.4, 0.07), c, 0, 0, 0, "thick"), sticker(ink, 0.72, 0, 0, 0.206), at(rod(0.09, 0.62), 0xe9ab5c, -0.2, 0.56, 0, "thin", [0, 0, 0.24]), ...([[0.1, -0.1], [0.24, -0.36]] as const).map(([x, r]) => at(squircle(0.08, 0.34, 0.06, 2), LEAF, x, 0.56, 0.02, "thin", [0, 0, r])));
    case "umbrella": return { right: true, ...it([0, 0, 0.1], [0, 0, 0.08], at(new T.ConeGeometry(0.22, 1.0, 12), c, 0, -0.62, 0, "thick", [PI, 0, 0]), at(tube(0.025, 0.025, 0.2, 8), TIN, 0, -1.18, 0, "none"), at(tube(0.035, 0.035, 0.36, 8), WOOD, 0, 0.02, 0), at(ring(0.11, 0.04, PI), WOOD, 0.11, 0.2, 0), at(box(0.58, 0.41, 0.03, 0.02), WHITE, -0.12, -0.42, 0.22), sticker(ink, 0.54, -0.12, -0.42, 0.237)) };
    case "basket": return it([0.22, 0.2, 0.08], [0.04, 0.14, 0.04], at(squircle(0.54, 0.34, 0.36, 3), 0xd9a25c, 0, 0, 0, "thick"), at(ring(0.46, 0.045, PI), WOOD, 0, 0.22, 0), at(squircle(0.57, 0.06, 0.39, 3), WOOD, 0, 0.24, 0), at(box(0.64, 0.45, 0.02, 0.02), WHITE, 0, -0.02, 0.37), sticker(ink, 0.6, 0, -0.02, 0.383), ...([[-0.26, 0.05, CREAM], [0, 0.12, 0xf5c79a], [0.25, 0.04, CREAM], [-0.1, -0.12, 0xf5c79a], [0.14, -0.14, CREAM]] as const).map(([x, z, k]) => at(squircle(0.12, 0.16, 0.12, 2), k, x, 0.32, z)));
  }
}

/* ---------------- and whoever's come with them ---------------- */
type Pet = {
  g: T.Group; /** Shoulder and pocket are part of them. The others are under their right arm. */ sits: "shoulder" | "pocket" | "arm"; at: Three;
  /** Which way they look to see it. */ from: [x: number, y: number];
  live: (t: number, dt: number, s: Now) => void;
};
function pet(kind: Exclude<GuestLook["pet"], "none">, n: number, pocket: number): Pet {
  const g = new T.Group(), head = new T.Group(), eyes: T.Group[] = [], now = { x: 0, y: 0, duck: 0, up: 0, still: false, scared: false }; let blink = 1 + n;
  const eye = (x: number, y: number, z: number, r: number) => { for (const q of [-1, 1]) { const e = group(at(ball(r, 12), WHITE, 0, 0, 0), at(ball(r * 0.62, 10), INK, 0, 0, r * 0.55, "none")); e.scale.z = 0.7; eyes.push(e); head.add(put(e, q * x, y, z)); } };
  /** They all watch you, blink, sit up when somebody's talking, and get down when it goes wrong. */
  const alive = (t: number, dt: number, s: Now) => {
    const calm = s.still, still = (now.still = calm || s.ending === "wrong"), wary = s.suspicion >= 2 && !s.ending; now.scared = s.ending === "wrong" || s.ending === "caught";
    now.duck = ease(now.duck, now.scared ? 1 : 0, calm ? 1e4 : 9, dt); now.up = ease(now.up, s.talking || s.listening || s.ending === "right" ? 1 : 0, calm ? 1e4 : 6, dt);
    now.x = ease(now.x, still ? 0 : sin(t * 0.43 + n) > 0.72 ? 0.7 : sin(t * 0.31 + n * 2) < -0.8 ? -0.7 : 0, calm ? 1e4 : 9, dt); now.y = ease(now.y, wary ? 0.12 : 0, calm ? 1e4 : 6, dt);
    if (!still) { blink -= dt; if (blink < -0.12) blink = 1.5 + ((t * 7.3 + n) % 3); }
    head.rotation.set(now.y + (still ? 0 : sin(t * 2.1 + n) * 0.03), now.x, still ? 0 : sin(t * 1.3 + n) * 0.08 + now.up * sin(t * 3.4) * 0.06);
    for (const e of eyes) e.scale.y = blink < 0 && !still ? 0.1 : (wary ? 0.55 : 1) * (now.scared ? 1.25 : 1);
  };
  switch (kind) {
    case "dog": {
      const c = [0xc98a4b, 0xf3e3cf, 0x8a6250][n % 3]!, dark = [0x8f5a2c, 0xc98a4b, 0x4f352c][n % 3]!, tail = at(rod(0.055, 0.26), c, 0.34, 0.0, -0.16, "thin", [0, 0, -0.9]), tongue = at(squircle(0.06, 0.1, 0.03, 2.2), PINK, 0.02, -0.2, 0.36), ears = [-1, 1].map((q) => put(group(at(squircle(0.1, 0.21, 0.07, 2.2), dark, 0, -0.13, 0)), q * 0.26, 0.2, 0.02));
      head.add(at(squircle(0.31, 0.29, 0.27, 2.3), c, 0, 0, 0, "thick"), at(squircle(0.17, 0.12, 0.16, 2.2), CREAM, 0, -0.09, 0.24), at(squircle(0.075, 0.055, 0.05, 2.1), INK, 0, -0.02, 0.39, "none"), tongue, ...ears); eye(0.12, 0.08, 0.23, 0.07);
      g.add(at(squircle(0.36, 0.3, 0.3, 2.3), c, 0.02, -0.02, -0.04, "thick"), tail, put(head, -0.04, 0.4, 0.12), ...[-1, 1].map((q) => at(squircle(0.09, 0.12, 0.1, 2.2), c, q * 0.15, -0.14, 0.27)));
      return { g, sits: "arm", at: [0.08, 0.36, 0.1], from: [0.9, -0.3], live(t, dt, s) { alive(t, dt, s); head.position.y = 0.4 - now.duck * 0.16; tail.rotation.z = -0.9 + (now.still ? 0 : sin(t * (now.up > 0.5 ? 18 : 9)) * 0.45); ears[0]!.rotation.z = -(ears[1]!.rotation.z = 0.35 + now.up * 0.35); tongue.scale.y = now.still ? 1 : 0.85 + sin(t * 7) * 0.2; } };
    }
    case "rabbit": {
      const c = [0xfffaf4, 0xd9c2ab, 0xaaa0b2][n % 3]!, ears = [-1, 1].map((q) => put(group(at(squircle(0.085, 0.27, 0.05, 2.1), c, 0, 0.24, 0), at(squircle(0.045, 0.18, 0.02, 2.1), PINK, 0, 0.25, 0.045, "none")), q * 0.12, 0.2, 0)), nose = at(ball(0.04, 10), PINK, 0, -0.02, 0.28);
      head.add(at(squircle(0.27, 0.26, 0.25, 2.2), c, 0, 0, 0, "thick"), nose, at(box(0.075, 0.075, 0.03, 0.01), WHITE, 0, -0.12, 0.25), ...ears, ...[-1, 1].map((q) => at(ball(0.085, 12), c, q * 0.065, -0.06, 0.21, "none"))); eye(0.12, 0.07, 0.2, 0.065);
      g.add(at(squircle(0.32, 0.3, 0.3, 2.2), c, 0, -0.02, -0.04, "thick"), put(head, -0.03, 0.36, 0.1), ...[-1, 1].map((q) => at(squircle(0.085, 0.1, 0.1, 2.2), c, q * 0.13, -0.12, 0.26)));
      // One ear's always listening.
      return { g, sits: "arm", at: [0.08, 0.36, 0.1], from: [0.9, -0.3], live(t, dt, s) { alive(t, dt, s); head.position.y = 0.36 - now.duck * 0.12; nose.scale.setScalar(now.still ? 1 : 1 + sin(t * 17) * 0.14); ears[0]!.rotation.z = 0.16 - now.up * 0.08 + now.duck * 1.2; ears[1]!.rotation.z = -0.16 - (1 - now.up) * 0.95 - now.duck * 0.5; } };
    }
    case "cat": {
      const c = [0xf2a04e, 0x8d93ad, 0x5b5375][n % 3]!, light = mix(c, WHITE, 0.45), tail = put(group(at(rod(0.065, 0.42), c, 0, -0.24, 0)), -0.2, -0.06, 0.24), lids = [-1, 1].map((q) => at(squircle(0.085, 0.045, 0.06, 2.1), c, q * 0.115, 0.1, 0.225, "none"));
      head.add(...[-1, 1].map((q) => at(new T.ConeGeometry(0.11, 0.19, 4), c, q * 0.17, 0.25, -0.02, "thin", [0, PI / 4, q * -0.2])), at(squircle(0.29, 0.24, 0.23, 2.2), c, 0, 0, 0, "thick"), at(squircle(0.12, 0.08, 0.08, 2.1), light, 0, -0.08, 0.2, "none"), at(ball(0.032, 8), PINK, 0, -0.03, 0.27, "none"), ...lids); eye(0.115, 0.05, 0.19, 0.068);
      g.add(at(squircle(0.33, 0.24, 0.32, 2.4), c, 0, 0, -0.06, "thick"), tail, put(head, 0.02, 0.3, 0.12), ...[-0.05, 0.14].map((x) => at(squircle(0.08, 0.075, 0.12, 2.2), light, x, -0.15, 0.22)));
      // It thinks very little of all this.
      return { g, sits: "shoulder", at: [-1.02, 2.0, 0.3], from: [-0.95, 0], live(t, dt, s) { alive(t, dt, s); head.position.y = 0.3 - now.duck * 0.12; tail.rotation.z = now.still ? 0.1 : sin(t * 1.7) * 0.3; for (const l of lids) l.position.y = 0.07 + now.duck * 0.05; } };
    }
    case "bird": {
      const c = [0x4fc46a, 0x55b6f2, 0xff7d63][n % 3]!, dark = mix(c, INK, 0.2), wing = [-1, 1].map((q) => put(group(at(squircle(0.06, 0.18, 0.13, 2.1), dark, 0, -0.1, 0)), q * 0.19, 0.1, 0)), crest = at(squircle(0.045, 0.13, 0.04, 2), YELLOW, 0, 0.24, -0.02);
      head.add(at(squircle(0.2, 0.2, 0.19, 2.1), c, 0, 0, 0, "thick"), at(new T.ConeGeometry(0.075, 0.17, 10), BRASS, 0, -0.04, 0.23, "thin", [PI / 2 + 0.35, 0, 0]), crest); eye(0.09, 0.05, 0.145, 0.06);
      g.add(at(squircle(0.2, 0.25, 0.19, 2.2), c, 0, 0, 0, "thick"), at(squircle(0.13, 0.17, 0.08, 2.1), mix(c, WHITE, 0.6), 0, -0.02, 0.14, "none"), at(squircle(0.07, 0.24, 0.05, 2), dark, 0, -0.3, -0.14, "thin", [0.4, 0, 0]), ...wing, put(head, 0, 0.32, 0.03), ...[-0.07, 0.07].map((x) => at(rod(0.025, 0.05), BRASS, x, -0.27, 0.09)));
      return { g, sits: "shoulder", at: [-1.04, 2.12, 0.3], from: [-0.95, 0.1], live(t, dt, s) { alive(t, dt, s); const flap = s.ending === "right" && !now.still ? 0.9 + sin(t * 22) * 0.6 : now.duck * 0.5; head.position.y = 0.32 - now.duck * 0.08 + (now.still ? 0 : max(0, sin(t * 6)) * 0.03 * now.up); if (!now.still && sin(t * 0.9 + n) > 0.5) head.rotation.z += 0.45; wing[0]!.rotation.z = -(wing[1]!.rotation.z = 0.12 + flap); crest.rotation.x = 0.3 - now.up * 0.5; } };
    }
    case "ferret": {
      const c = [0xf3e2c6, 0xd6ab7e, 0xfffaf2][n % 3]!, mask = [0x7a5138, 0x5a3726, 0xd8b48c][n % 3]!, up = new T.Group();
      head.add(at(squircle(0.21, 0.18, 0.2, 2.2), c, 0, 0, 0, "thick"), at(squircle(0.18, 0.068, 0.11, 2.3), mask, 0, 0.035, 0.115, "none"), at(squircle(0.09, 0.065, 0.1, 2.1), 0xfffaf2, 0, -0.055, 0.185), at(ball(0.034, 8), PINK, 0, -0.03, 0.29, "none"), ...[-1, 1].map((q) => at(ball(0.065, 10), c, q * 0.155, 0.145, -0.02))); eye(0.085, 0.04, 0.18, 0.048);
      up.add(at(rod(0.125, 0.34), mask, 0, -0.18, -0.05), put(head, 0, 0.13, 0), ...[-1, 1].map((q) => at(squircle(0.055, 0.08, 0.05, 2.2), mask, q * 0.13, -0.13, 0.13)));
      g.add(up, at(box(0.54, 0.4, 0.13, 0.05), pocket, 0, -0.36, 0.05));
      // In and out, all evening.
      return { g, sits: "pocket", at: [0.43, 0.5, 0], from: [0.6, -0.9], live(t, dt, s) { alive(t, dt, s); const hide = !now.still && sin(t * 0.61 + n) < -0.82 ? 1 : now.scared ? 0.75 : 0; up.position.y = ease(up.position.y, now.up * 0.06 - 0.33 * hide, s.still ? 1e4 : 10, dt); up.rotation.z = now.still ? 0 : sin(t * 1.9) * 0.09; } };
    }
    case "fish": { // brought along for the evening, bowl and all
      const c = [0xff8a3c, 0xff6fa0, 0xffd24a][n % 3]!, tail = at(new T.ConeGeometry(0.1, 0.16, 3), c, -0.17, 0, 0, "thin", [0, 0, -PI / 2]), swim = group(head), glass = (colour: number, opacity: number) => Object.assign(flat(colour), { transparent: true, opacity, depthWrite: false });
      head.add(at(squircle(0.15, 0.12, 0.07, 2.1), c, 0, 0, 0), tail); eye(0.06, 0.03, 0.055, 0.045);
      const edge = new T.Mesh(ball(0.425, 26), flat(INK)); (edge.material as T.Material).side = T.BackSide; const back = at(ball(0.4, 22), 0xbfe3ff, 0, 0, -0.12, "none"); back.scale.z = 0.5;
      const water = new T.Mesh(new T.SphereGeometry(0.385, 26, 14, 0, PI * 2, PI * 0.4, PI * 0.6), glass(0x83cdff, 0.28)), shine = new T.Mesh(squircle(0.045, 0.11, 0.02, 2), flat(WHITE)); shine.rotation.z = 0.5;
      g.add(edge, back, swim, water, new T.Mesh(ball(0.4, 26), glass(0xeaf6ff, 0.12)), at(ring(0.27, 0.035), WHITE, 0, 0.3, 0, "thin", [PI / 2, 0, 0]), put(shine, -0.2, 0.12, 0.34), ...([[-0.14, CORAL], [0.02, WHITE], [0.15, YELLOW]] as const).map(([x, k]) => at(ball(0.055, 8), k, x, -0.3, 0.12, "none")));
      return { g, sits: "arm", at: [0.04, 0.46, 0.1], from: [0.9, -0.4], live(t, dt, s) { alive(t, dt, s); const u = now.still ? 0.6 : t * 0.9; swim.position.set(cos(u) * 0.12, -0.02 + sin(u * 1.7) * 0.05 - now.duck * 0.12, 0.16); swim.rotation.y = now.still || sin(u) < 0 ? 0.12 : PI * 0.88; tail.rotation.y = now.still ? 0 : sin(t * 13) * 0.6; water.rotation.z = now.still ? 0 : sin(t * 2.3) * 0.07; } };
    }
  }
}

/** Everything one colour, for somebody who's still being made up. */
const CLAY = 0xb9c1f2;
/** What a guest's made of. Without a look it's somebody in clay: a shape behind the glass that could still be anyone. */
export function guest(seen?: GuestLook, she = false): Looks {
  const k = seen ? kind(seen) : PLAIN, limbs = new T.Group(), torso = new T.Group(), head = new T.Group(), front = new T.Group(), n = k.skin * 7 + k.hairColour * 5 + k.topColour * 3 + k.head.length + k.hair.length * 2 + k.holds.length, skin = SKIN[k.skin]!, locks = HAIR[k.hairColour]!, c = TOP[k.topColour]!, two = second(k), love = loves(k);
  // Four builds, all of them ordinary.
  const [bw, bd, bn, bt] = ({ round: [1.05, 0.78, 2.4, -0.08], tall: [0.95, 0.7, 2.7, 0.04], square: [1.03, 0.73, 2.9, 0.1], pear: [1.03, 0.77, 2.45, -0.12] } as const)[k.head], body = trunk(bw, 1.21, bd, bn, bt), hue = ["#f0503c", "#2742a6", "#1f8a83"][n % 3]!;
  put(front, 0, 1.06, 0); const dress = clothes(k.top, c, body.surf, bw, front, torso);
  torso.add(at(body.geo, dress.body, 0, 1.06, 0, "thick"), front);

  const s = skull(k.head, k.face === "bigglasses"), f = s.face; head.add(at(s.geo, skin, 0, 0, 0, "thick")); torso.add(at(tube(0.32, 0.38, 0.36), skin, 0, 2.14, 0));
  const [nw, nh, nd] = ({ round: [0.18, 0.15, 0.16], tall: [0.115, 0.21, 0.17], square: [0.19, 0.14, 0.14], pear: [0.14, 0.13, 0.15] } as const)[k.head], nose = at(squircle(nw, nh, nd, 2.1), NOSE[k.skin]!, 0, f.eyeY - 0.23, s.surf(0, f.eyeY - 0.23) + 0.06); head.add(nose);
  if (k.hair !== "long") for (const q of [-1, 1]) head.add(at(squircle(0.145, 0.2, 0.12, 2.2), skin, q * (s.half(0) + 0.05), -0.03, -0.02));
  if (she) for (const q of [-1, 1]) head.add(at(ring(0.1, 0.03), BRASS, q * (s.half(0) + 0.1), -0.34, 0.06), at(ball(0.05, 10), BRASS, q * (s.half(0) + 0.1), -0.22, 0.08, "none"));
  hair(k.hair, s, locks, two, !["none", "headband", "goggles"].includes(k.hat), head); hat(k.hat, s, mix(locks, 0x8a6a4a, 0.5), two, k.hair === "none", head); features(she && /beard|stub|mou/.test(k.face) ? "none" : k.face, s, locks, skin, head);
  const face = new Face(f, s.surf); head.add(face.group);

  const make = (q: number) => new Limb(limbs, { sleeve: dress.sleeve, skin, cuff: dress.cuff, thick: 0.185, fist: 0.225 }, new T.Vector3(q * (bw - 0.2), 1.72, 0.05)), arms: [Limb, Limb] = [make(-1), make(1)];
  const it = thing(k.holds, two, label(love, hue)), mate = k.pet === "none" ? null : pet(k.pet, n, mix(dress.body, INK, 0.14)), busy = mate?.sits === "arm", right = Boolean(it.right) && !busy, [x, y, z] = it.at;
  hold(arms[right ? 1 : 0], it.g, it.right && !right ? -x : x, y, z);
  if (mate) { const [mx, my, mz] = mate.at; if (busy) limbs.add(mate.g); else if (mate.sits === "pocket") front.add(put(mate.g, mx, my, body.surf(mx, 0.1) + 0.06)); else torso.add(put(mate.g, mx * (bw / 1.03), my, mz)); }
  // A name badge, for anybody who could read it, and one they chose themselves.
  const badge = group(at(box(0.48, 0.34, 0.04, 0.03), WHITE, 0, 0, 0), sticker(label("", hue), 0.45, 0, 0, 0.024)); badge.rotation.set(-0.06, 0.42, -0.07); const [px, py] = busy || right ? [0.37, 0.62] : mate?.sits === "pocket" ? [-0.42, 0.62] : [0.47, 0.44]; if (px < 0) badge.rotation.y *= -1; front.add(put(badge, px, py, body.surf(px, py) + 0.09));

  const rest: Pose = busy ? { lx: -0.64, ly: 0.66, lz: 1.0, rx: 0.84, ry: 0.86, rz: 0.94 } : { lx: -0.62, ly: 0.7, lz: 0.98, rx: 0.86, ry: 1.0, rz: 0.92 };
  torso.add(limbs);
  if (!seen) it.g.visible = badge.visible = false;
  if (!seen) for (const o of [torso, head]) o.traverse((m) => { if (m instanceof T.Mesh && m.material instanceof T.MeshToonMaterial) { m.material.map = null; m.material.color.setHex(CLAY); } });
  const spot = new T.Vector3();
  return {
    torso, head, face, arms, nose, rest, chat: busy ? { ...rest, lx: -0.7, ly: 0.88, lz: 1.02, ry: 0.96 } : { ...rest, ly: 0.78, rx: 1.02, ry: 1.45, rz: 0.9 }, headY: 1.98 + s.H * 0.99, legs: [seen ? dress.legs : CLAY, bw * 0.92], surf: s.surf, limbs, clutch: busy ? { ...rest, ly: 0.8, ry: 0.98 } : { ...rest, lx: -0.5, ly: 0.85, lz: 1.06, rx: 0.62, ry: 0.95, rz: 0.98 },
    manner: { kind: (["bustle", "bounce", "calm"] as const)[n % 3]!, busy, sips: right && k.holds === "mug" },
    extra: (t, dt, now, m) => {
      mate?.live(t, dt, now);
      // Wherever that arm goes, it goes too, unless the hand's wanted for the paper or the door. Then it stays tucked in.
      if (mate && busy) {
        const h = m.fist > 0.05 || now.reading ? spot.set(rest.rx + 0.12, rest.ry, rest.rz) : spot.copy(arms[1].hand.position), p = mate.g.position, k = now.still ? 1e4 : 14;
        p.set(ease(p.x, h.x + mate.at[0], k, dt), ease(p.y, min(h.y, 2.3) + mate.at[1], k, dt), ease(p.z, now.closed ? min(h.z + mate.at[2], 0.52) : h.z + mate.at[2], k, dt));
      }
      if (right && k.holds === "mug") it.g.rotation.x = m.tip * -0.75; badge.rotation.z = -0.07 + (now.still ? 0 : sin(t * 1.7) * 0.02);
    },
  };
}
