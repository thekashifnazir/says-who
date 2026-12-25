/** The host and the two contestants. */
import * as T from "three";
import { babble, Face, LOOKS, type LookName } from "./face";
import { Gunge } from "./gunge";
import { POD, type Side } from "./layout";
import { ball, box, CORAL, ease, inkLine, INK, part, put, SKY, squircle, toy, WHITE } from "./toys";

/* ---------------- the internet ---------------- */
// The same six puffs as the drawing in Internet.tsx, with some depth. x, y, z, radius.
const PUFFS = ([[52, 92, 0, 34], [88, 62, 2, 42], [134, 70, 0, 38], [164, 98, -3, 28], [112, 100, 12, 40], [80, 104, 8, 34], [104, 82, -14, 38]] as const)
  .map(([x, y, z, r]) => [(x - 107) / 46, (90 - y) / 46, z / 46, r / 46] as const);
const SOFT = 0.085;
function field(x: number, y: number, z: number) {
  let sum = 0;
  for (const [cx, cy, cz, r] of PUFFS) sum += Math.exp((r - Math.hypot(x - cx, y - cy, (z - cz) * 1.12)) / SOFT * 1.6);
  return -Math.log(sum) * SOFT / 1.6;
}
function cloudShape() {
  const g = new T.SphereGeometry(1, 120, 84), p = g.attributes.position!, n = g.attributes.normal!;
  const v = new T.Vector3(), d = new T.Vector3();
  const slope = (q: T.Vector3, e = 0.002) => d.set(field(q.x + e, q.y, q.z) - field(q.x - e, q.y, q.z), field(q.x, q.y + e, q.z) - field(q.x, q.y - e, q.z), field(q.x, q.y, q.z + e) - field(q.x, q.y, q.z - e)).normalize();
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 1.95, p.getY(i) * 1.45, p.getZ(i) * 1.35);
  // Pull the ball in onto the puffs, evening out the points between pulls so the dips stay smooth.
  const cols = 121, rows = 85;
  for (let pass = 0; pass < 7; pass++) {
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      for (let k = 0; k < 4; k++) v.addScaledVector(slope(v), -field(v.x, v.y, v.z) * 0.8);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    if (pass === 6) break;
    const was = Float32Array.from(p.array);
    const at = (r: number, c: number, k: number) => was[(r * cols + ((c + cols - 1) % (cols - 1))) * 3 + k]!;
    for (let r = 1; r < rows - 1; r++) for (let c = 0; c < cols; c++) for (let k = 0; k < 3; k++) p.array[(r * cols + c) * 3 + k] = (at(r, c, k) * 2 + at(r - 1, c, k) + at(r + 1, c, k) + at(r, c - 1, k) + at(r, c + 1, k)) / 6;
  }
  for (let i = 0; i < p.count; i++) { slope(v.fromBufferAttribute(p, i), 0.13); n.setXYZ(i, d.x, d.y, d.z); }
  for (let pass = 0; pass < 5; pass++) { // and the shading the same way
    const was = Float32Array.from(n.array), at = (r: number, c: number, k: number) => was[(r * cols + ((c + cols - 1) % (cols - 1))) * 3 + k]!;
    for (let r = 1; r < rows - 1; r++) for (let c = 0; c < cols; c++) for (let k = 0; k < 3; k++) n.array[(r * cols + c) * 3 + k] = (at(r, c, k) + at(r - 1, c, k) + at(r + 1, c, k) + at(r, c - 1, k) + at(r, c + 1, k)) / 5;
  }
  g.computeBoundingSphere();
  return g;
}
/** How far forward the cloud's front is at each point, worked out once. */
function cloudFront(): (x: number, y: number) => number {
  const n = 56, X = 1.1, Y = 0.95, grid = new Float32Array((n + 1) ** 2);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    let z = 2;
    for (let k = 0; k < 40; k++) z -= field((i / n) * 2 * X - X, (j / n) * 2 * Y - Y, z) * 0.85;
    grid[j * (n + 1) + i] = z;
  }
  return (x, y) => {
    const fx = Math.min(n - 0.001, Math.max(0, ((x + X) / (2 * X)) * n)), fy = Math.min(n - 0.001, Math.max(0, ((y + Y) / (2 * Y)) * n));
    const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, at = (a: number, b: number) => grid[b * (n + 1) + a]!;
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
}

