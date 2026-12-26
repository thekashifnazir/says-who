/** The three people who come to the door. One body and one way of moving; the clothes, the head and what they're holding are their own. */
import { mouth } from "../mumble";
import * as T from "three";
import type { Ending, Mood, PersonId } from "../../shared/game";
import { babble, Face, LOOKS, type Look, type LookName, type Surf } from "./face";
import { GUNGE } from "./gunge";
import { newMove, Restless, WAYS, type Move, type Room } from "./moves";
import { dress } from "./props";
import { ball, box, CORAL, ease, flat, frontOf, INK, part, print, put, SKY, squircle, toy, WHITE, words, YELLOW } from "./toys";

/* ---------------- arms ---------------- */
const KNUCKLE = new T.CapsuleGeometry(0.075, 0.5, 3, 6);
const HAND = ball(1, 20);
class Limb {
  hand = new T.Group();
  /** Shoulder to elbow. */ readonly a: T.Mesh; private b: T.Mesh; private cuff: T.Mesh;
  private up = new T.Vector3(0, 1, 0); private d = new T.Vector3(); private e = new T.Vector3(); private elbow = new T.Vector3();
  private long: number;
  constructor(parent: T.Object3D, o: { sleeve: number; skin: number; cuff: number; thick: number; fist: number }, private from: T.Vector3) {
    const geo = new T.CapsuleGeometry(o.thick, 1, 6, 16);
    this.long = 1 + o.thick * 2;
    this.a = part(geo, o.sleeve, { line: "thin" }); this.b = part(geo, o.sleeve, { line: "thin" });
    const fist = part(HAND, o.skin, { line: "thin" }); fist.scale.setScalar(o.fist);
    for (const x of [-0.36, 0, 0.36]) { const line = part(KNUCKLE, INK, { line: "none", cast: false }); line.rotation.z = x * -0.25; fist.add(put(line, x, 0.2, 0.93 - Math.abs(x) * 0.2)); }
    this.hand.add(fist);
    this.cuff = part(new T.CylinderGeometry(o.thick * 1.28, o.thick * 1.28, 0.14, 20), o.cuff, { line: "thin" });
    parent.add(this.a, this.b, this.hand, this.cuff);
  }
  private span(m: T.Mesh, p: T.Vector3, q: T.Vector3) {
    this.d.subVectors(q, p);
    const l = this.d.length();
    m.position.copy(p).addScaledVector(this.d, 0.5);
    m.scale.set(1, Math.max(0.1, (l + 0.1) / this.long), 1);
    m.quaternion.setFromUnitVectors(this.up, this.d.normalize());
  }
  reach(x: number, y: number, z: number) {
    const s = Math.sign(this.from.x), hand = this.hand.position.set(x, y, z);
    const slack = Math.max(0, 1.5 - hand.distanceTo(this.from));
    this.e.addVectors(this.from, hand).multiplyScalar(0.5).add(this.d.set(s * slack * 0.55, -slack * 0.6, -0.05));
    const elbow = this.elbow.copy(this.e);
    this.span(this.a, this.from, elbow); this.span(this.b, elbow, hand);
    this.cuff.position.lerpVectors(elbow, hand, 0.8);
    this.cuff.quaternion.copy(this.b.quaternion);
  }
}

/* ---------------- clothes that lie on a rounded body ---------------- */
type Edge = (u: number) => number;
/** A piece of cloth between two curves, u from -1 to 1 across. */
function cloth(front: Surf, color: number | T.Material, x0: number, x1: number, top: Edge, bottom: Edge, { lift = 0.03, order = 1, edge = 0.035 } = {}) {
  const N = 28, M = 10, make = (grow: number, up: number) => {
    const g = new T.BufferGeometry(), at: number[] = [], uv: number[] = [], index: number[] = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      const u = (i / N) * 2 - 1, v = j / M, x = x0 + ((u + 1) / 2) * (x1 - x0) + u * grow, t = top(u) + grow, b = Math.min(t, bottom(u) - grow), y = t + (b - t) * v;
      at.push(x, y, front(x, y) + up); uv.push(i / N, 1 - v);
      if (i < N && j < M) { const a = i * (M + 1) + j; index.push(a, a + 1, a + M + 1, a + M + 1, a + 1, a + M + 2); }
    }
    g.setAttribute("position", new T.Float32BufferAttribute(at, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
    return g;
  };
  const mat = typeof color === "number" ? toy(color) : color;
  Object.assign(mat, { polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order * 4 });
  const m = new T.Mesh(make(0, lift), mat); m.receiveShadow = true;
  if (edge) { const e = new T.Mesh(make(edge, lift - 0.008), flat(INK)); Object.assign(e.material, { polygonOffset: true, polygonOffsetFactor: -order + 0.5, polygonOffsetUnits: -order * 4 + 2 }); m.add(e); }
  return m;
}
/** A squircle that's wider at the top or the bottom. */
function trunk(w: number, h: number, d: number, n: number, taper: number) {
  const geo = squircle(w, h, d, n), p = geo.attributes.position!, f = frontOf(w, h, d, n);
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + (taper * p.getY(i)) / h));
  geo.computeVertexNormals();
  const surf: Surf = (x, y) => f(x / (1 + (taper * y) / h), y);
  return { geo, surf };
}
const printed = (map: T.Texture) => { const m = toy(WHITE); m.map = map; return m; };

type Pose = { lx: number; ly: number; lz: number; rx: number; ry: number; rz: number };
type Looks = {
  torso: T.Group; head: T.Group; face: Face; arms: [Limb, Limb]; rest: Pose;
  /** What they do with their hands when they're making a point, and when they've remembered whose parcel it is. */
  chat: Pose; clutch: Pose; headY: number;
  /** Gets flattened on the glass. */ nose: T.Object3D;
  /** The one thing that can be left at home, if they've brought something better. */ spare?: T.Object3D;
  extra?: (t: number, dt: number, s: Now, m: Move) => void;
};
export type Now = { mood: Mood; suspicion: number; talking: boolean; listening: boolean; ending: Ending | null; since: number; closed: boolean; still: boolean; pointer: [number, number]; partner: number; naming?: "" | "ask" | "wait" | "stare";
  reading: boolean; room: Room; /** Seconds since they stopped wondering about you. */ relief: number; /** You've been caught: seconds since the door slammed. Less than nothing before it does. */ gone: number };

