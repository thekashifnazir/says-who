/** A face made of flat ink shapes that lie on a curved head. Every expression is the same shapes with different numbers. */
import * as T from "three";
import { ease, flat, INK, WHITE } from "./toys";

export type Surf = (x: number, y: number) => number;
export type Look = {
  open: number; lid: number; happy: number; pupil: number; // eyes: how wide, how far the lid is down, squeezed shut with joy, how big the dots are
  brow: number; tilt: number; cock: number; // brows: height, angry or worried, one up
  smile: number; mouth: number; width: number; skew: number;
};
const REST: Look = { open: 1, lid: 0, happy: 0, pupil: 1, brow: 0, tilt: 0, cock: 0, smile: 0.4, mouth: 0, width: 1, skew: 0 };
export const LOOKS = {
  warm: { ...REST, brow: 0.35, smile: 0.95, width: 1.02, tilt: -0.15 },
  chatty: { ...REST, open: 1.08, brow: 0.6, smile: 0.8, mouth: 0.3, width: 0.95 },
  proud: { ...REST, open: 1.12, brow: 0.75, smile: 1, mouth: 0.42, width: 1.12 },
  puzzled: { ...REST, open: 1.05, tilt: -0.5, cock: 1, smile: -0.3, width: 0.55, skew: 0.6 },
  suspicious: { ...REST, lid: 0.52, tilt: 0.75, cock: 0.8, smile: -0.3, width: 0.62, skew: -0.5, pupil: 0.9 },
  hurt: { ...REST, open: 1.12, tilt: -1.7, brow: 0.45, smile: -0.95, width: 0.62, pupil: 1.2 },
  delighted: { ...REST, happy: 1, brow: 0.9, smile: 1, mouth: 0.95, width: 1.12 },
  /** The horrible silence. */
  stare: { ...REST, open: 1.3, brow: 0.25, smile: 0, width: 0.6, pupil: 0.42 },
  /** It's dawning on them. */
  dawning: { ...REST, open: 1.15, brow: 0.6, tilt: -0.5, smile: 0, mouth: 0.3, width: 0.4, pupil: 0.7 },
  /** Oh good, false alarm. */
  relief: { ...REST, happy: 0.9, brow: 0.35, tilt: -0.35, smile: 1, width: 1.05 },
  /** Eyes down the page. */
  reading: { ...REST, lid: 0.18, brow: 0.45, smile: 0.35, width: 0.7, cock: 0.25 },
  awkward: { ...REST, open: 1.02, tilt: -0.9, brow: 0.5, smile: 0.12, width: 0.75, skew: 0.8, pupil: 0.85 },
} satisfies Record<string, Look>;
export type LookName = keyof typeof LOOKS;
const PARTS = Object.keys(REST) as (keyof Look)[];

const N = 22, M = 5; // points across, and down: enough down that a wide eye still wraps round the head
const ACROSS = Array.from({ length: N + 1 }, (_, i) => -Math.cos((i / N) * Math.PI));
class Shape {
  mesh: T.Mesh;
  private at = new Float32Array((N + 1) * (M + 1) * 3);
  constructor(color: number, private surf: Surf, private up: number, order: number) {
    const g = new T.BufferGeometry(), index: number[] = [];
    g.setAttribute("position", new T.BufferAttribute(this.at, 3));
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j; index.push(a, a + 1, a + M + 1, a + M + 1, a + 1, a + M + 2); }
    g.setIndex(index);
    this.mesh = new T.Mesh(g, flat(color));
    this.mesh.material = Object.assign(flat(color), { polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order * 4, side: T.DoubleSide });
    this.mesh.renderOrder = order;
    this.mesh.frustumCulled = false;
  }
  /** From x0 to x1, filled between two curves. */
  draw(x0: number, x1: number, top: (x: number, u: number) => number, bottom: (x: number, u: number) => number) {
    const at = this.at;
    for (let i = 0, n = 0; i <= N; i++) {
      const u = ACROSS[i]!, x = x0 + ((u + 1) / 2) * (x1 - x0); // closer together at the ends, so ends are round
      const t = top(x, u), b = Math.min(t, bottom(x, u));
      for (let j = 0; j <= M; j++) { const y = t + ((b - t) * j) / M; at[n++] = x; at[n++] = y; at[n++] = this.surf(x, y) + this.up; }
    }
    this.mesh.geometry.attributes.position!.needsUpdate = true;
  }
}