export class Host {
  group = new T.Group();
  face: Face;
  private body = new T.Group();
  private tie = new T.Group();
  private at = new T.Vector3(0, 8, 0);
  private here = false;
  private speed = new T.Vector3();
  private size = 1;
  constructor() {
    const white = toy(0xffffff, { rim: 0 });
    white.emissive = new T.Color(0xc9d6ff); white.emissiveIntensity = 0.16;
    const blob = new T.Mesh(cloudShape(), white);
    blob.castShadow = true; blob.receiveShadow = false;
    blob.add(new T.Mesh(blob.geometry, inkLine(4.2)));
    this.face = new Face({ eyeX: 0.46, eyeY: 0.17, eyeW: 0.165, eyeH: 0.22, browY: 0.52, mouthY: -0.36, mouthW: 0.42, line: 0.085, whites: false, tongue: CORAL }, cloudFront());
    // A bow tie, because somebody has to look like they're in charge.
    const wing = new T.CylinderGeometry(0.17, 0.07, 0.3, 20);
    wing.scale(1, 1, 0.55);
    for (const s of [-1, 1]) { const w = part(wing, CORAL, { line: "thin", receive: false }); w.rotation.z = s * -Math.PI / 2; w.position.x = s * 0.19; this.tie.add(w); }
    this.tie.add(part(ball(0.095, 18), 0xffffff, { line: "thin", receive: false }));
    put(this.tie, 0, -1.02, 0.86);
    this.body.add(blob, this.face.group, this.tie);
    this.group.add(this.body);
  }
  update(t: number, dt: number, s: { at: readonly number[]; size: number; look: LookName; talking: boolean; gaze: [number, number]; scan: boolean; still: boolean; laugh: boolean }) {
    const { still } = s;
    if (still || !this.here) { this.here = true; this.at.set(s.at[0]!, s.at[1]!, s.at[2]!); this.size = s.size; this.speed.set(0, 0, 0); }
    else {
      // A soft spring, so it swoops in and settles.
      for (const [k, i] of [["x", 0], ["y", 1], ["z", 2]] as const) { this.speed[k] += ((s.at[i]! - this.at[k]) * 42 - this.speed[k] * 8.4) * dt; this.at[k] += this.speed[k] * dt; }
      this.size = ease(this.size, s.size, 6, dt);
    }
    const bob = still ? 0 : Math.sin(t * 1.5) * 0.07, shake = s.laugh && !still ? Math.sin(t * 24) * 0.035 : 0;
    this.group.position.set(this.at.x, this.at.y + bob + shake, this.at.z);
    this.group.scale.setScalar(this.size);
    const say = s.talking ? (still ? 0.5 : babble(t, 0)) : 0;
    const puff = still ? 0 : Math.sin(t * 1.5 + 0.6) * 0.012 + say * 0.03;
    const rush = Math.min(0.12, this.speed.length() * 0.012);
    this.body.scale.set(1 - puff * 0.6 + rush, 1 + puff - rush * 0.7, 1);
    const gx = s.scan && !still ? Math.sin(t * 4.2) : s.gaze[0], gy = s.scan ? 0.35 : s.gaze[1];
    this.body.rotation.y = ease(this.body.rotation.y, gx * 0.26, still ? 1e4 : 5, dt);
    this.body.rotation.x = ease(this.body.rotation.x, -gy * 0.14, still ? 1e4 : 5, dt);
    this.body.rotation.z = -this.speed.x * 0.035 + (still ? 0 : Math.sin(t * 0.9) * 0.025);
    this.tie.rotation.z = still ? 0 : Math.sin(t * 1.5 + 1.2) * 0.07 - this.speed.x * 0.05;
    this.face.update(dt, LOOKS[s.look], say, gx, gy, still);
  }
}