/** Holding something: it sits in the hand and can be tipped. */
function hold(limb: Limb, thing: T.Group, x = 0, y = 0, z = 0) { limb.hand.add(put(thing, x, y, z)); return thing; }

/* ---------------- the neighbour: cardigan, party hat, somebody else's parcel ---------------- */
function neighbour(): Looks {
  const torso = new T.Group(), head = new T.Group(), skin = 0xffc7a1, wool = 0xf3b32f, grey = 0xe9e6f5;
  const body = trunk(1.06, 1.22, 0.76, 2.5, -0.1), at = 1.06;
  torso.add(put(part(body.geo, wool), 0, at, 0));
  const front = new T.Group(); put(front, 0, at, 0); torso.add(front);
  const vee = (u: number) => 0.02 + Math.abs(u) * 1.0;
  front.add(cloth(body.surf, WHITE, -0.42, 0.42, () => 1.08, vee, { edge: 0.05 }));
  front.add(cloth(body.surf, 0x4a6ef0, -0.1, 0.1, () => 1, (u) => 0.12 + Math.abs(u) * 0.12, { lift: 0.05, order: 3 }));
  front.add(cloth(body.surf, INK, -0.022, 0.022, () => 0, () => -1.05, { lift: 0.03, order: 2, edge: 0 }));
  for (const y of [-0.16, -0.46, -0.76]) front.add(put(part(ball(0.075, 14), 0x7a4a2c, { line: "thin" }), 0.13, y, body.surf(0.13, y) + 0.05));
  for (const s of [-1, 1]) { const c = part(squircle(0.26, 0.13, 0.12, 3), WHITE, { line: "thin" }); c.rotation.set(0.35, 0, s * 0.55); torso.add(put(c, s * 0.25, 2.02, 0.42)); }

  const W = 0.8, H = 0.84, D = 0.74, surf = frontOf(W, H, D, 2.35);
  head.add(part(squircle(W, H, D, 2.35), skin));
  for (const s of [-1, 1]) {
    head.add(put(part(squircle(0.17, 0.24, 0.13, 2.2), skin, { line: "thin" }), s * 0.86, -0.02, -0.02));
    for (const [x, y, z, r] of [[0.76, 0.27, -0.12, 0.2], [0.82, 0.05, -0.27, 0.23], [0.74, -0.2, -0.3, 0.2]] as const) head.add(put(part(ball(r, 20), grey, { line: "thin" }), s * x, y, z));
    // Half a moustache each side.
    const m = part(squircle(0.25, 0.115, 0.13, 2.2), grey, { line: "thin" }); m.rotation.set(0, s * 0.35, s * -0.3); head.add(put(m, s * 0.2, -0.27, surf(s * 0.2, -0.27) + 0.03));
  }
  const nose = part(squircle(0.19, 0.16, 0.17, 2.1), 0xff9a7c, { line: "thin" }); head.add(put(nose, 0, -0.1, surf(0, -0.1) + 0.08));
  // The paper hat out of a cracker. It's been on since lunch.
  const hat = new T.CylinderGeometry(0.66, 0.62, 0.42, 60, 1, true), hp = hat.attributes.position!;
  for (let i = 0; i < hp.count; i++) if (hp.getY(i) > 0) { const a = Math.atan2(hp.getX(i), hp.getZ(i)); hp.setY(i, 0.05 + 0.3 * Math.abs(((a / (Math.PI * 2)) * 10 + 10.5) % 1 * 2 - 1)); }
  hat.computeVertexNormals();
  const paper = toy(0x4fc46a); paper.side = T.DoubleSide;
  // Paper's too thin for the usual outline, so a slightly taller ink one stands just inside it.
  const edge = hat.clone(), ep = edge.attributes.position!;
  for (let i = 0; i < ep.count; i++) ep.setXYZ(i, ep.getX(i) * 0.985, ep.getY(i) + (ep.getY(i) > 0 ? 0.07 : 0), ep.getZ(i) * 0.985);
  const crown = part(hat, paper, { line: "none" }); crown.add(new T.Mesh(edge, flat(INK)));
  crown.rotation.set(-0.1, 0, 0.13); crown.scale.z = 0.9; head.add(put(crown, 0.03, 0.89, -0.03));
  const face = new Face({ eyeX: 0.28, eyeY: 0.17, eyeW: 0.18, eyeH: 0.2, browY: 0.45, mouthY: -0.47, mouthW: 0.34, line: 0.058, bushy: 1.35, tongue: 0xff8f7d }, surf);
  head.add(face.group);

  const make = (s: number) => new Limb(torso, { sleeve: wool, skin, cuff: 0xd98f14, thick: 0.18, fist: 0.23 }, new T.Vector3(s * 0.84, 1.72, 0.05));
  const arms: [Limb, Limb] = [make(-1), make(1)];
  const parcel = new T.Group();
  parcel.add(part(box(1.02, 0.74, 0.62, 0.06), 0xd09a5e));
  parcel.add(put(part(box(0.2, 0.76, 0.64, 0.02), 0xf0d9a8, { line: "none" }), -0.26, 0, 0));
  const label = printed(print(256, 200, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 256, 200); c.fillStyle = "#ff6f57"; c.fillRect(0, 0, 256, 74); words(c, "FRAGILE", 128, 40, 56, "#fff"); c.fillStyle = "#14213d"; for (const [y, w] of [[96, 190], [124, 140], [152, 170]] as const) c.fillRect(24, y, w, 13); }));
  parcel.add(put(new T.Mesh(new T.PlaneGeometry(0.54, 0.42), label), 0.17, 0.02, 0.318));
  parcel.rotation.set(0.05, 0.22, 0.07); hold(arms[0], parcel, 0.32, 0.27, -0.02);
  const mug = new T.Group();
  mug.add(part(new T.CylinderGeometry(0.27, 0.25, 0.48, 32), WHITE));
  mug.add(put(part(new T.TorusGeometry(0.14, 0.05, 10, 24), WHITE, { line: "thin" }), 0.3, 0, 0));
  mug.add(put(part(new T.CylinderGeometry(0.225, 0.225, 0.02, 28), 0x7a4a2c, { line: "none", cast: false }), 0, 0.236, 0));
  const slogan = printed(print(256, 200, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 256, 200); words(c, "No. 2", 128, 80, 92, "#ff6f57"); words(c, "NEIGHBOUR", 128, 158, 40); }));
  const wrap = new T.Mesh(new T.CylinderGeometry(0.274, 0.256, 0.4, 24, 1, true, -0.95, 1.9), slogan); mug.add(wrap);
  mug.rotation.y = -0.15; hold(arms[1], mug, -0.08, 0.26, 0.18);
  return { torso, head, face, arms, nose, headY: 2.82, rest: { lx: -0.62, ly: 0.72, lz: 0.98, rx: 0.86, ry: 1.12, rz: 0.92 }, chat: { lx: -0.6, ly: 0.78, lz: 1, rx: 1.02, ry: 1.45, rz: 0.9 }, clutch: { lx: -0.5, ly: 0.85, lz: 1.08, rx: 0.62, ry: 0.9, rz: 0.98 },
    extra: (_t, dt, s, m) => { // the tea goes over while they stare
      const tip = s.ending === "wrong" ? Math.min(1.25, s.since * 0.55) : s.ending === "right" ? -0.25 : 0; mug.rotation.z = ease(mug.rotation.z, -tip, s.still ? 1e4 : 6, dt); mug.rotation.x = m.tip * -0.75;
    } };
}

