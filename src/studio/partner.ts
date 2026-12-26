/** Your partner, coming up the path. Hat down and scarf up, so you never see who it is, only that they're pleased to be home. Somebody different every game. */
import * as T from "three";
import { DOES, outfit, plans, TWISTS, type Doing, type Outfit, type Plan as Todo } from "../../shared/arrival";
import type { Ending } from "../../shared/game";
import { partnerTalks } from "../mumble";
import { coming } from "./coming";
import { GATE, gnomeAt, littleGnomeAt, partnerZ, pathAt, stepOn, walkedTo, type Plan } from "./layout";
import { sfx } from "./sfx";
import { ball, box, CORAL, ease, flat, frontOf, INK, part, put, SKY, squircle, WHITE, YELLOW } from "./toys";

const DYES: Record<Outfit["coat"], number> = { mustard: 0xf2b035, red: 0xe8513f, sky: 0x6fc0f7, pink: 0xf48bb8, cream: 0xf6e7c8, mint: 0x6fd6a8, orange: 0xf58a3c, lilac: 0xb79bf2 };
const FUR = 0xfff3df, SHADE = 0x414a94, BOOTS = 0x7a4a2c, LEGS = 0x44529c, CARD = 0xdba56a, GREEN = 0x43b566;
const THIN = { line: "thin" } as const, BARE = { line: "none", cast: false } as const;

const { sin, cos, abs, max, min, PI } = Math;
const smooth = (x: number) => { const k = min(1, max(0, x)); return k * k * (3 - 2 * k); };
const during = (u: number, a: number, b: number, i = 0.3, o = 0.3) => smooth((u - a) / i) * (1 - smooth((u - b + o) / o));

/** A coat's shape, spun round and squashed front to back. */
const spun = (points: readonly (readonly [r: number, y: number])[]) => { const g = new T.LatheGeometry(new T.SplineCurve(points.map(([r, y]) => new T.Vector2(r, y))).getPoints(22), 30); g.scale(1, 1, 0.76); g.computeVertexNormals(); return g; };

function coat(o: Outfit) {
  const g = new T.Group(), dye = DYES[o.coat];
  if (o.cut === "puffer") {
    for (const [y, w] of [[1.0, 0.72], [1.36, 0.75], [1.72, 0.73], [2.06, 0.64]] as const) g.add(put(part(squircle(w, 0.25, w * 0.78, 2.6), dye, THIN), 0, y, 0));
    g.add(put(part(box(0.05, 1.35, 0.05, 0.02), WHITE, BARE), 0, 1.52, 0.59));
  } else if (o.cut === "long") {
    g.add(part(spun([[0.0, 0.52], [0.84, 0.52], [0.8, 0.75], [0.66, 1.35], [0.6, 1.85], [0.56, 2.15], [0.36, 2.38], [0, 2.4]]), dye, THIN));
    g.add(put(part(squircle(0.66, 0.09, 0.51, 3), 0x7a4a2c, THIN), 0, 1.42, 0));
    for (const y of [1.98, 1.7, 1.12, 0.84]) g.add(put(part(ball(0.06, 10), INK, BARE), 0.1, y, y > 1.42 ? 0.48 : 0.56));
  } else {
    g.add(part(spun([[0.0, 0.8], [0.7, 0.8], [0.72, 1.0], [0.68, 1.6], [0.62, 2.05], [0.4, 2.36], [0, 2.4]]), dye, THIN));
    for (const y of [1.98, 1.66, 1.34]) { const t = part(new T.CapsuleGeometry(0.045, 0.2, 4, 8), FUR, THIN); t.rotation.z = PI / 2; g.add(put(t, 0, y, 0.55)); }
    for (const s of [-1, 1]) { const q = part(box(0.36, 0.34, 0.1, 0.05), dye, THIN); q.rotation.y = s * 0.45; g.add(put(q, s * 0.36, 1.1, 0.49)); }
  }
  return g;
}