/* ---------------- Mo and Ellie ---------------- */
export type Act = "idle" | "talk" | "listen" | "freeze" | "win" | "lose" | "wait" | "gunged";
const ACT_LOOK: Record<Act, LookName> = { idle: "sulking", talk: "rowing", listen: "scoffing", freeze: "nervous", win: "joy", lose: "gutted", wait: "smug", gunged: "shocked" };
type Pose = { lean: number; hop: number; nod: number; tip: number; lx: number; ly: number; lz: number; rx: number; ry: number; rz: number };

const LIMB = new T.CapsuleGeometry(0.13, 1, 6, 14), HAND = ball(0.2, 20);
class Limb {
  private a: T.Mesh; private b: T.Mesh; private hand: T.Mesh; private cuff: T.Mesh;
  private up = new T.Vector3(0, 1, 0); private d = new T.Vector3(); private e = new T.Vector3();
  constructor(parent: T.Object3D, sleeve: number, skin: number, private from: T.Vector3) {
    this.a = part(LIMB, sleeve, { line: "thin" }); this.b = part(LIMB, sleeve, { line: "thin" });
    this.hand = part(HAND, skin, { line: "thin" }); this.cuff = part(new T.CylinderGeometry(0.17, 0.17, 0.12, 18), WHITE, { line: "thin" });
    parent.add(this.a, this.b, this.hand, this.cuff);
  }
  private span(m: T.Mesh, p: T.Vector3, q: T.Vector3) {
    this.d.subVectors(q, p);
    const l = this.d.length();
    m.position.copy(p).addScaledVector(this.d, 0.5);
    m.scale.set(1, Math.max(0.1, (l + 0.02) / 1.26), 1);
    m.quaternion.setFromUnitVectors(this.up, this.d.normalize());
  }
  reach(x: number, y: number, z: number) {
    const s = Math.sign(this.from.x), hand = this.hand.position.set(x, y, z);
    const far = hand.distanceTo(this.from), slack = Math.max(0, 1.35 - far);
    this.e.addVectors(this.from, hand).multiplyScalar(0.5).add(this.d.set(s * slack * 0.55, -slack * 0.55, 0.05));
    const elbow = this.e.clone();
    this.span(this.a, this.from, elbow); this.span(this.b, elbow, hand);
    this.cuff.position.lerpVectors(elbow, hand, 0.82);
    this.cuff.quaternion.copy(this.b.quaternion);
  }
}

export class Contestant {
  group = new T.Group();
  face: Face;
  mouthAt = new T.Vector3();
  private torso = new T.Group();
  private head = new T.Group();
  private podium = new T.Group();
  private arms: [Limb, Limb];
  private lamp: T.Mesh; private front: T.MeshToonMaterial; private lampMat: T.MeshToonMaterial;
  private pose: Pose = { lean: 0, hop: 0, nod: 0, tip: 0, lx: -0.7, ly: 1.95, lz: 0.75, rx: 0.7, ry: 1.95, rz: 0.75 };
  private press = 0;
  private bits: T.Object3D[] = [];
  readonly headTop: number;
  readonly gunge: Gunge;
  private card: T.Mesh | null = null;

