/** The forfeit: a big green dollop from the roof. It lands, runs down, and leaves only the eyes. */
import * as T from "three";
import { POD, type Side } from "./layout";
import { ball, inkLine, part, put, toy } from "./toys";

export const GUNGE = 0xa6e83a;
const slime = () => toy(GUNGE, { rim: 0.9, glow: 0.1 });
const LINE = inkLine(3.2);
const smooth = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const COLS = 72, ROWS = 16;

/** Something poured over a rounded shape. `hem` says how far down it runs, by the angle round from the front. */
class Drape {
  mesh: T.Mesh;
  private ends: number[] = [];
  private shown = -1;
  constructor(parent: T.Object3D, mat: T.Material, private s: { w: number; h: number; d: number; n: number }, hem: (angle: number) => number) {
    const g = new T.BufferGeometry(), index: number[] = [];
    g.setAttribute("position", new T.BufferAttribute(new Float32Array((COLS + 1) * (ROWS + 1) * 3), 3));
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = r * (COLS + 1) + c, j = i + COLS + 1; index.push(i, j, i + 1, i + 1, j, j + 1); }
    g.setIndex(index);
    for (let c = 0; c <= COLS; c++) { // how far round the shape each column goes to reach its hem
      const a = (c / COLS) * Math.PI * 2, want = hem(Math.atan2(Math.sin(a), Math.cos(a)));
      let lo = 0, hi = Math.PI * 0.97;
      for (let k = 0; k < 22; k++) { const mid = (lo + hi) / 2; if (this.at(a, mid)[1] > want) lo = mid; else hi = mid; }
      this.ends.push(lo);
    }
    this.mesh = new T.Mesh(g, mat);
    this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    const line = new T.Mesh(g, LINE); line.frustumCulled = false;
    this.mesh.add(line);
    parent.add(this.mesh);
  }
  private at(a: number, th: number): [number, number, number] {
    const { w, h, d, n } = this.s, x = Math.sin(th) * Math.sin(a), y = Math.cos(th), z = Math.sin(th) * Math.cos(a);
    const k = (Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n) ** (-1 / n);
    return [x * k * w, y * k * h, z * k * d];
  }
  /** 0 is nothing, 1 is all the way down. */
  pour(amount: number) {
    this.mesh.visible = amount > 0.01;
    if (amount === this.shown || !this.mesh.visible) return;
    this.shown = amount;
    const p = this.mesh.geometry.attributes.position!;
    for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) {
      const v = r / ROWS, [x, y, z] = this.at((c / COLS) * Math.PI * 2, v * this.ends[c]! * amount);
      const fat = v > 0.97 ? 0.94 : 1 + 0.035 * smooth(v, 0.6, 0.9); // a fat lip, tucked under at the edge
      p.setXYZ(r * (COLS + 1) + c, x * fat, y, z * fat);
    }
    p.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
    const m = this.mesh.geometry.attributes.normal!;
    for (let r = 0; r <= ROWS; r++) { const i = r * (COLS + 1), j = i + COLS; m.setXYZ(j, m.getX(i), m.getY(i), m.getZ(i)); }
    for (let c = 0; c <= COLS; c++) m.setXYZ(c, 0, 1, 0);
  }
}

/** Lobes that hang down between two heights. */
const lobes = (a: number, high: number, low: number, seed: number) => high + (low - high) * (0.5 + 0.5 * Math.sin(a * 7 + seed)) * (0.65 + 0.35 * Math.sin(a * 3 + seed * 2));

const FALL = 0.42, RUN = 0.6;
export class Gunge {
  private coats: Drape[];
  private drips: T.Mesh[] = [];
  private column: T.Mesh;
  private clock = -1;
  private amount = 0;
  private hit = false;
  /** Called once, when it lands. */
  landed: (() => void) | null = null;