type Eye = { all: T.Group; dot: T.Object3D };
/** All you ever see is a pair of eyes, in the shade of a hat. */
function head(o: Outfit) {
  const g = new T.Group(), hat = DYES[o.hatIn], scarf = DYES[o.scarfIn], front = frontOf(0.66, 0.66, 0.62, 2.4), eyes: Eye[] = [], fog: T.Object3D[] = [];
  g.add(part(squircle(0.66, 0.66, 0.62, 2.4), SHADE, { ...THIN, rim: 0.2 }));
  for (const s of [-1, 1]) {
    if (o.steamed) { // clear one minute, and gone the next
      const ring = part(new T.TorusGeometry(0.205, 0.024, 8, 26), INK, BARE), steam = part(new T.CircleGeometry(0.2, 24), flat(0xf0f5ff), BARE); steam.visible = false; steam.position.z = 0.004;
      const lens = new T.Group(); lens.rotation.y = s * 0.2; lens.add(ring, steam); g.add(put(lens, s * 0.24, 0.02, 0.69)); fog.push(steam);
    }
    const all = new T.Group(), white = new T.Mesh(ball(0.15, 18), flat(WHITE)), rim = new T.Mesh(ball(0.172, 18), flat(INK)), dot = new T.Group();
    white.scale.set(0.95, 1.12, 0.2); rim.scale.set(0.96, 1.1, 0.16);
    const black = new T.Mesh(ball(0.088, 14), flat(INK)), glint = new T.Mesh(ball(0.032, 8), flat(WHITE)); black.scale.z = 0.25; dot.add(black, put(glint, 0.03, 0.04, 0.02)); put(dot, -s * 0.015, 0, 0.03);
    // A bit of eyelid along the bottom: that's a smile, even if you can't see the rest of it.
    const lid = new T.Mesh(new T.TorusGeometry(0.15, 0.026, 6, 16, PI * 0.8), flat(INK)); lid.rotation.z = PI * 1.1; lid.scale.y = 0.75; all.add(put(rim, 0, 0, -0.025), white, dot, put(lid, 0, -0.035, 0.03));
    all.rotation.y = s * 0.28; g.add(put(all, s * 0.23, 0.03, front(0.23, 0.03) + 0.03)); eyes.push({ all, dot });
    const cheek = new T.Mesh(ball(0.1, 12), flat(0xf48bb8)); cheek.scale.set(1, 0.6, 0.2); cheek.rotation.y = s * 0.6; g.add(put(cheek, s * 0.45, -0.1, front(0.45, -0.1) + 0.015));
  }
  if (o.hat === "bobble") {
    g.add(put(part(squircle(0.73, 0.5, 0.69, 2.4), hat, THIN), 0, 0.5, -0.01), put(part(squircle(0.77, 0.16, 0.73, 3), FUR, THIN), 0, 0.33, 0), put(part(ball(0.25, 18), FUR, THIN), 0, 1.12, 0));
  } else if (o.hat === "flaps") {
    g.add(put(part(squircle(0.74, 0.5, 0.7, 3), hat, THIN), 0, 0.64, -0.02)); const brim = part(squircle(0.5, 0.2, 0.14, 3.2), FUR, THIN); brim.rotation.x = -0.15; g.add(put(brim, 0, 0.42, 0.62));
    for (const s of [-1, 1]) { const f = part(squircle(0.15, 0.46, 0.3, 2.8), FUR, THIN); f.rotation.z = s * 0.13; g.add(put(f, s * 0.74, 0.02, 0.02)); }
  } else if (o.hat === "hood") {
    g.add(put(part(squircle(0.86, 0.9, 0.72, 2.4), DYES[o.coat], THIN), 0, 0.14, -0.27)); const fur = part(new T.TorusGeometry(0.7, 0.15, 12, 32), FUR, THIN); fur.scale.y = 1.08; g.add(put(fur, 0, 0.12, 0.24));
    const fringe = part(squircle(0.5, 0.18, 0.3, 2.6), hat, THIN); g.add(put(fringe, 0, 0.4, 0.38)); // a woolly hat under it
  } else {
    const beret = part(squircle(0.92, 0.3, 0.84, 2.2), hat, THIN); beret.rotation.set(-0.1, 0, 0.2); g.add(put(beret, -0.1, 0.55, 0.02)); const stalk = part(new T.CapsuleGeometry(0.045, 0.12, 4, 8), hat, THIN); stalk.rotation.z = 0.2; g.add(put(stalk, -0.16, 0.92, 0));
    const band = part(new T.TorusGeometry(0.7, 0.05, 8, 24, PI), INK, BARE); g.add(put(band, 0, 0.05, -0.05)); for (const s of [-1, 1]) g.add(put(part(squircle(0.15, 0.24, 0.24, 2.3), scarf, THIN), s * 0.7, 0, -0.02));
  }
  // Up to the nose.
  const wrap = o.scarf === "snood" ? part(squircle(0.8, 0.38, 0.74, 2.5), scarf, THIN) : part(squircle(0.75, 0.24, 0.7, 2.6), scarf, THIN); g.add(put(wrap, 0, o.scarf === "snood" ? -0.5 : -0.35, 0.02));
  if (o.scarf !== "snood") { const low = part(squircle(0.68, 0.2, 0.62, 2.6), scarf, THIN); low.rotation.z = 0.1; g.add(put(low, 0.02, -0.66, 0.04)); }
  return { g, eyes, fog };
}

