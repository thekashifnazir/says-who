/** Your partner, coming up the path with the shopping. Hat down, scarf up, glasses steamed over: you never quite see who it is. */
import * as T from "three";
import type { Ending } from "../../shared/game";
import { partnerZ, pathAt, type Plan } from "./layout";
import { sfx } from "./sfx";
import { ball, box, ease, flat, INK, part, put, squircle } from "./toys";

// Everything's a shade darker than it would be up close, so they stay a figure in the dusk.
const COAT = 0x26357f, DARK = 0x1a2560, HAT = 0xb9476a, SCARF = 0xc79a45, PALE = 0xa9b6ee;
export class Partner {
  group = new T.Group();
  private body = new T.Group(); private head = new T.Group(); private feet: T.Mesh[] = []; private wave = new T.Group(); private bag = new T.Group();
  private at = -1; private beat = 0; private side = 0; private peek = 0; private up = 0;
  constructor() {
    const coat = part(squircle(0.86, 1.15, 0.62, 2.7), COAT, { line: "thin", rim: 0.9 }); this.body.add(put(coat, 0, 1.55, 0));
    this.body.add(put(part(squircle(0.98, 0.5, 0.72, 3), COAT, { line: "thin", rim: 0.9 }), 0, 0.85, 0));
    for (const s of [-1, 1]) { const f = part(squircle(0.25, 0.2, 0.4, 2.6), DARK, { line: "thin" }); this.group.add(put(f, s * 0.34, 0.2, 0.08)); this.feet.push(f); }
    // Head: all hat and scarf.
    this.head.add(part(squircle(0.66, 0.66, 0.62, 2.6), 0x35448f, { line: "thin", rim: 0.7 }));
    this.head.add(put(part(squircle(0.76, 0.48, 0.72, 2.6), HAT, { line: "thin" }), 0, 0.48, 0), put(part(squircle(0.8, 0.16, 0.77, 3), PALE, { line: "thin" }), 0, 0.2, 0), put(part(ball(0.25, 18), PALE, { line: "thin" }), 0, 1.05, 0));
    this.head.add(put(part(squircle(0.8, 0.3, 0.76, 2.8), SCARF, { line: "thin" }), 0, -0.45, 0.02));
    for (const s of [-1, 1]) {
      const lens = part(new T.CylinderGeometry(0.21, 0.21, 0.06, 26), new T.MeshBasicMaterial({ color: 0xe8f0ff }), { line: "thin", cast: false }); lens.rotation.x = Math.PI / 2; this.head.add(put(lens, s * 0.25, -0.04, 0.63));
      const shine = part(box(0.05, 0.2, 0.02, 0.01), new T.MeshBasicMaterial({ color: 0xb4c6f5 }), { line: "none", cast: false }); shine.rotation.z = -0.6; this.head.add(put(shine, s * 0.25 + 0.03, -0.02, 0.67));
    }
    this.body.add(put(this.head, 0, 3.05, 0));
    const tail = part(box(0.28, 0.85, 0.14, 0.06), SCARF, { line: "thin" }); tail.rotation.z = -0.08; this.body.add(put(tail, 0.28, 2.1, 0.62));
    // The arm with the shopping, and the arm that waves.
    const arm = new T.CapsuleGeometry(0.2, 0.85, 6, 14); arm.translate(0, -0.45, 0);
    const low = part(arm, COAT, { line: "thin", rim: 0.9 }); low.rotation.z = -0.28; this.body.add(put(low, -0.72, 2.2, 0.1));
    put(this.bag, -1.05, 1.2, 0.25);
    for (const s of [-1, 1]) { const h = part(new T.TorusGeometry(0.18, 0.03, 8, 20, Math.PI), INK, { line: "none", cast: false }); this.bag.add(put(h, 0, -0.1, s * 0.16)); }
    this.bag.add(put(part(box(0.86, 0.9, 0.5, 0.1), PALE, { line: "thin" }), 0, -0.55, 0), put(part(box(0.88, 0.2, 0.52, 0.05), 0x7ed321, { line: "none" }), 0, -0.6, 0));
    const loaf = part(new T.CapsuleGeometry(0.11, 0.8, 6, 14), 0xe0a052, { line: "thin" }); loaf.rotation.z = 0.32; this.bag.add(put(loaf, -0.22, 0.12, 0));
    for (const [x, r] of [[0.1, -0.1], [0.24, -0.45]] as const) { const l = part(squircle(0.09, 0.4, 0.06, 2), 0x3fae5a, { line: "thin" }); l.rotation.z = r; this.bag.add(put(l, x, 0.06, 0.02)); }
    this.body.add(this.bag);
    this.wave.add(part(arm, COAT, { line: "thin", rim: 0.9 }), put(part(ball(0.23, 16), HAT, { line: "thin" }), 0, -1.05, 0));
    this.body.add(put(this.wave, 0.72, 2.25, 0.05));
    const shade = new T.Mesh(new T.CircleGeometry(1.1, 28), Object.assign(flat(0x3a4fae), { transparent: true, opacity: 0.55, depthWrite: false })); shade.rotation.x = -Math.PI / 2; shade.scale.y = 0.55; this.group.add(put(shade, 0, 0.05, 0));
    this.group.add(this.body);
  }
  get z() { return this.group.position.z; }
  /** Back to the far end, without walking there. */
  reset() { this.at = -1; }
  update(t: number, dt: number, p: Plan, s: { /** They've heard shouting: hurry. */ rush?: boolean; partner: number; ending: Ending | null; since: number; open: boolean; still: boolean }) {
    const jump = s.still || this.at < 0; // starts where they should be, then walks
    this.at = jump ? s.partner : ease(this.at, s.partner, s.rush ? 4.5 : 1.6, dt);
    const z = partnerZ(this.at), here = this.at > 0.985, x = pathAt(p, z) - (p.tall ? 0.28 : 0) * Math.max(0, this.at - 0.8) * 5; // on a phone they squeeze in to be seen
    this.group.position.set(x, 0, z);
    this.group.rotation.y = Math.atan2(-x * 0.6, 8 - z);
    const frozen = s.ending === "wrong", going = s.open && !here && !s.ending && !s.still, near = Math.max(0, 1 - (-2.5 - z) / 26);
    // Little trudging steps: they'd look like they were floating if each one went the full distance.
    if (going) this.beat += dt * (3.3 + near * 1.4);
    const swing = Math.sin(this.beat), lift = (k: number) => (going ? Math.max(0, k) * 0.26 : 0), side = Math.sign(swing);
    if (going && side !== this.side) { this.side = side; sfx.step(near); }
    this.feet[0]!.position.y = 0.2 + lift(swing); this.feet[1]!.position.y = 0.2 + lift(-swing);
    this.feet[0]!.position.z = 0.08 + (going ? -Math.cos(this.beat) * 0.22 : 0); this.feet[1]!.position.z = 0.08 + (going ? Math.cos(this.beat) * 0.22 : 0);
    const glad = s.ending === "right", hello = glad || (here && !s.ending) || (going && Math.sin(t * 0.55) > 0.72) || (s.still && s.partner > 0.4 && !s.ending);
    this.up = frozen ? this.up : ease(this.up, hello ? 1 : 0, s.still ? 1e4 : 7, dt);
    // Once they're here they go up on tiptoe and lean out to see who you're talking to.
    this.peek = ease(this.peek, here && !frozen ? 1 : 0, s.still ? 1e4 : 3, dt);
    const idle = s.still || frozen ? 0 : 1;
    this.body.position.y = (going ? Math.abs(Math.cos(this.beat)) * 0.1 : 0) + this.peek * (0.1 + Math.max(0, Math.sin(t * 2.2)) * 0.12 * idle) + (glad && idle ? Math.abs(Math.sin(t * 6)) * 0.25 : 0);
    this.body.rotation.z = (going ? swing * 0.075 : 0) - this.peek * (0.1 + Math.sin(t * 1.1) * 0.05 * idle);
    // Caught: they look at one of you, then the other, then the first one again.
    const caught = s.ending === "caught"; this.head.rotation.y = ease(this.head.rotation.y, caught ? (s.still ? -0.5 : [0.35, -0.85, 0.35, -0.85][Math.min(3, Math.floor(Math.max(0, s.since - 0.7) / 0.45))]!) : 0, s.still ? 1e4 : 14, dt);
    this.head.rotation.z = (going ? -swing * 0.05 : 0) + this.peek * 0.16;
    this.wave.rotation.z = 0.24 + this.up * (2.35 + Math.sin(t * 11) * 0.28 * idle);
    this.bag.rotation.z = going ? Math.sin(this.beat - 0.8) * 0.16 : 0;
  }
}