/* ---------------- the gym regular: vest, towel, shaker, tiny dumbbell ---------------- */
function gym(): Looks {
  const torso = new T.Group(), head = new T.Group(), skin = 0xa5653f, vest = SKY;
  const body = trunk(1.02, 1.2, 0.72, 2.9, 0.2), at = 1.06;
  torso.add(put(part(body.geo, vest), 0, at, 0));
  const front = new T.Group(); put(front, 0, at, 0); torso.add(front);
  front.add(cloth(body.surf, skin, -0.42, 0.42, () => 1.12, (u) => 0.5 + 0.55 * u ** 4, { edge: 0.05 }));
  const badge = printed(print(512, 220, (c) => { c.fillStyle = "#83cdff"; c.fillRect(0, 0, 512, 220); words(c, "GYM", 256, 116, 210, "#fff"); c.lineWidth = 8; c.strokeStyle = "#14213d"; c.strokeText("GYM", 256, 116); words(c, "GYM", 256, 116, 210, "#fff"); }));
  front.add(cloth(body.surf, badge, -0.72, 0.72, () => 0.33, () => -0.29, { edge: 0, order: 2 }));
  for (const s of [-1, 1]) torso.add(put(part(ball(0.37, 28), skin), s * 1.08, 1.68, 0.02));
  torso.add(put(part(new T.CylinderGeometry(0.42, 0.52, 0.5, 28), skin), 0, 2.12, 0));
  // Towel round the neck, hanging down both sides.
  const roll = part(new T.TorusGeometry(0.56, 0.16, 14, 36), WHITE); roll.rotation.x = Math.PI / 2 - 0.12; roll.scale.y = 0.86; torso.add(put(roll, 0, 2.12, 0.02));
  for (const s of [-1, 1]) {
    const end = new T.Group(); end.add(part(box(0.38, 0.8, 0.15, 0.07), WHITE));
    for (const y of [-0.17, -0.27]) end.add(put(part(box(0.39, 0.05, 0.16, 0.02), CORAL, { line: "none" }), 0, y, 0));
    end.rotation.set(-0.12, s * 0.2, s * -0.06); torso.add(put(end, s * 0.62, s < 0 ? 1.76 : 1.84, 0.66));
  }
  const W = 0.84, H = 0.76, D = 0.74, surf = frontOf(W, H, D, 3.5);
  head.add(part(squircle(W, H, D, 3.5), skin));
  for (const s of [-1, 1]) head.add(put(part(ball(0.19, 20), skin, { line: "thin" }), s * 0.88, -0.06, 0));
  const nose = part(squircle(0.2, 0.15, 0.15, 2.2), 0x8f4f30, { line: "thin" }); head.add(put(nose, 0, -0.13, surf(0, -0.13) + 0.05));
  // Hair on top, headband round it.
  const hair = 0x2a2140;
  head.add(put(part(squircle(0.8, 0.4, 0.7, 3.4), hair), 0, 0.86, -0.04));
  for (const [x, y, z, r] of [[-0.5, 1.06, 0.1, 0.24], [-0.17, 1.17, 0.2, 0.27], [0.2, 1.16, 0.18, 0.27], [0.52, 1.05, 0.08, 0.24], [0, 1.2, -0.25, 0.32]] as const) head.add(put(part(ball(r, 18), hair, { line: "thin" }), x, y, z));
  head.add(put(part(squircle(0.86, 0.16, 0.77, 3.4), YELLOW), 0, 0.72, 0));
  head.add(put(part(squircle(0.868, 0.045, 0.777, 3.4), CORAL, { line: "none" }), 0, 0.72, 0));
  // Three drops of sweat, in December.
  for (const [x, y, r] of [[-0.66, 0.3, 0.06], [0.7, 0.24, 0.05]] as const) { const d = part(squircle(r, r * 1.6, r, 2), 0xd6f1ff, { line: "thin", cast: false }); head.add(put(d, x, y, surf(x, y) + 0.03)); }
  const face = new Face({ eyeX: 0.31, eyeY: 0.09, eyeW: 0.19, eyeH: 0.19, browY: 0.335, mouthY: -0.4, mouthW: 0.44, line: 0.062, bushy: 1.2, tongue: 0xff8f7d }, surf);
  head.add(face.group);

  const make = (s: number) => new Limb(torso, { sleeve: skin, skin, cuff: s < 0 ? WHITE : INK, thick: 0.24, fist: 0.26 }, new T.Vector3(s * 1.08, 1.64, 0.05));
  const arms: [Limb, Limb] = [make(-1), make(1)];
  const bell = new T.Group();
  const bar = part(new T.CylinderGeometry(0.07, 0.07, 0.86, 14), 0xc9d4ff, { line: "thin" }); bar.rotation.z = Math.PI / 2; bell.add(bar);
  for (const s of [-1, 1]) { const w = part(new T.CylinderGeometry(0.24, 0.24, 0.2, 8), 0xff8fc0); w.rotation.z = Math.PI / 2; bell.add(put(w, s * 0.38, 0, 0)); }
  bell.rotation.set(0, 0.25, 0.12); hold(arms[0], bell, 0, 0.02, 0.1);
  const shaker = new T.Group();
  shaker.add(part(new T.CylinderGeometry(0.25, 0.21, 0.66, 28), 0xeef3ff), put(part(new T.CylinderGeometry(0.256, 0.225, 0.36, 28), 0xffb3c8, { line: "none" }), 0, -0.13, 0));
  shaker.add(put(part(new T.CylinderGeometry(0.27, 0.27, 0.16, 28), CORAL), 0, 0.38, 0), put(part(new T.CylinderGeometry(0.09, 0.11, 0.14, 16), CORAL, { line: "thin" }), 0.09, 0.5, 0));
  hold(arms[1], shaker, 0, 0.18, 0.2);
  return { torso, head, face, arms, nose, spare: bell, headY: 2.98, rest: { lx: -0.62, ly: 0.6, lz: 1.02, rx: 1.0, ry: 1.12, rz: 0.92 }, chat: { lx: -0.64, ly: 0.8, lz: 1.02, rx: 1.08, ry: 1.42, rz: 0.9 }, clutch: { lx: -0.35, ly: 1.0, lz: 1.05, rx: 0.42, ry: 0.95, rz: 1.05 },
    extra: (t, _dt, s, m) => { // can't stop training
      const busy = s.still || s.ending || s.closed || !bell.visible || s.mood === "suspicious" ? 0 : 1 - m.lk;
      arms[0].hand.position.y += busy * Math.max(0, Math.sin(t * 3.1)) * 0.42; arms[0].hand.position.z -= busy * Math.max(0, Math.sin(t * 3.1)) * 0.12;
      shaker.rotation.z = busy * (Math.sin(t * 0.7) > 0.6 ? Math.sin(t * 30) * 0.16 : 0) - (s.ending === "wrong" ? Math.min(1.4, s.since * 0.6) : 0);
    } };
}