export type Build = { eyeX: number; eyeY: number; eyeW: number; eyeH: number; browY: number; mouthY: number; mouthW: number; line: number; tongue: number; /** Bushy or not. */ bushy?: number };

export class Face {
  group = new T.Group();
  now: Look = { ...REST };
  gaze = { x: 0, y: 0 };
  private blink = 0;
  private nextBlink = 1 + Math.random() * 3;
  private rims: Shape[]; private eyes: Shape[]; private pupils: Shape[]; private glints: Shape[]; private lids: Shape[]; private brows: Shape[];
  private lips: Shape; private teeth: Shape; private tongue: Shape;

  constructor(private b: Build, surf: Surf) {
    const two = (c: number, up: number, order: number) => [0, 1].map(() => new Shape(c, surf, up, order));
    this.rims = two(INK, 0.012, 1);
    this.eyes = two(WHITE, 0.018, 2);
    this.pupils = two(INK, 0.024, 3);
    this.glints = two(WHITE, 0.03, 4);
    this.lids = two(INK, 0.034, 5);
    this.brows = two(INK, 0.04, 5);
    this.lips = new Shape(INK, surf, 0.014, 1);
    this.tongue = new Shape(b.tongue, surf, 0.02, 2);
    this.teeth = new Shape(WHITE, surf, 0.024, 3);
    for (const s of [...this.rims, ...this.eyes, ...this.pupils, ...this.glints, ...this.lids, ...this.brows, this.lips, this.tongue, this.teeth]) this.group.add(s.mesh);
  }

  /** `talk` is how far the mouth is open for the sound being made right now, 0 to 1. */
  update(dt: number, want: Look, talk: number, gx: number, gy: number, still = false, blinks = true) {
    const rate = still ? 1e4 : 11, n = this.now;
    for (const k of PARTS) n[k] = ease(n[k], want[k], rate, dt);
    this.gaze.x = ease(this.gaze.x, gx, still ? 1e4 : 9, dt);
    this.gaze.y = ease(this.gaze.y, gy, still ? 1e4 : 9, dt);
    if (!still) {
      if (blinks) this.nextBlink -= dt;
      if (this.nextBlink < 0) { this.blink = 1; this.nextBlink = 1.8 + Math.random() * 4; }
      this.blink = Math.max(0, this.blink - dt * 6.5);
    }
    this.draw(talk);
  }

