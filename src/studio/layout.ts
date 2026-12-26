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

/** Where the gnome stands, and the little one further back. */
export const gnomeAt = (p: Plan): [x: number, z: number] => (p.tall ? [-2.95, -10] : [-3.35, -5.5]);
export const littleGnomeAt = (p: Plan): [x: number, z: number] => [pathAt(p, -14) + (p.tall ? 1.3 : 1.8), -14];
/** How far through the walk they are at a depth. The other way round from partnerZ. */
export const walkedTo = (z: number) => { const far = EYE - GATE + 6, near = EYE + 2.5; return (Math.log((EYE - z) / far) / Math.log(near / far)) ** (1 / 1.15); };
/**
 * One step up the path. `was` and `at` are shares of the wait, and `pace` is how keen they are: 0 stands still, 1's a steady walk, 2 is hurrying.
 * However much they've dawdled, they're there exactly when the time's up, because it goes by what's left of both.
 */
export const stepOn = (walk: number, was: number, at: number, pace: number) => (at >= 0.9999 ? 1 : at <= was ? walk : 1 - (1 - walk) * ((1 - at) / (1 - was)) ** pace);

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A point in the scene to a point on the page. */
export function seen(shot: Shot, W: number, H: number, p: V3): [x: number, y: number] {
  const f = unit(sub(shot.look, shot.pos)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), v = sub(p, shot.pos), z = Math.max(0.01, dot(v, f)) * shot.tan;
  return [(W / 2) * (1 + (dot(v, r) / z) * (H / W)), (H / 2) * (1 - dot(v, u) / z)];
}

/** Shut, you stand back and see the whole door: how small it's drawn, and how high the floor comes. The gap's between the name of the game and the button. */
export function standBack(p: Plan): { fit: number; ground: number } {
  const full = p.tall && p.door.half < 1.38; // the picture has the whole screen
  return { fit: p.tall ? (full ? 0.7 : 0.665) : 0.83, ground: p.tall ? (full ? 1.5 : 0.62) : 0.56 };
}

/** Where their mouth settles. */
export const faceAt = (p: Plan, W: number, H: number, open: boolean) => seen(open ? p.open : p.shut, W, H, [p.stand, MOUTH, open ? 0.75 : p.door.z]);

/** The still pictures. */
export const STILLS = { phone: [780, 1696], /** A phone with the browser's bars showing. */ short: [780, 1356], laptop: [1600, 900] } as const;
export const stillFor = (W: number, H: number): keyof typeof STILLS => (W / H < 0.515 ? "phone" : W / H < 1 ? "short" : "laptop");
/**
 * Your neighbour behind the shut door is the first thing anybody sees, so he's been taken at lots of shapes (these are
 * widths, for a height of 100), with a bit over at the edges. Each is laid so its door frame lands exactly on the 3D one.
 */
export const FRONTS = [46, 55, 62, 70, 82, 98, 135, 178, 225] as const;
export const SPARE = { x: 0.12, y: 0.06 };
export type Still = { name: string; x: number; y: number; w: number; h: number };

/** The door frame on the page: left, right, top and bottom. */
export function frameAt(p: Plan, W: number, H: number): [l: number, r: number, t: number, b: number] {
  const { fit, ground } = standBack(p), { z, half, h } = p.door, at = (x: number, y: number) => seen(p.shut, W, H, [x * fit, y * fit + ground, z]);
  return [at(-half, h / 2)[0], at(half, h / 2)[0], at(0, h)[1], at(0, 0)[1]];
}

/** Which picture to put up in a space this big, and exactly where. */
export function stillAt(person: string, scene: string, W: number, H: number): Still {
  const p = plan(W, H);
  if (scene === "shut" && person === "neighbour") {
    const near = (n: number) => Math.abs(Math.log((n * H) / (100 * W))), n = FRONTS.filter((f) => f < 100 === p.tall).reduce((a, b) => (near(b) < near(a) ? b : a));
    const w = n * 10, h = 1000, a = frameAt(plan(w, h), w, h), b = frameAt(p, W, H), kx = (b[1] - b[0]) / (a[1] - a[0]), ky = (b[3] - b[2]) / (a[3] - a[2]);
    return { name: `front-${n}`, x: b[0] - (a[0] + w * SPARE.x) * kx, y: b[2] - (a[2] + h * SPARE.y) * ky, w: w * (1 + 2 * SPARE.x) * kx, h: h * (1 + 2 * SPARE.y) * ky };
  }
  // The rest are laid so the face is where the 3D one will be, or as near as still covers the space.
  const shape = stillFor(W, H), [w, h] = STILLS[shape], q = plan(w, h), open = scene !== "shut" && scene !== "slam";
  const k = Math.max(W / w, H / h, open ? (H / p.open.tan) / (h / q.open.tan) : 0), [fx, fy] = faceAt(p, W, H, open), [sx, sy] = faceAt(q, w, h, open);
  return { name: `${person}-${scene}-${shape}`, x: clamp(fx - sx * k, W - w * k, 0), y: clamp(fy - sy * k, H - h * k, 0), w: w * k, h: h * k };
}
/** Where the mouth is in that picture. */
export function stillFace(s: Still, open: boolean): [x: number, y: number] | null {
  const shape = (Object.keys(STILLS) as (keyof typeof STILLS)[]).find((k) => s.name.endsWith(`-${k}`));
  if (!shape) return null;
  const [w, h] = STILLS[shape], [x, y] = faceAt(plan(w, h), w, h, open);
  return [s.x + (x / w) * s.w, s.y + (y / h) * s.h];
}