/** What they've got with them. It hangs from where it's held, so it can swing, be dropped, and be picked up again. */
function load(o: Outfit): { g: T.Group; at: [number, number, number]; /** The arm that's holding it: forward, and out. */ arm: [number, number]; both: boolean } {
  const g = new T.Group(), add = (...x: T.Object3D[]) => g.add(...x);
  if (o.carrying === "bags") {
    for (const [x, c, s] of [[-0.12, 0xb9d4ff, 1], [0.3, FUR, 0.8]] as const) {
      const b = new T.Group(); for (const z of [-0.14, 0.14]) b.add(put(part(new T.TorusGeometry(0.17, 0.028, 6, 16, PI), INK, BARE), 0, -0.08, z));
      b.add(put(part(box(0.74, 0.8, 0.44, 0.08), c, THIN), 0, -0.48, 0), put(part(box(0.76, 0.18, 0.46, 0.04), x < 0 ? CORAL : GREEN, BARE), 0, -0.52, 0));
      b.scale.setScalar(s); b.add(); add(put(b, x, 0, x < 0 ? 0.06 : -0.2));
    }
    const loaf = part(new T.CapsuleGeometry(0.1, 0.75, 6, 12), 0xe9ab5c, THIN); loaf.rotation.z = 0.3; add(put(loaf, -0.34, 0.12, 0.04));
    for (const [x, r] of [[-0.02, -0.1], [0.1, -0.4]] as const) { const l = part(squircle(0.08, 0.36, 0.06, 2), GREEN, THIN); l.rotation.z = r; add(put(l, x, 0.08, 0.06)); }
    return { g, at: [-0.98, 1.16, 0.2], arm: [0.12, 0.24], both: false };
  }
  if (o.carrying === "tree") {
    const t = new T.Group();
    for (const [r, y, h] of [[0.62, 0, 0.95], [0.5, 0.52, 0.85], [0.35, 1.0, 0.75]] as const) t.add(put(part(new T.ConeGeometry(r, h, 18), GREEN, THIN), 0, y, 0));
    t.add(put(part(new T.CylinderGeometry(0.1, 0.12, 0.6, 10), BOOTS, THIN), 0, -0.7, 0)); const string = part(new T.TorusGeometry(0.36, 0.035, 6, 22), CORAL, BARE); string.rotation.x = PI / 2; t.add(put(string, 0, 0.3, 0));
    t.rotation.set(-0.35, 0, 0.62); add(put(t, 0.1, 0.1, -0.05));
    return { g, at: [-0.86, 1.72, 0.1], arm: [0.5, 0.2], both: false };
  }
  if (o.carrying === "takeaway") {
    for (const [y, r] of [[-0.02, 0.05], [0.19, -0.08]] as const) { const b = part(box(1.12, 0.19, 1.0, 0.04), FUR, THIN); b.rotation.y = r; add(put(b, 0, y, 0), put(part(box(0.5, 0.1, 0.02, 0.01), CORAL, BARE), 0, y, 0.52)); }
    add(put(part(box(0.56, 0.58, 0.42, 0.05), CARD, THIN), 0.05, 0.58, 0), put(part(ball(0.15, 14), CORAL, BARE), 0.05, 0.56, 0.12));
    return { g, at: [-0.3, 1.42, 0.88], arm: [1.15, -0.08], both: false };
  }
  if (o.carrying === "present") {
    const paper = o.coat === "red" || o.coat === "orange" ? SKY : CORAL; add(part(box(1.22, 1.1, 1.0, 0.07), paper, THIN), part(box(0.24, 1.12, 1.02, 0.03), YELLOW, BARE), part(box(1.24, 0.24, 1.02, 0.03), YELLOW, BARE));
    for (const s of [-1, 1]) { const b = part(squircle(0.3, 0.17, 0.13, 2.2), YELLOW, THIN); b.rotation.z = s * 0.45; add(put(b, s * 0.25, 0.68, 0.1)); } add(put(part(ball(0.11, 12), YELLOW, THIN), 0, 0.62, 0.14));
    return { g, at: [0, 1.32, 0.98], arm: [1.0, 0.12], both: true };
  }
  for (const [x, y, z, c] of [[-0.42, 1.95, 0, CORAL], [0.2, 2.2, -0.15, YELLOW], [-0.12, 2.75, -0.1, SKY], [-0.75, 2.6, -0.2, 0xf48bb8], [0.42, 2.85, -0.3, GREEN]] as const) {
    add(put(part(squircle(0.36, 0.43, 0.36, 2.05), c, THIN), x, y, z), put(part(new T.ConeGeometry(0.07, 0.1, 8), c, BARE), x, y - 0.46, z));
    const from = new T.Vector3(0, 0, 0), to = new T.Vector3(x, y - 0.5, z), s = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, from.distanceTo(to), 5), flat(WHITE)); s.position.lerpVectors(from, to, 0.5); s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().normalize()); add(s);
  }
  return { g, at: [-0.92, 1.62, 0.5], arm: [0.85, 0.3], both: false };
}