  constructor(side: Side, group: T.Group, torso: T.Object3D, head: T.Object3D, podium: T.Object3D, private top: number) {
    const mo = side === "a", mat = slime();
    const shape = mo ? { w: 0.93, h: 1.12, d: 0.82, n: 3.6 } : { w: 1.09, h: 1.1, d: 0.98, n: 2.6 };
    const mid = mo ? { y: 0.24, z: -0.02 } : { y: 0.16, z: -0.16 };
    const brow = (mo ? 0.56 : 0.44) - mid.y, jaw = -0.62 - mid.y;
    const hair = new Drape(head, mat, shape, (a) => {
      const f = Math.abs(a); // clear of the eyes, down past the ears, one long drip over the nose
      const face = brow + 0.05 * Math.sin(a * 11), sides = lobes(a, jaw + 0.34, jaw - 0.02, mo ? 1 : 2.4);
      const nose = (mo ? 0.42 : 0.36) * Math.exp(-((a / 0.13) ** 2));
      return face + (sides - face) * smooth(f, 0.58, 0.9) - nose;
    });
    put(hair.mesh, 0, mid.y, mid.z);
    const chest = new Drape(torso, mat, { w: mo ? 0.78 : 0.68, h: 0.72, d: 0.62, n: 2.6 }, (a) => lobes(a, 0.18, -0.42, 4));
    put(chest.mesh, 0, 1.42, 0);
    this.coats = [hair, chest];
    if (!mo) { const bun = new Drape(head, mat, { w: 0.5, h: 0.5, d: 0.5, n: 2.1 }, (a) => lobes(a, -0.12, -0.36, 1)); put(bun.mesh, 0.08, 1.26, -0.18); this.coats.push(bun); }
    const pool = new Drape(podium, mat, { w: POD.w / 2 + 0.16, h: 0.2, d: POD.d / 2 + 0.2, n: 5 }, () => -0.12);
    put(pool.mesh, 0, POD.h + 0.12, 0);
    this.coats.push(pool);
    [-1.18, -0.82, -0.36, 0.1, 0.5, 0.94, 1.22].forEach((x, i) => {
      const long = [0.4, 0.68, 0.3, 0.5, 0.26, 0.74, 0.44][i]! * 0.72, stick = new T.CapsuleGeometry(0.12, long, 8, 16); stick.translate(0, -long / 2, 0);
      const mesh = part(stick, mat, { line: "thin", receive: false });
      podium.add(put(mesh, x, POD.h + 0.1, POD.d / 2 + 0.13)); this.drips.push(mesh);
    });
    this.column = part(new T.CylinderGeometry(0.62, 0.78, 1, 28, 10), mat, { receive: false });
    const p = this.column.geometry.attributes.position!;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.12 * Math.sin(a * 5 + y * 3) + 0.08 * Math.sin(y * 17); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    this.column.geometry.computeVertexNormals();
    this.column.add(put(part(ball(0.8, 26), mat, { receive: false }), 0, -0.5, 0));
    group.add(this.column);
    this.show(0); this.column.visible = false;
  }
  /** Out of the way until it's landed. */
  get on() { return this.amount > 0.05; }
  private show(n: number) {
    this.amount = n;
    for (const c of this.coats) c.pour(n);
    for (const d of this.drips) { d.visible = n > 0.3; d.scale.y = Math.max(0.1, smooth(n, 0.3, 1)); }
  }
  update(dt: number, wanted: boolean, still: boolean) {
    if (!wanted) {
      this.clock = -1; this.hit = false; this.column.visible = false;
      if (this.amount > 0) this.show(still ? 0 : Math.max(0, this.amount - dt * 5));
      return;
    }
    if (still) { if (this.amount !== 1) this.show(1); this.column.visible = false; return; }
    if (this.clock < 0) this.clock = 0;
    this.clock += dt;
    const t = this.clock, head = this.top - 0.35;
    if (t < FALL + RUN + 0.2) {
      const foot = t < FALL ? head + (1 - (t / FALL) ** 2) * 9 : head, roof = head + 10 * (1 - smooth(t, FALL + 0.05, FALL + 0.5));
      this.column.visible = roof - foot > 0.25;
      if (this.column.visible) { const long = roof - foot; this.column.position.set(0, foot + long / 2, 0.05); this.column.scale.set(1, long, 1); this.column.children.at(-1)!.scale.set(1, 1 / long, 1); this.column.rotation.y = t * 5; }
    } else this.column.visible = false;
    if (t >= FALL) {
      if (!this.hit) { this.hit = true; this.landed?.(); }
      const n = smooth(t, FALL, FALL + RUN);
      if (n !== this.amount) this.show(n);
    }
  }
}
