/**
 * Where everything in the studio stands, and what the camera sees of it. No three.js in here, so the words
 * and buttons are in the right place before the 3D arrives, and stay there if it never does.
 */
export type V3 = [number, number, number];
export type Side = "a" | "b";
/** The first six are the first screen and the argument. The rest are the game: voting, the page going up, who was right, the scores, the final. */
export type Beat = "ask" | "lock" | "right" | "wrong" | "proof" | "talk" | "vote" | "page" | "verdict" | "rest" | "party";
export type Shot = { pos: V3; look: V3; tan: number };
export type Pt = [x: number, y: number];
export type Quad = [Pt, Pt, Pt, Pt];

export type Plan = {
  tall: boolean;
  aspect: number;
  /** Podium spot, how far it's turned in, and its size. */
  pods: Record<Side, { at: V3; yaw: number; size: number }>;
  screen: { at: V3; w: number; h: number; /** The part the headline sits on. */ text: { y: number; w: number; h: number } };
  page: { at: V3; w: number; h: number; yaw: number };
  /** Where the host floats at each beat, how big it is, and which way its words go. */
  cloud: Record<Beat, { at: V3; size: number; say: "below" | "left" | "right" }>;
  shots: Record<Beat | "talkA" | "talkB", Shot>;
  crowd: { z: number; y: number; half: number; gap: number };
};

export const POD = { w: 2.7, h: 1.8, d: 1.05, z: 1.05, plate: { w: 2.36, h: 1.02, y: 0.94 } };

const later = <V,>(v: V) => ({ vote: v, page: v, verdict: v, rest: v, party: v }); // the home page never gets that far
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function plan(W: number, H: number, mode: "home" | "talk"): Plan {
  const aspect = Math.max(0.3, W / Math.max(1, H));
  const tall = aspect < 1.05;
  return mode === "talk" ? talkPlan(aspect) : tall ? tallPlan(aspect) : widePlan(aspect);
}

function widePlan(aspect: number): Plan {
  const tan = 0.245 * Math.max(1, 1.45 / aspect);
  const half = 17 * tan * aspect;
  const x = clamp(half - 1.95, 4.2, 5.25);
  const home: Shot = { pos: [0, 3.5, 18.2], look: [0, 3.08, 0], tan };
  return {
    tall: false, aspect,
    pods: { a: { at: [-x, 0, 0], yaw: 0.2, size: 1 }, b: { at: [x, 0, 0], yaw: -0.2, size: 1 } },
    screen: { at: [0, 4.32, -2.6], w: 11.4, h: 5.1, text: { y: 1.5, w: 10.8, h: 1.6 } },
    page: { at: [-x + 4.2, 3.3, 2.2], w: 4.55, h: 2.75, yaw: -0.04 },
    cloud: {
      ask: { at: [0, 4.02, 1], size: 0.66, say: "below" }, lock: { at: [0, 3.3, 1.2], size: 1.06, say: "below" },
      right: { at: [-x + 3.5, 3.5, 1], size: 0.8, say: "below" }, wrong: { at: [x - 0.05, 4.95, 0.5], size: 0.84, say: "left" },
      proof: { at: [-x + 7.95, 4.35, 1.4], size: 0.7, say: "below" }, talk: { at: [0, 4.6, 0], size: 0.8, say: "below" }, ...later({ at: [0, 4.6, 0] as V3, size: 0.8, say: "below" as const }),
    },
    shots: {
      ask: home, lock: { pos: [0, 3.6, 13.4], look: [0, 3.15, 0], tan },
      right: { pos: [-x + 1.9, 3.4, 13], look: [-x + 1.4, 2.75, 0], tan }, wrong: { pos: [x - 2, 3.7, 15.2], look: [x - 1.5, 3.42, 0], tan },
      proof: { pos: [-x + 4.1, 3.3, 15.2], look: [-x + 3.75, 2.72, 0], tan }, talk: home, talkA: home, talkB: home, ...later(home),
    },
    crowd: { z: 4.3, y: -0.95, half: half + 0.6, gap: 1.28 },
  };
}