export class Partner {
  group = new T.Group();
  private body = new T.Group(); private made = new T.Group(); private code = ""; private o!: Outfit; private todo: Todo[] = [];
  private head!: T.Group; private eyes: Eye[] = []; private fog: T.Object3D[] = []; private legs: T.Group[] = []; private arms: T.Group[] = []; private tails: T.Group[] = []; private phones!: T.Group; private load!: ReturnType<typeof load>;
  /** How far through the wait it is, and how far up the path they are. They needn't agree till the end. */
  private at = -1; private walk = 0;
  private beat = 0; private side = 0; private peek = 0; private up = 0; private blink = 2; private late = false;
  private act: Doing | "" = ""; private u = 0; private next = 0; private twisted = false; private from = 0; private shut = 0;
  /** The clock's stopped, so they stop as well: how settled they are, how long for, and which of their ways of waiting it is. */
  private said = 0; private rest = 0; private idle = 0; private way = 0; private phone!: T.Group;
  constructor() {
    const shade = new T.Mesh(new T.CircleGeometry(1.0, 28), Object.assign(flat(0x3a4fae), { transparent: true, opacity: 0.55, depthWrite: false })); shade.rotation.x = -PI / 2; shade.scale.y = 0.55; this.group.add(put(shade, 0, 0.05, 0), this.made);
    this.dress(coming.code || String(Math.random()));
  }
  get z() { return this.group.position.z; }
  /** Where the gate thinks they are: it swings open as they come through, and stays shut if they've been back to shut it. */
  get gate() { return this.z + (-34 - this.z) * this.shut; }
  /** Back to the far end, without walking there. */
  reset() { this.at = -1; }