  constructor(readonly side: Side) {
    const mo = side === "a", shirt = mo ? CORAL : SKY, skin = mo ? 0xa9683f : 0xffc7a1;
    // Torso, collar, arms.
    const body = part(new T.CapsuleGeometry(0.6, 0.85, 10, 32), shirt);
    body.scale.set(mo ? 1.12 : 0.95, 1, 0.8); body.position.y = 1.25;
    this.torso.add(body);
    if (mo) { const c = part(new T.TorusGeometry(0.33, 0.1, 14, 32), WHITE, { line: "thin" }); c.rotation.x = Math.PI / 2; this.torso.add(put(c, 0, 2.02, 0.02)); }
    else { const c = part(new T.TorusGeometry(0.31, 0.13, 14, 32), WHITE, { line: "thin" }); c.rotation.x = Math.PI / 2; this.torso.add(put(c, 0, 2.02, 0.02)); }
    this.arms = [new Limb(this.torso, shirt, skin, new T.Vector3(mo ? -0.6 : -0.52, 1.78, 0.05)), new Limb(this.torso, shirt, skin, new T.Vector3(mo ? 0.6 : 0.52, 1.78, 0.05))];

    // Heads. Mo is a wide block with a flat top. Ellie is an egg under a lot of hair.
    const [w, h, d, n] = mo ? [0.84, 0.74, 0.72, 3.4] as const : [0.72, 0.8, 0.7, 2.35] as const;
    const surf = (x: number, y: number) => d * Math.max(0.02, 1 - Math.abs(x / w) ** n - Math.abs(y / h) ** n) ** (1 / n);
    this.head.add(part(squircle(w, h, d, n), skin));
    this.head.add(put(part(ball(mo ? 0.17 : 0.12, 22), mo ? 0x99583a : 0xffab84, { line: "thin" }), 0, -0.1, surf(0, -0.1) + 0.04));
    if (mo) {
      const hair = 0x2a2140;
      const top = part(squircle(0.74, 0.44, 0.64, 4.2), hair); this.head.add(put(top, 0, 0.86, -0.06));
      for (const s of [-1, 1]) { this.head.add(put(part(ball(0.2, 20), skin, { line: "thin" }), s * 0.88, -0.05, 0)); this.head.add(put(part(box(0.1, 0.42, 0.34, 0.05), hair, { line: "none" }), s * 0.8, 0.3, -0.06)); }
    } else {
      const hair = 0xc8452f;
      const back = part(squircle(0.98, 0.95, 0.72, 2.4), hair); this.head.add(put(back, 0, 0.14, -0.32));
      const bun = part(ball(0.42, 28), hair); this.head.add(put(bun, 0.08, 1.24, -0.18)); this.bits.push(bun);
      const fringe = part(squircle(0.74, 0.3, 0.46, 2.6), hair); fringe.rotation.z = -0.16; this.head.add(put(fringe, -0.04, 0.72, 0.17));
      for (const s of [-1, 1]) {
        this.head.add(put(part(ball(0.33, 24), hair), s * 0.82, -0.32, -0.1));
        const ring = part(new T.TorusGeometry(0.245, 0.032, 10, 36), INK, { line: "none", cast: false }); this.head.add(put(ring, s * 0.29, 0.08, surf(s * 0.29, 0.08) + 0.07));
        this.head.add(put(part(ball(0.075, 14), WHITE, { line: "thin" }), s * 0.78, -0.62, 0.22));
      }
      const bridge = part(new T.CapsuleGeometry(0.026, 0.08, 4, 8), INK, { line: "none", cast: false }); bridge.rotation.z = Math.PI / 2; this.head.add(put(bridge, 0, 0.12, surf(0, 0.12) + 0.08));
    }
    this.face = new Face(mo
      ? { eyeX: 0.31, eyeY: 0.13, eyeW: 0.2, eyeH: 0.22, browY: 0.44, mouthY: -0.41, mouthW: 0.4, line: 0.062, whites: true, tongue: 0xff8f7d }
      : { eyeX: 0.29, eyeY: 0.08, eyeW: 0.17, eyeH: 0.18, browY: 0.36, mouthY: -0.42, mouthW: 0.33, line: 0.055, whites: true, tongue: 0xff8f7d }, surf);
    this.head.add(this.face.group);
    this.head.position.y = mo ? 2.78 : 2.86;
    this.headTop = mo ? 4.05 : 4.5;
    this.torso.add(this.head);

    // The podium: a chunky wedge with a lit lip, a plate for the answer, and a buzzer.
    const c = mo ? CORAL : SKY;
    this.front = toy(c, { rim: 0.2 });
    const main = part(box(POD.w - 0.2, POD.h - 0.3, POD.d, 0.2), this.front); this.podium.add(put(main, 0, (POD.h - 0.3) / 2 + 0.12, 0));
    this.podium.add(put(part(box(POD.w + 0.12, 0.24, POD.d + 0.24, 0.11), WHITE), 0, 0.14, 0));
    this.podium.add(put(part(box(POD.w + 0.1, 0.27, POD.d + 0.2, 0.12), WHITE), 0, POD.h, 0));
    this.podium.add(put(part(box(POD.plate.w + 0.1, POD.plate.h + 0.1, 0.16, 0.07), INK, { line: "none" }), 0, POD.plate.y, POD.d / 2 + 0.03));
    this.podium.add(put(part(new T.CylinderGeometry(0.34, 0.4, 0.14, 28), INK, { line: "none" }), mo ? 0.72 : -0.72, POD.h + 0.18, 0.12));
    this.lampMat = toy(c, { rim: 0.6, glow: 0.12 });
    this.lamp = part(new T.SphereGeometry(0.29, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), this.lampMat); this.podium.add(put(this.lamp, mo ? 0.72 : -0.72, POD.h + 0.22, 0.12));
    this.podium.position.z = POD.z;
    this.group.add(this.torso, this.podium);
    this.gunge = new Gunge(side, this.group, this.torso, this.head, this.podium, this.headTop);
  }
  /** Their name on the podium, painted on so the front row can sit in front of it. */
  label(name: string) {
    if (this.card) { this.podium.remove(this.card); this.card.geometry.dispose(); const m = this.card.material as T.MeshBasicMaterial; m.map?.dispose(); m.dispose(); this.card = null; }
    const c = document.createElement("canvas"); c.width = 944; c.height = 408;
    const x = c.getContext("2d")!;
    x.fillStyle = this.side === "a" ? "#ff8a76" : "#a5dbff"; x.fillRect(0, 0, 944, 408);
    let px = 230; x.fillStyle = "#14213d"; x.textAlign = "center"; x.textBaseline = "middle";
    do { x.font = `${px}px "Bagel Fat One", sans-serif`; px -= 10; } while (x.measureText(name).width > 840 && px > 60);
    if (name) x.fillText(name, 472, 214);
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
    this.card = put(new T.Mesh(new T.PlaneGeometry(POD.plate.w - 0.06, POD.plate.h - 0.06), new T.MeshBasicMaterial({ map })), 0, POD.plate.y, POD.d / 2 + 0.115);
    this.podium.add(this.card);
  }
  buzz() { this.press = 1; }