function tallPlan(aspect: number): Plan {
  const tan = 0.235 * Math.max(1, 0.46 / aspect);
  const half = 21.5 * tan * aspect;
  const size = clamp(half / 2.95, 0.74, 0.88);
  const x = Math.max(1.42 * size, Math.min(half - 1.42 * size, 2.9));
  const home: Shot = { pos: [0, 4.1, 22.5], look: [0, 3.72, 0], tan };
  return {
    tall: true, aspect,
    pods: { a: { at: [-x, 0, 0], yaw: 0.1, size }, b: { at: [x, 0, 0], yaw: -0.1, size } },
    screen: { at: [0, 6.55, -2], w: Math.min(half * 2.02, 6.4), h: 3.9, text: { y: 0.83, w: Math.min(half * 1.98, 6), h: 1.95 } },
    page: { at: [0, 6.05, 1.6], w: Math.min(half * 1.72, 4.7), h: 2.95, yaw: 0 },
    cloud: {
      ask: { at: [0, 5.12, 0.6], size: 0.7, say: "below" }, lock: { at: [0, 5.3, 0.9], size: 0.82, say: "below" },
      right: { at: [x * 0.8, 5.05, 0.6], size: 0.72, say: "below" }, wrong: { at: [x * 0.7, 4.95, 0.4], size: 0.7, say: "below" },
      proof: { at: [x * 0.98, 3.98, 1.6], size: 0.46, say: "left" }, talk: { at: [0, 5.2, 0], size: 0.72, say: "below" }, ...later({ at: [0, 5.2, 0] as V3, size: 0.72, say: "below" as const }),
    },
    shots: {
      ask: home, lock: { pos: [0, 4.9, 16.5], look: [0, 4.4, 0], tan },
      right: { pos: [-0.35, 4, 18], look: [-0.35, 3.6, 0], tan }, wrong: { pos: [0.35, 4, 18.5], look: [0.35, 3.6, 0], tan },
      proof: { pos: [0, 4.1, 22], look: [0, 3.72, 0], tan }, talk: home, talkA: home, talkB: home, ...later(home),
    },
    crowd: { z: 4, y: -1.55, half: half + 0.5, gap: 1.02 },
  };
}

function talkPlan(aspect: number): Plan {
  const tall = aspect < 0.75;
  const base = tall ? tallPlan(aspect) : widePlan(Math.max(aspect, 1.1));
  const tan = tall ? 0.325 : 0.262;
  const dist = 17;
  const half = dist * tan * aspect;
  const size = tall ? clamp(half / 3.15, 0.7, 1) : 1;
  const x = tall ? Math.max(1.42 * size, half - 1.42 * size) : clamp(half - 1.95, 2.2, 4.9);
  const eye = tall ? 2.75 : 2.4;
  const home: Shot = { pos: [0, eye + 0.5, dist], look: [0, eye, 0], tan };
  // During the game the podiums stand clear of the bar along the bottom, with room over everybody's head for what they said.
  const game: Shot = { pos: [0, 3.8, dist], look: [0, tall ? 3.4 : 3.1, 0], tan: tall ? 0.38 : 0.335 };
  const up = { at: [0, tall ? 6 : 5.25, -0.4] as V3, size: tall ? 0.6 : 0.72, say: "below" as const };
  const gone = { at: [0, 12.5, -0.4] as V3, size: 0.72, say: "below" as const }; // it has popped down to the bar to go over the scores
  const nudge = tall ? 0.06 : 0.3;
  return {
    ...base, tall,
    pods: { a: { at: [-x, 0, 0], yaw: 0.24, size }, b: { at: [x, 0, 0], yaw: -0.24, size } },
    screen: { ...base.screen, at: [0, tall ? 5.75 : 4.7, -2.8], w: tall ? 5.2 : Math.min(9.6, half * 1.9), h: tall ? 4 : 4.6 },
    cloud: { ...base.cloud, lock: up, vote: up, page: up, rest: gone, party: gone, verdict: { at: [0, tall ? 5.3 : 2.75, -0.4], size: tall ? 0.6 : 0.62, say: "below" }, talk: { at: [0, tall ? 5.95 : 4.45, -0.4], size: tall ? 0.62 : 0.66, say: "below" } },
    shots: {
      ...base.shots, talk: home, lock: game, vote: game, page: game, rest: game, party: game,
      verdict: tall ? { pos: [0, 3.6, dist], look: [0, 3.1, 0], tan: 0.31 } : { pos: [0, 3.1, dist - 1.2], look: [0, 2.72, 0], tan: 0.29 },
      talkA: { pos: [-nudge * 1.6, eye + 0.45, dist - 0.9], look: [-nudge, eye, 0], tan },
      talkB: { pos: [nudge * 1.6, eye + 0.45, dist - 0.9], look: [nudge, eye, 0], tan },
    },
    crowd: { z: 4, y: tall ? 0.15 : 0.06, half: half + 0.6, gap: tall ? 1.05 : 1.25 },
  };
}

