/**
 * Where everybody stands and what the camera sees. No three.js in here, so the page can point a speech
 * bubble at their mouth before the 3D arrives, and still can if it never does.
 */
export type V3 = [x: number, y: number, z: number];
export type Shot = { pos: V3; look: V3; tan: number };
export type Plan = {
  tall: boolean;
  /** The doorway: how far in front of them it is, half its width, and its height. */
  door: { z: number; half: number; h: number };
  /** Where they stand, side to side. */
  stand: number;
  /** How far to the side the path runs, for every step away from the camera. */
  slope: number;
  shut: Shot;
  open: Shot;
};
export const EYE = 8; // the camera's distance once the door's open
export const MOUTH = 2.42; // how high their mouth is

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function plan(W: number, H: number): Plan {
  const aspect = clamp(W / Math.max(1, H), 0.36, 3), tall = aspect < 1;
  if (tall) {
    // On a phone the door frame only just shows at the edges, and their face sits in the middle band.
    const half = clamp(aspect * 3.45, 1.55, 2.3), tan = half / aspect / EYE, z = 1.5, stand = -0.14;
    const w = half * ((EYE - z) / EYE) - 0.05, back = ((w + 0.5) / (tan * aspect)) + z;
    return { tall, stand, slope: (half * 0.68) / EYE, door: { z, half: w, h: 6.1 }, shut: { pos: [0, 3.1, back], look: [0, 3, z], tan }, open: { pos: [0, 3.05, EYE], look: [0, 2.66, 0], tan } };
  }
  const tan = 0.292, z = 3, half = clamp(1.72 * (aspect / 1.6) ** 0.6, 1.5, 2.1);
  return { tall, stand: 0.12, slope: 0.2, door: { z, half, h: 5.55 }, shut: { pos: [0, 3, 13.4], look: [0, 2.78, z], tan }, open: { pos: [0, 3.05, EYE], look: [0, 2.6, 0], tan } };
}

/** The gap the page leaves for them: how far they can go left, right, up and toward you, and how far to go to be out of sight behind a shut door. */
export function roomFor(p: Plan, W: number, H: number): { left: number; right: number; up: number; lean: number; across: number } {
  const across = p.door.half * 0.9 + 0.35;
  if (p.tall) return { left: 0.27, right: 0.13, up: H <= 760 ? 0.06 : 0.12, lean: 1.1, across };
  // On its side, a phone has the words down the left and the buttons down the right.
  if (H <= 520) { const free = (W / 2 - 300) / (H / (2 * EYE * p.open.tan)) - 1.08; return { left: clamp(free + p.stand, 0.05, 0.5), right: clamp(free - p.stand, 0.03, 0.3), up: 0.12, lean: 0.7, across }; }
  return { left: 0.62, right: 0.22, up: 0.1, lean: 0.65, across };
}

/** How far to the side the path is at a depth. It wanders a little. */
export const pathAt = (p: Plan, z: number) => (EYE - z) * p.slope - (p.tall ? 0.25 : 0.05) + Math.sin(z * 0.16) * 0.3;
export const GATE = -31;
/** How deep in the picture your partner is: always the same share closer, so it feels quicker near the end. */
export const partnerZ = (at: number) => { const far = EYE - GATE + 6, near = EYE + 2.5; return EYE - far * (near / far) ** (clamp(at, 0, 1) ** 1.15); };

/** Where the gnome stands. */
export const gnomeAt = (p: Plan): [x: number, z: number] => (p.tall ? [-2.95, -10] : [-3.35, -5.5]);
/**
 * They stop at the gnome on the way, then have to hurry. `pats` is when, as a share of the walk. Either side of that it's a
 * steady walk that begins and ends exactly when it always did.
 */
export const pats = (p: Plan): [from: number, to: number] => (p.tall ? [0.62, 0.72] : [0.79, 0.87]);
export function strolled(p: Plan, at: number): number {
  const [a, b] = pats(p), stop = p.tall ? 0.67 : 0.845;
  return at <= a ? (at / a) * stop : at < b ? stop : stop + ((at - b) / (1 - b)) * (1 - stop);
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A point in the scene to a point on the page. */
export function seen(shot: Shot, W: number, H: number, p: V3): [x: number, y: number] {
  const f = unit(sub(shot.look, shot.pos)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), v = sub(p, shot.pos), z = Math.max(0.01, dot(v, f)) * shot.tan;
  return [(W / 2) * (1 + (dot(v, r) / z) * (H / W)), (H / 2) * (1 - dot(v, u) / z)];
}

/** The still pictures, and where a face in one lands when it's stretched to cover the page. */
export const STILLS = { phone: [780, 1696], /** A phone with the browser's bars showing. */ short: [780, 1356], laptop: [1600, 900] } as const;
export const stillFor = (W: number, H: number): keyof typeof STILLS => (W / H < 0.515 ? "phone" : W / H < 1 ? "short" : "laptop");
/** Where their mouth settles. */
export const faceAt = (p: Plan, W: number, H: number, open: boolean) => seen(open ? p.open : p.shut, W, H, [p.stand, MOUTH, open ? 0.75 : p.door.z]);
export function stillFace(W: number, H: number, open: boolean): [x: number, y: number] {
  const [w, h] = STILLS[stillFor(W, H)], p = plan(w, h), k = Math.max(W / w, H / h);
  const [x, y] = faceAt(p, w, h, open);
  return [(W - w * k) / 2 + x * k, (H - h * k) / 2 + y * k];
}