/* ---------------- the boss: smart coat, lanyard the wrong way round, wine with the price on ---------------- */
function boss(): Looks {
  const torso = new T.Group(), head = new T.Group(), skin = 0xe2a676, coat = 0xf0604a, dark = 0xc33d2c, hair = 0xeceef9;
  const body = trunk(0.98, 1.24, 0.7, 2.7, 0.06), at = 1.06;
  torso.add(put(part(body.geo, coat), 0, at, 0));
  const front = new T.Group(); put(front, 0, at, 0); torso.add(front);
  front.add(cloth(body.surf, WHITE, -0.38, 0.38, () => 1.1, (u) => -0.12 + Math.abs(u) * 1.12, { edge: 0.045 }));
  for (const s of [-1, 1]) { // lapels
    const x0 = s < 0 ? -0.62 : 0.03, inner = (u: number) => (s < 0 ? (1 - u) / 2 : (u + 1) / 2); // 0 in the middle, 1 at the shoulder
    front.add(cloth(body.surf, dark, x0, x0 + 0.59, (u) => -0.08 + Math.min(1.12, inner(u) * 1.75), (u) => -0.2 + Math.max(0, inner(u) - 0.12) ** 0.8 * 1.0, { lift: 0.05, order: 3, edge: 0.03 }));
  }
  front.add(cloth(body.surf, INK, -0.022, 0.022, () => -0.18, () => -1.1, { lift: 0.03, order: 2, edge: 0 }));
  for (const y of [-0.42, -0.78]) for (const s of [-1, 1]) front.add(put(part(ball(0.085, 16), INK, { line: "none" }), s * 0.24, y, body.surf(s * 0.24, y) + 0.04));
  torso.add(put(part(new T.CylinderGeometry(0.3, 0.36, 0.4, 24), skin, { line: "thin" }), 0, 2.14, 0));
  for (const s of [-1, 1]) { const c = part(squircle(0.3, 0.17, 0.13, 3.4), WHITE, { line: "thin" }); c.rotation.set(0.4, s * 0.2, s * 0.62); torso.add(put(c, s * 0.27, 2.06, 0.36)); }
  // The lanyard, and the card that never faces the right way.
  const badge = new T.Group();
  for (const s of [-1, 1]) front.add(cloth(body.surf, YELLOW, s < 0 ? -0.34 : 0.0, s < 0 ? 0 : 0.34, (u) => 0.2 + (s < 0 ? 1 - u : 1 + u) * 0.42, (u) => 0.08 + (s < 0 ? 1 - u : 1 + u) * 0.42, { lift: 0.09, order: 5, edge: 0.026 }));
  const back = printed(print(240, 300, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 240, 300); words(c, "NAME", 120, 78, 68); words(c, "ON OTHER", 120, 142, 43); words(c, "SIDE", 120, 192, 43); c.lineWidth = 12; c.strokeStyle = "#ff6f57"; c.beginPath(); c.arc(120, 226, 34, 0.5, 2.7); c.stroke(); c.beginPath(); c.moveTo(80, 226); c.lineTo(92, 258); c.lineTo(108, 236); c.stroke(); }));
  badge.add(part(box(0.5, 0.62, 0.06, 0.03), WHITE), put(new T.Mesh(new T.PlaneGeometry(0.46, 0.57), back), 0, 0, 0.034), put(part(box(0.12, 0.12, 0.07, 0.03), INK, { line: "none" }), 0, 0.35, 0));
  const swing = new T.Group(); swing.add(put(badge, 0, -0.36, 0)); torso.add(put(swing, 0, at + 0.14, body.surf(0, 0) + 0.13));

  const W = 0.72, H = 0.88, D = 0.72, surf = frontOf(W, H, D, 2.6);
  head.add(part(squircle(W, H, D, 2.6), skin));
  for (const s of [-1, 1]) head.add(put(part(squircle(0.12, 0.19, 0.12, 2.2), skin, { line: "thin" }), s * 0.76, -0.05, -0.02));
  const nose = part(squircle(0.12, 0.2, 0.17, 2.1), 0xd28a5c, { line: "thin" }); head.add(put(nose, 0, -0.08, surf(0, -0.08) + 0.06));
  // Silver hair with a great deal of swoop.
  head.add(put(part(squircle(0.84, 0.78, 0.7, 2.6), hair), 0, 0.34, -0.26));
  const swoop = part(squircle(0.62, 0.3, 0.44, 2.4), hair); swoop.rotation.z = -0.3; head.add(put(swoop, 0.14, 0.92, 0.2));
  const flick = part(squircle(0.36, 0.22, 0.34, 2.3), hair); flick.rotation.z = 0.55; head.add(put(flick, -0.5, 0.78, 0.2));
  for (const s of [-1, 1]) {
    const ring = part(new T.TorusGeometry(0.2, 0.036, 10, 4 * 9), INK, { line: "none", cast: false }), rp = ring.geometry.attributes.position!;
    for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), r = Math.hypot(x, y) || 1, k = (Math.abs(x / r) ** 4 + Math.abs(y / r) ** 4) ** -0.25; rp.setXY(i, x * k * 1.12, y * k * 1.02); }
    head.add(put(ring, s * 0.29, 0.1, surf(s * 0.29, 0.1) + 0.09)); ring.rotation.y = s * 0.2;
  }
  const bridge = part(new T.CapsuleGeometry(0.03, 0.09, 4, 8), INK, { line: "none", cast: false }); bridge.rotation.z = Math.PI / 2; head.add(put(bridge, 0, 0.15, surf(0, 0.15) + 0.1));
  const face = new Face({ eyeX: 0.28, eyeY: 0.09, eyeW: 0.16, eyeH: 0.165, browY: 0.44, mouthY: -0.49, mouthW: 0.31, line: 0.055, tongue: 0xff8f7d }, surf);
  head.add(face.group);

  const make = (s: number) => new Limb(torso, { sleeve: coat, skin, cuff: dark, thick: 0.19, fist: 0.21 }, new T.Vector3(s * 0.84, 1.76, 0.05));
  const arms: [Limb, Limb] = [make(-1), make(1)];
  const bag = new T.Group(), purple = 0x7a4fe0;
  bag.add(part(box(0.62, 0.82, 0.4, 0.05), purple));
  const front2 = printed(print(248, 328, (c) => { c.fillStyle = "#7a4fe0"; c.fillRect(0, 0, 248, 328); c.fillStyle = "#fff"; for (const [x, y, r] of [[40, 40, 9], [130, 26, 7], [208, 60, 10], [30, 290, 8], [120, 300, 10], [214, 280, 7]] as const) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.save(); c.translate(124, 164); c.rotate(-0.12); c.fillStyle = "#ffe04a"; c.strokeStyle = "#14213d"; c.lineWidth = 9; c.beginPath(); c.roundRect(-104, -66, 208, 132, 18); c.fill(); c.stroke(); words(c, "£4.99", 0, 6, 64); c.restore(); }));
  bag.add(put(new T.Mesh(new T.PlaneGeometry(0.58, 0.77), front2), 0, 0, 0.204));
  bag.add(put(part(new T.CylinderGeometry(0.15, 0.15, 0.5, 20), 0x1f7a55), 0.02, 0.5, 0), put(part(new T.CylinderGeometry(0.075, 0.12, 0.36, 18), 0x1f7a55), 0.02, 0.88, 0), put(part(new T.CylinderGeometry(0.09, 0.09, 0.2, 18), YELLOW, { line: "thin" }), 0.02, 1.05, 0));
  for (const [x, r] of [[-0.2, 0.3], [0.22, -0.35]] as const) { const p = part(squircle(0.17, 0.2, 0.12, 2), WHITE, { line: "thin" }); p.rotation.z = r; bag.add(put(p, x, 0.44, 0.03)); }
  hold(arms[0], bag, 0.02, 0.12, 0.27);
  return { torso, head, face, arms, nose, headY: 2.92, rest: { lx: -0.74, ly: 0.9, lz: 0.9, rx: 0.8, ry: 1.06, rz: 0.92 }, chat: { lx: -0.76, ly: 0.95, lz: 0.9, rx: 1.12, ry: 1.9, rz: 0.95 }, clutch: { lx: -0.14, ly: 0.95, lz: 0.95, rx: 0.42, ry: 1.2, rz: 1.25 },
    extra: (t, dt, s, m) => { bag.rotation.y = ease(bag.rotation.y, m.tip * -1.25, s.still ? 1e4 : 7, dt); swing.rotation.z = s.still ? 0.06 : 0.05 + Math.sin(t * 1.9) * 0.045 + (s.talking ? Math.sin(t * 5) * 0.03 : 0); bag.rotation.z = ease(bag.rotation.z, s.ending === "wrong" ? 0.12 : s.ending === "right" ? -0.12 : 0.03, 5, dt); } };
}

