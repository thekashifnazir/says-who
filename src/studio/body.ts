/** What everybody who comes to the door's made of: arms that reach, clothes that lie on a round body, and a way to hold things. */
import * as T from "three";
import type { Ending, Mood } from "../../shared/game";
import type { Face, Surf } from "./face";
import type { Move, Room } from "./moves";
import { ball, flat, frontOf, INK, part, put, squircle, toy, WHITE } from "./toys";

/* ---------------- arms ---------------- */
const KNUCKLE = new T.CapsuleGeometry(0.075, 0.5, 3, 6);
const HAND = ball(1, 20);
export class Limb {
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
export function cloth(front: Surf, color: number | T.Material, x0: number, x1: number, top: Edge, bottom: Edge, { lift = 0.03, order = 1, edge = 0.035 } = {}) {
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
export function trunk(w: number, h: number, d: number, n: number, taper: number) {
  const geo = squircle(w, h, d, n), p = geo.attributes.position!, f = frontOf(w, h, d, n);
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + (taper * p.getY(i)) / h));
  geo.computeVertexNormals();
  const surf: Surf = (x, y) => f(x / (1 + (taper * y) / h), y);
  return { geo, surf };
}
export const printed = (map: T.Texture) => { const m = toy(WHITE); m.map = map; return m; };

export type Pose = { lx: number; ly: number; lz: number; rx: number; ry: number; rz: number };
export type Looks = {
  torso: T.Group; head: T.Group; face: Face; arms: [Limb, Limb]; rest: Pose;
  /** What they do with their hands when they're making a point, and when they've remembered whose parcel it is. */
  chat: Pose; clutch: Pose; headY: number;
  /** Gets flattened on the glass. */ nose: T.Object3D;
  /** The one thing that can be left at home, if they've brought something better. */ spare?: T.Object3D;
  /** Their trousers, and how wide. */ legs?: readonly [color: number, wide: number]; /** The front of their face, for what lands on it. */ surf?: Surf; /** Both arms, and what's in them. */ limbs?: T.Group;
  /** What a guest's like to have round. moves.ts goes by it. */ manner?: Manner;
  extra?: (t: number, dt: number, s: Now, m: Move) => void;
};
/** A fusser, a bouncer or a starer: the three sorts there are. */
export type Manner = { kind: "bustle" | "bounce" | "calm"; /** There's an animal under their right arm. */ busy: boolean; /** They've got a mug in their right hand. */ sips: boolean };
export type Now = { mood: Mood; suspicion: number; talking: boolean; listening: boolean; /** Working out what to say. */ thinking?: boolean; /** Which time this is, so they don't look the same way twice. */ ponder?: number; ending: Ending | null; since: number; closed: boolean; still: boolean; pointer: [number, number]; partner: number; naming?: "" | "ask" | "wait" | "stare";
  reading: boolean; room: Room; /** How many steps of making them have landed. Under 6 and they're not here yet. */ made: number; /** Seconds since they stopped wondering about you. */ relief: number; /** You've been caught: seconds since the door slammed. Less than nothing before it does. */ gone: number };

/** Holding something: it sits in the hand and can be tipped. */
export function hold(limb: Limb, thing: T.Group, x = 0, y = 0, z = 0) { limb.hand.add(put(thing, x, y, z)); return thing; }