  private dress(code: string) {
    this.code = code; this.o = outfit(code); this.todo = plans(code); this.at = -1; const { o } = this, dye = DYES[o.coat], hat = DYES[o.hatIn], scarf = DYES[o.scarfIn];
    this.made.traverse((x) => { if (x instanceof T.Mesh) { x.geometry.dispose(); if (!(x.material instanceof T.ShaderMaterial)) (x.material as T.Material).dispose(); } });
    this.made.clear(); this.body = new T.Group(); this.legs = []; this.arms = []; this.tails = [];
    for (const s of [-1, 1]) {
      const leg = new T.Group(), shin = new T.CapsuleGeometry(0.17, 0.62, 4, 12); shin.translate(0, -0.4, 0);
      leg.add(part(shin, LEGS, THIN), put(part(squircle(0.22, 0.2, 0.36, 2.6), BOOTS, THIN), 0, -0.85, 0.12), put(part(squircle(0.22, 0.08, 0.22, 2.6), FUR, THIN), 0, -0.64, 0)); this.made.add(put(leg, s * 0.27, 1.05, 0)); this.legs.push(leg);
      const arm = new T.Group(), sleeve = new T.CapsuleGeometry(0.19, 0.7, 5, 12); sleeve.translate(0, -0.4, 0);
      arm.add(part(sleeve, dye, THIN), put(part(squircle(0.22, 0.07, 0.22, 2.6), FUR, THIN), 0, -0.82, 0), put(part(squircle(0.2, 0.24, 0.18, 2.3), hat, THIN), 0, -1.02, 0), put(part(ball(0.085, 10), hat, THIN), s * -0.19, -0.94, 0.05)); this.body.add(put(arm, s * 0.62, 2.12, 0.02)); this.arms.push(arm);
    }
    this.phone = new T.Group(); this.phone.add(part(box(0.26, 0.46, 0.06, 0.03), INK, BARE), put(new T.Mesh(new T.PlaneGeometry(0.2, 0.38), flat(SKY)), 0, 0, -0.035)); this.phone.children[1]!.rotation.y = PI; this.phone.rotation.x = 1.75; this.phone.visible = false; this.arms[1]!.add(put(this.phone, -0.02, -1.2, 0.1));
    this.body.add(coat(o)); const { g, eyes, fog } = head(o); this.head = g; this.eyes = eyes; this.fog = fog; this.body.add(put(g, 0, 2.98, 0.02));
    if (o.scarf !== "snood") for (const [x, l, z] of o.scarf === "long" ? [[0.3, 1.25, 0.52], [-0.32, 0.8, 0.5]] as const : [[0.28, 0.95, 0.54]] as const) {
      const tail = new T.Group(); tail.add(put(part(box(0.3, l, 0.1, 0.04), scarf, THIN), 0, -l / 2, 0));
      if (o.scarf === "striped") for (const y of [0.3, 0.55, 0.8]) tail.add(put(part(box(0.31, 0.11, 0.11, 0.02), FUR, BARE), 0, -y, 0)); else tail.add(put(part(box(0.31, 0.14, 0.11, 0.02), FUR, BARE), 0, -l + 0.12, 0));
      this.body.add(put(tail, x, 2.32, z)); this.tails.push(tail);
    }
    this.phones = new T.Group(); this.phones.add(put(part(new T.TorusGeometry(0.86, 0.06, 8, 26, PI), INK, BARE), 0, 0.12, 0.05)); for (const s of [-1, 1]) this.phones.add(put(part(squircle(0.15, 0.27, 0.25, 2.4), CORAL, THIN), s * 0.86, 0.06, 0.05)); g.add(this.phones);
    this.load = load(o); this.made.add(this.body, this.load.g);
  }
  private begin(does: Doing) { this.act = does; this.u = 0; this.from = this.walk; }