  private draw(talk: number) {
    const { b, now: n, gaze: g } = this;
    const shut = Math.max(0, 1 - Math.abs(this.blink * 2 - 1)) ;
    const round = (u: number) => Math.sqrt(Math.max(0, 1 - u * u));
    [-1, 1].forEach((s, i) => {
      const w = b.eyeW * (0.9 + 0.1 * n.open), h = b.eyeH * n.open;
      const cx = s * b.eyeX, cy = b.eyeY;
      const lidAt = cy + h * (1 - 2 * Math.max(n.lid * (1 - n.happy), shut * 0.96));
      const arch = (x: number) => { const u = (x - cx) / w; return cy - h * 0.25 + h * 0.75 * (1 - u * u); };
      const t = b.line * 0.62;
      const mix = (a: number, c: number) => a + (c - a) * n.happy;
      const top = (x: number, u: number) => mix(Math.min(cy + h * round(u), lidAt), arch(x) + t * round(u));
      const bot = (x: number, u: number) => mix(cy - h * round(u), arch(x) - t * round(u));
      const e = b.line * 0.55;
        this.rims[i]!.draw(cx - w - e, cx + w + e, (_, u) => mix(Math.min(cy + (h + e) * round(u), lidAt + e), arch(cx + u * w) + t * round(u)), (_, u) => mix(cy - (h + e) * round(u), arch(cx + u * w) - t * round(u)));
        this.eyes[i]!.mesh.visible = this.pupils[i]!.mesh.visible = n.happy < 0.55;
        this.eyes[i]!.draw(cx - w, cx + w, (x, u) => Math.max(cy - h * round(u), Math.min(top(x, u), lidAt)), bot);
        const r = b.eyeW * 0.5 * n.pupil, px = cx + g.x * (w - r) * 0.95 - s * 0.015, py = cy + g.y * (h - r) * 0.75;
        const inside = (x: number) => round(Math.max(-1, Math.min(1, (x - cx) / w))) * h;
        this.pupils[i]!.draw(px - r, px + r, (x, u) => Math.max(cy - inside(x), Math.min(py + r * 1.15 * round(u), lidAt, cy + inside(x))), (x, u) => Math.max(py - r * 1.15 * round(u), cy - inside(x)));
        const q = r * 0.34; const qy = py + r * 0.5;
        this.glints[i]!.mesh.visible = n.happy < 0.5 && qy + q < lidAt;
        this.glints[i]!.draw(px + r * 0.1, px + r * 0.1 + q * 2, (_, u) => qy + q * round(u), (_, u) => qy - q * round(u));
      const lidded = (n.lid > 0.06 || shut > 0.25) && n.happy < 0.5;
      this.lids[i]!.mesh.visible = lidded;
      if (lidded) this.lids[i]!.draw(cx - w * 1.22, cx + w * 1.22, (_, u) => lidAt + b.line * 0.5 * round(u), (_, u) => lidAt - b.line * 0.5 * round(u));
      // Brows: tilt goes down toward the nose when it's cross, up when it's worried.
      const bw = b.eyeW * 1.35, by = b.browY + n.brow * b.eyeH * 0.55 + n.cock * b.eyeH * (s > 0 ? 0.62 : -0.04);
      const lean = (x: number) => ((x - cx) / bw) * s * n.tilt * b.eyeH * 0.42 + (1 - ((x - cx) / bw) ** 2) * b.eyeH * (0.26 - 0.2 * Math.max(0, n.tilt) + (s > 0 ? 0.42 * n.cock : -0.16 * n.cock));
      const bt = b.line * 0.72 * (b.bushy ?? 1);
      this.brows[i]!.draw(cx - bw, cx + bw, (x, u) => by + lean(x) + bt * round(u), (x, u) => by + lean(x) - bt * round(u));
    });

    // The mouth: a line when shut, a proper shape when open.
    const open = Math.min(1.15, Math.max(n.mouth, talk));
    const talking = talk > 0.02 ? 1 : 0;
    const mw = b.mouthW * n.width * (talking ? 1 - talk * 0.16 : 1), drop = open * b.mouthW * 0.86;
    const curve = (u: number) => n.smile * b.mouthW * 0.42 * (u * u - 0.5) + n.skew * u * b.mouthW * 0.14;
    const cy = b.mouthY + drop * 0.5, th = b.line * 0.62;
    const topAt = (u: number) => cy + curve(u) * (n.smile > 0 ? 1 - open * 0.55 : 1), botAt = (u: number) => cy + curve(u) - drop * Math.pow(round(u), 0.8);
    this.lips.draw(-mw - th, mw + th, (_, u) => topAt(u) + th * round(u), (_, u) => botAt(u) - th * round(u));
    const wide = open > 0.16;
    this.tongue.mesh.visible = wide;
    this.teeth.mesh.visible = wide;
    if (wide) {
      this.tongue.draw(-mw * 0.62, mw * 0.62, (_, u) => botAt(u * 0.62) + drop * 0.42 * round(u), (_, u) => botAt(u * 0.62) + th * 0.2);
      this.teeth.draw(-mw * 0.84, mw * 0.84, (_, u) => topAt(u * 0.84) - th * 0.1, (_, u) => topAt(u * 0.84) - Math.min(drop * 0.3, b.mouthW * 0.24) * Math.pow(round(u), 0.4));
    }
  }
}

/** A mouth that looks like it's saying words, without hearing any. */
export function babble(t: number, seed: number) {
  const beat = Math.sin(t * 21 + seed) * 0.5 + Math.sin(t * 13.7 + seed * 2.1) * 0.35 + Math.sin(t * 5.3 + seed) * 0.35;
  const breath = Math.sin(t * 2.3 + seed) > -0.86 ? 1 : 0;
  return Math.max(0.03, Math.min(1, 0.42 + beat * 0.5)) * breath * 0.85;
}