/* ---------------- today's paper ---------------- */
function newspaper() {
  const g = new T.Group(), page = printed(print(400, 500, (c) => {
    c.fillStyle = "#fffaf0"; c.fillRect(0, 0, 400, 500); words(c, "TODAY", 200, 58, 92); c.fillRect(22, 108, 356, 8);
    c.fillStyle = "#83cdff"; c.fillRect(24, 134, 200, 150); c.fillStyle = "#4fae6e"; c.fillRect(24, 236, 200, 48); c.fillStyle = "#ffe04a"; c.beginPath(); c.arc(174, 178, 25, 0, 7); c.fill();
    c.strokeStyle = "#14213d"; c.lineWidth = 6; c.strokeRect(24, 134, 200, 150); c.fillStyle = "#14213d";
    for (let i = 0; i < 6; i++) c.fillRect(244, 138 + i * 26, i === 5 ? 80 : 132, 11);
    for (const x of [24, 212]) for (let i = 0; i < 7; i++) c.fillRect(x, 312 + i * 25, i === 6 ? 90 : 164, 10);
  }));
  g.add(part(box(0.86, 1.08, 0.09, 0.03), 0xfffaf0), put(new T.Mesh(new T.PlaneGeometry(0.82, 1.03), page), 0, 0, 0.048), put(part(box(0.87, 0.035, 0.1, 0.01), 0xcfc8ba, { line: "none" }), 0, -0.5, 0));
  return g;
}
/** Where it lives when nobody's reading it: under an arm, or sticking out of a pocket. */
const TUCK: Record<PersonId, { at: [number, number, number]; turn: [number, number, number]; size: number }> = {
  neighbour: { at: [0.72, 0.72, 0.5], turn: [-0.1, 0.45, -0.2], size: 0.66 },
  gym: { at: [0.9, 1.28, 0.36], turn: [0.1, 0.5, -1.15], size: 0.72 },
  boss: { at: [0.62, 0.62, 0.56], turn: [-0.1, 0.35, -0.16], size: 0.66 },
};