  update(t: number, dt: number, s: { act: Act; gaze: [number, number]; still: boolean; lit: number; since: number }) {
    const mo = this.side === "a", toward = mo ? 1 : -1, { act, still } = s, k = still ? 0 : 1, p = this.pose;
    const w = (f: number, o = 0) => Math.sin(t * f + o + (mo ? 0 : 1.7)) * k;
    // Resting hands lie on the podium. `near` is the hand on the opponent's side: that's the one that points.
    let near = { x: 0.62, y: 2.03, z: 0.92 }, far = { x: -0.72, y: 2.03, z: 0.88 }, lean = 0, hop = 0, nod = 0, tip = w(1.1) * 0.02;
    if (act === "talk") {
      const jab = Math.max(0, w(8.2)) * 0.22 + (still ? 0.15 : 0);
      near = { x: 1.12 + jab, y: 2.5 + w(8.2) * 0.12, z: 0.72 }; far = { x: -0.95, y: 2.2 + w(5.1, 1) * 0.22, z: 0.7 };
      lean = 0.1; nod = w(8.2) * 0.05; tip = -0.07 + w(4.1) * 0.05; hop = Math.max(0, w(8.2)) * 0.05;
    } else if (act === "listen") { nod = -0.06; tip = 0.1 + w(1.4) * 0.03; lean = -0.05; }
    else if (act === "freeze") { near.x = 0.3; far.x = -0.3; near.y = far.y = 2.18; near.z = far.z = 0.95; hop = Math.abs(w(17)) * 0.018; }
    else if (act === "win") {
      const j = still ? 0 : Math.abs(Math.sin(s.since * 5.2)) * Math.max(0.18, Math.exp(-s.since * 0.5));
      hop = j * 0.55; near = { x: 0.98 + w(10.4) * 0.08, y: 3.35 + j * 0.25, z: 0.3 }; far = { x: -0.98 + w(10.4, 1) * 0.08, y: 3.35 + j * 0.25, z: 0.3 }; tip = w(5.2) * 0.07; nod = -0.1;
    } else if (act === "lose") {
      lean = 0.13; hop = -0.16; nod = 0.24; tip = -0.12; near = { x: 0.5, y: 2.03, z: 0.95 }; far = { x: -0.5, y: 2.03, z: 0.95 };
    } else if (act === "gunged") {
      // Looks up, too late. Then stands there and drips.
      const hit = this.gunge.on;
      hop = hit ? -0.14 : 0; nod = hit ? 0.02 : -0.2; tip = hit ? w(2.2) * 0.04 : 0;
      near = hit ? { x: 1.3, y: 2.32 + w(2.2) * 0.05, z: 0.45 } : { x: 0.55, y: 3.3, z: 0.7 }; far = hit ? { x: -1.3, y: 2.32 + w(2.2, 1) * 0.05, z: 0.45 } : { x: -0.55, y: 3.3, z: 0.7 };
    }
    const want: Pose = { lean, hop, nod, tip, lx: mo ? far.x : -near.x, ly: mo ? far.y : near.y, lz: mo ? far.z : near.z, rx: mo ? near.x : -far.x, ry: mo ? near.y : far.y, rz: mo ? near.z : far.z };
    for (const q of Object.keys(p) as (keyof Pose)[]) p[q] = ease(p[q], want[q], still ? 1e4 : act === "win" || act === "talk" || act === "gunged" ? 16 : 9, dt);
    this.torso.position.y = p.hop + w(1.8) * 0.012;
    this.torso.rotation.set(p.nod * 0.25, toward * (act === "win" ? 0.12 : act === "talk" ? 0.42 : act === "listen" ? 0.34 : 0.22), -toward * p.lean);
    this.head.rotation.set(p.nod - s.gaze[1] * 0.1, s.gaze[0] * 0.38, toward * p.tip);
    this.arms[0].reach(p.lx, p.ly - p.hop * 0.4, p.lz); this.arms[1].reach(p.rx, p.ry - p.hop * 0.4, p.rz);
    for (const b of this.bits) b.scale.setScalar(1 + p.hop * 0.12);
    const look: LookName = act === "idle" ? (mo ? "scoffing" : "sulking") : ACT_LOOK[act];
    this.face.update(dt, LOOKS[look], act === "talk" ? (still ? 0.7 : babble(t, mo ? 1 : 4)) : 0, s.gaze[0], s.gaze[1], still);
    this.gunge.update(dt, act === "gunged", still);
    // Lights and buzzer.
    this.press = still ? 0 : Math.max(0, this.press - dt * 2.2);
    const push = Math.sin(this.press * Math.PI);
    this.podium.scale.set(1 + push * 0.05, 1 - push * 0.09, 1 + push * 0.05);
    this.lamp.scale.y = 1 - push * 0.6;
    this.lampMat.emissiveIntensity = ease(this.lampMat.emissiveIntensity, 0.12 + s.lit * (still ? 0.8 : 0.65 + 0.35 * Math.sin(t * 18)), 20, dt);
    this.front.emissive.setHex(mo ? CORAL : SKY); this.front.emissiveIntensity = ease(this.front.emissiveIntensity, s.lit * 0.22, 10, dt);
  }
}