/* ---- what the camera sees ---- */
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A point in the room to a point on the page. */
export function lens(shot: Shot, W: number, H: number): (p: V3) => Pt {
  const f = unit(sub(shot.look, shot.pos)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f);
  return (p) => {
    const v = sub(p, shot.pos), z = Math.max(0.01, dot(v, f)) * shot.tan;
    return [(W / 2) * (1 + (dot(v, r) / z) * (H / W)), (H / 2) * (1 - dot(v, u) / z)];
  };
}

/** The four corners of a flat panel standing at `at`, turned by `yaw`: top left, top right, bottom right, bottom left. */
export function panel(at: V3, w: number, h: number, yaw = 0): [V3, V3, V3, V3] {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const k = (x: number, y: number): V3 => [at[0] + x * c, at[1] + y, at[2] - x * s];
  return [k(-w / 2, h / 2), k(w / 2, h / 2), k(w / 2, -h / 2), k(-w / 2, -h / 2)];
}

/** The front of a podium, where its button goes. */
export function plate(p: Plan, side: Side, press = 0): [V3, V3, V3, V3] {
  const { at, yaw, size } = p.pods[side];
  const z = (POD.z + POD.d / 2 + 0.13 - press) * size;
  return panel([at[0] + Math.sin(yaw) * z, at[1] + POD.plate.y * size, at[2] + Math.cos(yaw) * z], POD.plate.w * size, POD.plate.h * size, yaw);
}

export const headline = (p: Plan) => panel([p.screen.at[0], p.screen.at[1] + p.screen.text.y, p.screen.at[2] + 0.2], p.screen.text.w, p.screen.text.h);

/** CSS that pins a w by h box onto four points. */
export function pin(w: number, h: number, [p0, p1, p2, p3]: Quad): string {
  const dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], sx = p0[0] - p1[0] + p2[0] - p3[0];
  const dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1], sy = p0[1] - p1[1] + p2[1] - p3[1];
  const d = dx1 * dy2 - dy1 * dx2 || 1;
  const g = (sx * dy2 - sy * dx2) / d, k = (dx1 * sy - dy1 * sx) / d;
  const m = [
    (p1[0] - p0[0] + g * p1[0]) / w, (p1[1] - p0[1] + g * p1[1]) / w, 0, g / w,
    (p3[0] - p0[0] + k * p3[0]) / h, (p3[1] - p0[1] + k * p3[1]) / h, 0, k / h,
    0, 0, 1, 0, p0[0], p0[1], 0, 1,
  ];
  return `matrix3d(${m.map((n) => n.toFixed(8)).join(",")})`;
}

export const sizeOf = ([p0, p1, , p3]: Quad): [w: number, h: number] => [Math.max(1, Math.round(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]))), Math.max(1, Math.round(Math.hypot(p3[0] - p0[0], p3[1] - p0[1])))];