  update(t: number, dt: number, p: Plan, s: { /** They've heard shouting: hurry. */ rush?: boolean; partner: number; ending: Ending | null; since: number; open: boolean; still: boolean }) {
    if (coming.code && coming.code !== this.code) this.dress(coming.code);
    const jump = s.still || this.at < 0; // starts where they should be, then walks
    if (jump) { this.act = ""; this.late = false; this.twisted = Boolean(coming.twist); this.next = this.todo.findIndex((d) => d.at > s.partner); if (this.next < 0) this.next = 9; this.shut = 0; this.rest = this.idle = 0; this.way = this.code.charCodeAt(1) % WAITS.length; }
    const was = this.at; this.at = jump ? s.partner : ease(this.at, s.partner, s.rush ? 4.5 : 1.6, dt); if (jump) this.walk = this.at;
    if (s.rush || s.partner - this.at > 0.06) { this.late = true; this.act = ""; } // called early: no stopping for gnomes
    const talks = partnerTalks() && !s.still, frozen = s.ending === "wrong" && !talks, here = this.at > 0.985, going = s.open && !here && !s.ending && !s.still;

    this.said = talks ? this.said + dt : 0; // no mouth to move, so the whole of them does the talking
    // What they're up to. News from the server comes before anything they'd planned.
    if (!going) this.act = "";
    else if (!this.late) {
      const todo = this.todo[this.next];
      if (coming.twist && !this.twisted) { this.twisted = true; if (coming.fresh) this.begin(TWISTS[coming.twist.kind].does); }
      else if (todo && this.at >= todo.at) { this.next++; if (!this.act && this.at < 0.93) this.begin(todo.does); }
    }
    // While the person at the door's talking, there's no hurry. Whatever they were halfway through, they finish.
    const waits = going && !this.late && coming.stopped;
    if (waits && (this.act === "hurry" || this.act === "stroll" || this.act === "slide")) this.act = "";
    if (waits && !this.act) { if (!this.idle) this.way = (this.way + 1) % WAITS.length; this.idle += dt; } else if (!waits) this.idle = 0;
    this.rest = s.still ? 0 : ease(this.rest, waits && !this.act ? 1 : 0, 6, dt);
    const { rest } = this, wait = rest > 0.02 ? WAITS[this.way]! : "", some = (w: string) => (wait === w ? rest : 0), phone = some("phone"), rummage = some("load"), chat = some("gnome"), snow = some("snow");
    this.u += dt; if (this.act && this.u > DOES[this.act]) { if (this.act === "gate") this.shut = 1; this.act = ""; }
    const { act, u } = this, on = (a: Doing, x = 0.3, y = 0.4) => (act === a ? during(u, 0, DOES[a], x, y) : 0);
    const slide = on("slide", 0.2, 0.4), slip = max(on("skid", 0.2, 0.6), slide), run = max(on("hurry"), going && this.at > 0.9 && this.code.charCodeAt(0) % 2 ? 1 : 0), stroll = on("stroll", 0.6, 0.6), wave = on("wave"), drop = act === "drop" ? u : -1, dance = on("dance"), gate = act === "gate" ? during(u, 0, 7, 2.6, 2.6) : 0, pat = act === "gnome" ? during(u, 0.1, 6, 1.6, 1.3) : 0;
    const stopped = wave > 0.1 || drop >= 0 || dance > 0.1 || gate > 0 || act === "gnome";
    if (!jump) this.walk = stepOn(this.walk, was, this.at, stopped ? 0 : stroll ? 1 - stroll * 0.65 : 1 + max(on("hurry") * 1.6, slide * 3));
    // The nearest gnome that isn't miles off. If it's further on, they get there quicker than they would have.
    const big = gnomeAt(p), little = littleGnomeAt(p), gnome = abs(walkedTo(big[1]) - this.from) < abs(walkedTo(little[1]) - this.from) ? big : little;
    if (act === "gnome") this.walk = max(this.walk, this.from + (walkedTo(gnome[1]) - this.from) * smooth(u / 1.8));

    const zPath = partnerZ(this.walk), z = zPath + (min(zPath, GATE + 0.9) - zPath) * gate, path = pathAt(p, z) - (p.tall ? 0.28 : 0) * max(0, this.at - 0.8) * 5, beside = gnome[0] + (gnome[0] < path ? 1.4 : -1.15); // on a phone they squeeze in to be seen
    this.group.position.set(path + (beside - path) * pat, 0, z + (gnome[1] - 0.45 - z) * pat);
    // Which way they're facing: at the door, unless there's something better to look at.
    const door = Math.atan2(-this.group.position.x * 0.6, 8 - z), patting = pat > 0.97, over = act === "gnome" && pat > 0.02 && !patting ? (u < 3 ? 1 : -0.5) : 0, toGnome = gnome[0] < path ? -1.05 : 1.05;
    const facing = act === "gate" ? (u < 3.7 ? PI * 0.95 : door) : patting ? toGnome : over ? toGnome * over * 1.1 : wave ? 0.42 : dance ? door + sin(u * 2.3) * 0.7 + smooth((u - 3) / 0.9) * PI * 2 : stroll ? door + sin(u * 1.7) * 0.6 * stroll : chat ? max(-1.05, min(1.05, Math.atan2(gnome[0] - this.group.position.x, gnome[1] - z))) * chat + door * (1 - chat) : door + 0.35 * snow;
    const turn = this.group.rotation; if (!dance && turn.y > PI * 1.5) turn.y -= PI * 2;
    turn.y = s.still || !going ? facing : ease(turn.y, facing, dance ? 14 : 7, dt);

    // Legs.
    const near = max(0, 1 - (-2.5 - z) / 26), moving = going && !(waits && !act) && (!stopped || over !== 0 || (gate > 0 && (u < 2.7 || u > 4.3))), brisk = act === "gate" || over !== 0;
    if (moving) this.beat += dt * (3.6 + near * 1.5 + run * 6 + (brisk ? 5 : 0) + slip * 9 - stroll * 1.3);
    if (dance) this.beat += dt * 7;
    const swing = sin(this.beat), step = moving ? 1 + run * 0.45 + (brisk ? 0.3 : 0) : dance * 0.45, side = Math.sign(swing);
    if (moving && side !== this.side) { this.side = side; sfx.step(near); }
    const floats = this.o.carrying === "balloons", bend = max(drop > 0 && !floats ? during(drop, 1.1, 3.7, 0.5, 0.5) : 0, patting ? 0.35 : 0), idle = s.still || frozen ? 0 : 1;
    this.legs.forEach((leg, i) => { const k = i ? -1 : 1; leg.rotation.x = -cos(this.beat) * k * 0.46 * step - slip * (i ? 0.75 : 0.35) + sin(u * 15) * k * 0.25 * slip; leg.position.y = 1.05 + max(0, swing * k) * 0.17 * step - bend * 0.12; leg.rotation.z = slip * (i ? 0.25 : -0.2); });

    // The rest of them.
    const glad = s.ending === "right", hello = glad || (here && !s.ending) || wave > 0.1 || (moving && !stopped && !run && !slip && rest < 0.1 && sin(t * 0.75) > 0.6) || (s.still && s.partner > 0.4 && !s.ending);
    this.up = frozen ? this.up : ease(this.up, hello ? 1 : 0, s.still ? 1e4 : 7, dt);
    // Once they're here they go up on tiptoe and lean out to see who you're talking to.
    this.peek = ease(this.peek, here && !frozen ? 1 : 0, s.still ? 1e4 : 3, dt);
    const flail = sin(u * 15) * slip, oops = drop >= 0 ? during(drop, 0.1, 1.2, 0.12, 0.4) : 0, b = this.body, calm = s.still || frozen;
    b.position.y = abs(cos(this.beat)) * 0.09 * step + this.peek * (0.08 + max(0, sin(t * 2.2)) * 0.12 * idle) + (glad && idle ? abs(sin(t * 6)) * 0.25 : 0) - slip * 0.2 - bend * 0.3 + (wave ? abs(sin(u * 7)) * 0.12 * wave : 0) + dance * abs(sin(u * 7)) * 0.12 + phone * (this.idle % 3 > 2.2 ? abs(sin(this.idle * 14)) * 0.05 : 0) + chat * abs(sin(this.idle * 3.4)) * 0.05 + (talks ? abs(sin(this.said * 9)) * 0.09 : 0);
    b.position.z = bend * -0.25; b.rotation.z = swing * 0.06 * step + flail * 0.28 - this.peek * (0.08 + sin(t * 1.1) * 0.05 * idle) + dance * sin(u * 7) * 0.13 + rest * sin(this.idle * 1.4) * 0.035 + (talks ? sin(this.said * 7) * 0.035 : 0);
    if (!calm) b.rotation.x = ease(b.rotation.x, bend * 0.85 + (talks ? 0.16 : 0) + run * 0.2 - slip * 0.4, 10, dt); else if (s.still) b.rotation.x = 0;
    // Caught: they look at one of you, then the other, then the first one again.
    const caught = s.ending === "caught", h = this.head.rotation; h.y = ease(h.y, caught ? (s.still ? -0.5 : GLANCES[min(3, Math.floor(max(0, s.since - 0.7) / 0.45))]!) : stroll ? sin(u * 2) * 0.5 * stroll : here && coming.naming === "wait" && !s.still && !s.ending ? (t % 4.4 < 2.6 ? -0.8 : 0.1) : here && talks && !caught ? sin(this.said * 3.6 - 1.1) * 0.5 - 0.3 : -0.55 * rummage, s.still ? 1e4 : 14, dt);
    h.z = -swing * 0.05 * step - flail * 0.25 + this.peek * 0.14 + (talks ? sin(this.said * 11) * 0.06 : 0) - dance * sin(u * 7) * 0.2; h.x = ease(h.x, oops * 0.45 - (stroll ? 0.12 : 0) + phone * 0.34 + rummage * 0.42 + chat * (0.2 + sin(this.idle * 4) * 0.12) - snow * 0.34, s.still ? 1e4 : 12, dt);
    if (!calm) { this.blink -= dt; if (this.blink < -0.13) this.blink = 1.6 + Math.random() * 3; }
    for (const e of this.eyes) { e.all.scale.y = this.blink < 0 && !calm ? 0.12 : 1 + (oops + slip) * 0.25; e.dot.position.y = -oops * 0.05; }
    for (const f of this.fog) f.visible = !s.still && sin(t * 0.8) > 0.72;
    this.phones.visible = dance > 0 || this.todo.some((d) => d.does === "dance") || coming.twist?.kind === "dancing";
    this.tails.forEach((x, i) => { x.rotation.x = -0.1 - abs(swing) * 0.12 * step - run * 0.7 + (calm ? 0 : sin(t * 2.4 + i) * 0.05) - max(0, b.rotation.x) * 0.9; x.rotation.z = (i ? -0.1 : 0.08) + (calm ? 0 : sin(t * 1.9 + i * 2) * 0.06) + flail * 0.5; });

    // What they've got with them. Down it goes, hands to their hat, and up it comes. Balloons go the other way.
    const { g, at, arm, both } = this.load, away = drop < 0 ? 0 : floats ? during(drop, 0.05, 4.1, 1.3, 0.5) : during(drop, 0.05, 3.9, 0.32, 0.6), sway = calm ? 0 : sin(t * 2.1) * 0.05;
    const ground = this.o.carrying === "bags" ? 0.9 : this.o.carrying === "present" ? 0.58 : this.o.carrying === "tree" ? 0.55 : 0.14;
    g.position.set(at[0] - (both ? 0 : away * 0.25), floats ? at[1] + b.position.y + away * 1.3 : at[1] + b.position.y * (1 - away) + (ground - at[1]) * away, at[2] + (floats ? 0 : away * 0.35));
    g.rotation.z = (floats ? sway * 1.6 + swing * 0.07 * step : this.o.carrying === "bags" && moving ? sin(this.beat - 0.8) * (0.15 + run * 0.2) : swing * 0.05 * step) + flail * (floats ? 0.35 : 0.5) + away * (floats ? 0.2 : 0.18); g.rotation.x = floats ? -run * 0.35 : 0;
    // Left arm holds, right arm says hello.
    const [l, r] = this.arms as [T.Group, T.Group], reach = floats && drop >= 0 ? during(drop, 0.5, 4.2, 0.3, 0.4) : 0, hop = reach * abs(sin(u * 6)) * 0.45, quick = calm ? 1e4 : 16; if (hop) { b.position.y += hop; for (const leg of this.legs) leg.position.y += hop; }
    const held = 1 - (floats ? away : smooth(away * 3)), low = bend && !patting ? 1 : 0;
    const lx = held * -arm[0] + (1 - held) * (reach ? -2.7 : -0.5 - low * 0.9), lz = held * -arm[1] - oops * (floats ? 0 : 2.3);
    const holding = both && (rest < 0.1 || rummage > 0) && this.up < 0.3 && held > 0.5 && !slip, swingArm = holding ? -arm[0] : cos(this.beat) * 0.45 * step * (1 + run) - (reach ? 2.7 : 0) - low * 1.4;
    this.phone.visible = phone > 0.4;
    const idling = -phone * 1.5 - snow * 1.25 - rummage - chat * (0.9 + sin(this.idle * 5) * 0.35);
    const rx = rest > 0.02 && !(both && rummage) ? idling : patting && gnome[0] < path ? -1.1 + max(0, sin(t * 7)) * 0.3 : swingArm, rz = holding ? arm[1] : 0.16 - phone * 0.42 - rummage * 0.75 + this.up * (2.45 + sin(t * 11) * 0.3 * idle) + slip * (1.7 + sin(u * 21) * 0.8) + oops * 2.2 + dance * (1.3 + sin(u * 7) * 0.7);
    if (!frozen) {
      const petting = patting && gnome[0] > path; // whichever hand's nearer
      l.rotation.x = ease(l.rotation.x, petting && !both ? -1.1 + max(0, sin(t * 7)) * 0.3 : lx, quick, dt); l.rotation.z = ease(l.rotation.z, lz - slip * (both ? 0.6 : 0.2), quick, dt); r.rotation.x = ease(r.rotation.x, rx, quick, dt); r.rotation.z = ease(r.rotation.z, rz, quick, dt);
    }
    // The gate swings to behind them while they've a hand on it.
    this.shut = act === "gate" ? smooth((u - 2.9) / 0.9) : this.shut;
  }
}
/** Checking their phone, having a look at what they've bought, a word with the gnome, or catching snowflakes. */
const WAITS = ["phone", "load", "gnome", "snow"] as const;
const GLANCES = [0.35, -0.85, 0.35, -0.85];