const MAKERS: Record<PersonId, () => Looks> = { neighbour, gym, boss };
const UP_FRONT = new T.Vector3(-0.45, 0.36, 0.06), READ = new T.Euler(-0.32, -0.12, 0.05);
const PARTS = Object.keys(LOOKS.warm) as (keyof Look)[], HANDS = ["lx", "ly", "lz", "rx", "ry", "rz"] as const satisfies readonly (keyof Pose)[];
/** Makes one face more like another, or exactly like it. Written over the top, so there's nothing to throw away. */
function toward(a: Look, b: Look, k = 1) { for (const q of PARTS) a[q] += (b[q] - a[q]) * k; }
function wear(a: Look, b: Look) { for (const q of PARTS) a[q] = b[q]; }
const place = (p: Pose, lx: number, ly: number, lz: number, rx: number, ry: number, rz: number) => { p.lx = lx; p.ly = ly; p.lz = lz; p.rx = rx; p.ry = ry; p.rz = rz; };
const CALM = newMove(), STILL_BODY = { x: 0, y: 0, z: 0, yaw: 0, roll: 0, pitch: 0, hy: 0, hx: 0, hz: 0 }, BODY = Object.keys(STILL_BODY) as (keyof typeof STILL_BODY)[];

export class Person {
  group = new T.Group();
  /** Where their mouth is, for the page's speech bubble. */
  mouth = new T.Object3D();
  private l: Looks;
  private lean = new T.Group();
  private pose: Pose;
  private body = { ...STILL_BODY }; private b = { ...STILL_BODY };
  private look: Look = { ...LOOKS.warm }; private want: Pose; private restless: Restless;
  /** What they're up to, for the bits of it that aren't them: knocking, and eyes at the letterbox. */
  get move() { return this.restless.move; }
  /** Where they've got to, from where they started. */
  get place() { return this.lean.position; }
  private flecks: T.Mesh[] = [];
  private paper = newspaper(); private lift = 0; private puff: T.Mesh;
  private a = new T.Vector3(); private q = new T.Quaternion(); private e = new T.Euler();
  private glance = { x: 0, until: 0, next: 3 };
  constructor(readonly id: PersonId) {
    const l = (this.l = MAKERS[id]());
    this.pose = { ...l.rest }; this.want = { ...l.rest }; this.restless = new Restless(id);
    const legs = part(squircle(id === "gym" ? 0.84 : 0.97, 0.95, 0.6, 4), id === "gym" ? 0x2f4a9e : 0x2a3a78); this.lean.add(put(legs, 0, -0.42, -0.03));
    l.head.position.y = l.headY; l.torso.add(l.head);
    this.lean.add(l.torso); this.group.add(this.lean);
    l.head.add(put(this.mouth, 0, -0.42, 0.75));
    l.torso.add(this.paper);
    this.puff = new T.Mesh(ball(0.2, 16), Object.assign(flat(0xf2f6ff), { transparent: true, opacity: 0, depthWrite: false })); this.puff.visible = false; l.head.add(this.puff);
    // A bit of what lands on you gets them too.
    const goo = toy(GUNGE, { rim: 0.9, glow: 0.12 });
    for (const [x, y, w, h] of [[-0.5, -0.24, 0.15, 0.12], [-0.53, -0.38, 0.055, 0.13], [0.55, -0.32, 0.08, 0.07]] as const) { const m = part(squircle(w, h, 0.06, 2.1), goo, { line: "thin", cast: false }); m.visible = false; l.head.add(put(m, x, y, 0.66 * Math.sqrt(Math.max(0.1, 1 - x * x)))); this.flecks.push(m); }
  }
  private dressed = { instead: false, up: 0, undo: () => {} }; private tonight: string | null = null;
  /** What they've brought with them tonight. */
  bring(tonight: string | null) {
    if (tonight === this.tonight) return;
    this.tonight = tonight; this.dressed.undo();
    const { torso, head, arms, spare } = this.l;
    this.dressed = dress({ torso, head, left: arms[0].hand, right: arms[1].hand, sleeve: arms[1].a }, tonight);
    if (spare) spare.visible = !this.dressed.instead;
  }
  fleck(k: number) { for (const [i, m] of this.flecks.entries()) { m.visible = k > 0; if (i === 1) m.scale.y = 0.3 + k; } }

  update(t: number, dt: number, s: Now) {
    const { l, look, want, b } = this, { still, ending, since, room } = s, frozen = ending === "wrong", live = still || frozen ? 0 : 1, w = (f: number, o = 0) => Math.sin(t * f + o) * live;
    const doubt = ending ? 0 : Math.min(1, Math.max(0, s.suspicion - 1) / 2), wonder = !ending && s.suspicion >= 1;
    const m = still ? CALM : this.restless.step(dt, s), way = WAYS[this.id], sway = still || ending ? 1 : way.sway, loud = still || ending ? 1 : way.loud * (s.mood === "proud" || s.mood === "suspicious" ? 1.35 : 1);
    let gx = s.pointer[0] * 0.35, gy = s.pointer[1] * 0.25, talk = 0, quick = 9;
    wear(look, LOOKS[s.mood as LookName]); Object.assign(want, l.rest);
    if (this.id === "boss") want.ry += this.dressed.up; else want.ly += this.dressed.up;
    b.x = w(0.8) * 0.045 * sway; b.y = w(1.9) * 0.018; b.z = doubt * 0.8; b.yaw = w(0.5) * 0.05 * sway; b.roll = w(0.8) * -0.015 * sway; b.pitch = doubt * 0.09; b.hy = b.hx = 0; b.hz = w(1.1) * 0.02 * sway;
    // One: a single eyebrow goes up. Two: the eyes narrow and they lean in. Three: more of both.
    if (wonder && doubt === 0 && s.mood !== "suspicious") { look.happy = look.tilt = look.mouth = 0; look.brow = 0.05; look.cock = 1; look.smile = Math.min(look.smile, 0.25); look.width = Math.min(look.width, 0.8); }
    if (doubt > 0) { look.happy = 0; toward(look, LOOKS.suspicious, 0.7 + doubt * 0.3); }
    if (s.mood === "suspicious") { b.z += 0.15; b.hx -= 0.04; }
    if (s.mood === "proud" && !wonder) { b.hx -= 0.08; b.pitch -= 0.07; b.y += 0.07; b.z += 0.12; }
    if (s.mood === "puzzled") b.hz += 0.13;
    if (s.mood === "hurt") { gy -= 0.5; b.hx += 0.1; }
    if (s.mood === "delighted") b.y += Math.abs(w(6)) * 0.07;
    const page = s.reading && !ending && !s.closed;
    if (page) { wear(look, LOOKS.reading); gx = still ? 0.1 : Math.sin(t * 2.6) * 0.3 + 0.1; gy = -0.95; b.hx += 0.16; b.hz -= 0.04; b.z += 0.05; }
    if (s.talking) {
      talk = still ? 0.6 : mouth() ?? babble(t, 1);
      const k = 0.6 + w(3.2) * 0.4; for (const n of HANDS) want[n] += (l.chat[n] - l.rest[n]) * k;
      want.ry += w(6.6) * 0.1 * loud; want.ly += w(5.1) * 0.1 * (loud - 1);
      b.hz += w(3.3) * 0.055 * loud; b.hx += w(6.6) * 0.045 * loud; b.yaw += w(1.6) * 0.07 * loud;
    } else if (s.listening && !ending) { b.hz += 0.2; b.hy += 0.12; b.z += 0.25; b.hx += 0.03; look.open += 0.12; look.brow += 0.35; }
    // Now and then they look past you into the house. More often once they've started to wonder.
    if (live && !ending && !s.closed && !s.talking) {
      const g = this.glance; g.next -= dt;
      if (g.next < 0) { g.x = Math.random() > 0.5 ? 1 : -1; g.until = t + 0.9 + doubt * 0.5; g.next = 5.5 - doubt * 3 + Math.random() * 3; }
      if (t < g.until && m.gaze < 0.1) { gx = g.x * 0.95; gy = 0.1; b.hy += g.x * (0.12 + doubt * 0.28); }
    }
    if (page) { want.rx = 0.62; want.ry = 0.98 + w(1.9) * 0.02; want.rz = 1.2; }
    // Relief: shoulders up, a breath out you can see in the cold, and a smile.
    const eased = s.relief;
    if (eased < 1.7 && !ending && !s.closed && !page) {
      const breath = still ? 0 : eased < 0.45 ? Math.sin((eased / 0.45) * Math.PI / 2) : Math.max(-0.35, 1 - (eased - 0.45) * 3.2);
      if (eased < 0.3 && !still) { wear(look, LOOKS.warm); look.open = 1.15; look.brow = 0.6; look.smile = 0.1; look.width = 0.6; } else wear(look, LOOKS.relief);
      gx = gy = 0;
      b.y += breath * 0.09; b.hx -= breath * 0.07; b.z -= 0.1; if (!s.talking) talk = eased > 0.45 && eased < 0.8 ? 0.28 : 0;
    }
    const out = (eased - 0.45) / 1.1;
    this.puff.visible = !still && !ending && out > 0 && out < 1;
    if (this.puff.visible) { this.puff.position.set(0.12 + out * 0.35, -0.45 + out * 0.12, 0.95 + out * 0.5); this.puff.scale.setScalar(0.4 + out * 1.5); (this.puff.material as T.MeshBasicMaterial).opacity = 0.92 * (1 - out); }
    if (s.closed) { wear(look, LOOKS.warm); if (still) place(want, l.rest.lx, l.rest.ly, l.rest.lz, 1.0, 1.5, 0.9); }

    // Whatever they're up to goes on top.
    if (!still && !ending) {
      b.x += m.x; b.y += m.y; b.z += m.z; b.yaw += m.yaw; b.roll += m.roll; b.pitch += m.pitch; b.hx += m.hx; b.hy += m.hy; b.hz += m.hz;
      gx += (m.gx - gx) * m.gaze; gy += (m.gy - gy) * m.gaze; look.open += m.wide; look.brow += m.wide; look.pupil += m.press * 0.35;
      want.lx += (m.lx - want.lx) * m.lk; want.ly += (m.ly - want.ly) * m.lk; want.lz += (m.lz - want.lz) * m.lk;
      want.rx += (m.rx - want.rx) * m.rk; want.ry += (m.ry - want.ry) * m.rk; want.rz += (m.rz - want.rz) * m.rk;
      quick = Math.max(quick, m.rate);
      if (!s.closed) { // it's their head that has to stay in the gap, and tipping over moves that as well
        const tipped = l.headY * Math.sin(b.roll), near = 1 - Math.max(0, b.z) * 0.12; b.x = Math.min(room.right * near, Math.max(-room.left * near, b.x - tipped)) + tipped;
        const most = s.partner >= 1 ? Math.min(0.35, room.lean) : room.lean; // more buttons once your partner's here
        if (b.z > most) { b.y *= most / b.z; b.z = most; } b.y = Math.max(s.partner >= 1 ? -0.05 : -0.14, Math.min(b.y, room.up) - Math.max(0, Math.abs(b.hz) - 0.1) * 0.35);
      }
    }

    if (ending === "right") {
      const jump = still ? 0.25 : Math.abs(Math.sin(since * 5.4)) * Math.max(0.12, Math.exp(-since * 0.45)), hug = still ? 0 : Math.min(1, Math.max(0, since - 1.7) * 1.6);
      wear(look, LOOKS.delighted); quick = 14; talk = still || since > 1.4 ? 0 : 0.6;
      b.y = jump * 0.5; b.z = 0.2 + hug * 0.95; b.pitch = hug * 0.12; b.hz = w(5.4) * 0.08 + hug * 0.1; b.hx = -0.1;
      place(want, -0.98 - hug * 0.44, 3.75 - hug * 1.8 + w(10.8, 1) * 0.07, 0.4 + hug * 0.95, 1.12 + hug * 0.3, 3.6 - hug * 1.65 + w(10.8) * 0.07, 0.4 + hug * 0.95);
    } else if (frozen) {
      // Nothing moves. That's what's horrible about it. One slow blink, once the gunge has landed.
      wear(look, LOOKS.stare); gx = gy = 0; quick = 20; Object.assign(b, STILL_BODY); b.z = 0.1; b.pitch = 0.02; b.hx = 0.03;
      if (!still && since > 4.6 && since < 4.95) look.lid = 1;
    } else if (ending === "caught") {
      // A slow turn of the head till they're looking right at you. Then hurt. Then they want their things back.
      if (!still && since < 1.15) {
        const k = Math.min(1, since / 0.95); wear(look, since < 0.75 ? LOOKS.dawning : LOOKS.stare); quick = 9;
        b.yaw = 0.42 * (1 - k); b.hy = 0.62 * (1 - k * k); gx = 0.75 * (1 - k); gy = 0.15 * (1 - k); b.hx = 0.05; b.z = 0.12 * k;
      } else if (s.gone < 0) {
        const snatch = still || since > 1.5; wear(look, LOOKS.hurt); gx = 0; gy = snatch ? -0.1 : 0; b.hx = 0.12; b.hz = -0.09; quick = 15;
        if (snatch) { b.yaw = 0.42; b.hy = -0.3; b.x = 0.06; b.z = -0.25; Object.assign(want, l.clutch); }
      } else { // off down the path, in a stamping sort of way
        wear(look, LOOKS.hurt); Object.assign(want, l.clutch); quick = 9; b.yaw = Math.PI * 0.94; b.z = -Math.min(34, 0.4 + s.gone * 3 + s.gone ** 2 * 4); b.y = Math.abs(Math.sin(s.gone * 10)) * 0.2; b.roll = Math.sin(s.gone * 10) * 0.12; b.hx = 0.12;
      }
    } else if (ending === "silent") {
      const turn = still ? 2 : since < 1.5 ? 0 : since < 3.1 ? 1 : 2; quick = 7;
      wear(look, turn === 1 ? LOOKS.dawning : LOOKS.awkward);
      if (turn === 0) { b.yaw = 0.5; b.hy = 0.85; gx = 0.9; } else if (turn === 1) { gx = 0; gy = 0; } else { b.hx = 0.24; b.hy = -0.16; gx = -0.35; gy = -0.95; b.hz = -0.06; b.x += w(1.3) * 0.06; }
    }

    const rate = still ? 1e4 : quick, p = this.pose, a = this.body, follow = still ? 1e4 : ending ? quick : Math.max(8, m.rate);
    for (const k of HANDS) p[k] = ease(p[k], want[k], rate, dt);
    for (const k of BODY) a[k] = ease(a[k], b[k], follow, dt);
    if (s.closed && !still) { p.lz = Math.min(p.lz, 0.88 - a.z); p.rz = Math.min(p.rz, 0.92 - a.z); } // the door's in the way
    this.lean.position.set(a.x, a.y, a.z); this.lean.rotation.set(a.pitch, a.yaw, a.roll);
    l.head.rotation.set(a.hx - gy * 0.1, a.hy + gx * 0.22, a.hz); l.head.position.y = l.headY + w(1.9, -0.6) * 0.012;
    // Up against the glass everything goes flat, the nose most of all.
    l.head.scale.set(1 + m.press * 0.1, 1, 1 - m.press * 0.24); l.nose.scale.set(1 + m.press * 0.75, 1 + m.press * 0.35, 1 - m.press * 0.55);
    l.arms[0].reach(p.lx + w(1.9) * 0.01, p.ly + w(1.9, 0.4) * 0.02, p.lz); l.arms[1].reach(p.rx, p.ry + w(1.9, 0.9) * 0.02, p.rz);
    l.extra?.(t, dt, s, m);
    // The paper: out of the pocket and up in front. The mug or the shaker's behind it for now.
    this.lift = still ? (page ? 1 : 0) : ease(this.lift, page ? 1 : 0, 7, dt);
    const up = this.lift, tuck = TUCK[this.id], hand = l.arms[1].hand;
    this.paper.position.fromArray(tuck.at).lerp(this.a.copy(hand.position).add(UP_FRONT), up); this.paper.position.z += Math.sin(up * Math.PI) * 0.35;
    this.paper.quaternion.setFromEuler(this.e.set(tuck.turn[0], tuck.turn[1], tuck.turn[2])).slerp(this.q.setFromEuler(READ), up); this.paper.scale.setScalar(tuck.size + (1 - tuck.size) * up);
    for (let i = 1; i < hand.children.length; i++) hand.children[i]!.visible = up < 0.6 && m.fist < 0.3; // no knocking with a mug
    hand.scale.setScalar(1 + m.fist * 1.05);
    l.face.update(dt, look, talk, gx, gy, still, !frozen && ending !== "caught");
  }
}
