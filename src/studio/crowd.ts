/** The audience: everybody holds a paddle that's coral on one side and sky on the other. */
import * as T from "three";
import type { Plan, Side, V3 } from "./layout";
import { ball, box, CORAL, ease, flat, inkLine, INK, part, put, SKY, toy, WHITE } from "./toys";

export type Guest = { id: string; name: string; face: string };
type Seat = { x: number; y: number; z: number; size: number; seed: number; bun: boolean; vote: number; flip: number; turn: number; turned: number; until: number; up: number };

const SKINS = [0xffd0ad, 0xe8a878, 0xb8764a, 0x8a5236, 0xf3bd92], HAIRS = [0x2a2140, 0x5a3524, 0xc98a3c, 0x3b3f8f, 0xd9d3e8, 0x93402f], TOPS = [0x5a78e6, 0x4a5fc9, 0x7d94f0, 0x3f55bd, 0xc9d4ff];
const rand = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

class Many {
  mesh: T.InstancedMesh;
  constructor(parent: T.Object3D, geo: T.BufferGeometry, mat: T.Material | T.Material[], n: number, line = true) {
    this.mesh = new T.InstancedMesh(geo, mat, n);
    this.mesh.frustumCulled = false; this.mesh.receiveShadow = false;
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    parent.add(this.mesh);
    if (line) { const h = new T.InstancedMesh(geo, inkLine(2.8), n); h.instanceMatrix = this.mesh.instanceMatrix; h.frustumCulled = false; parent.add(h); }
  }
  tint(i: number, c: number) { this.mesh.setColorAt(i, new T.Color(c)); }
}

export class Audience {
  group = new T.Group();
  private seats: Seat[] = [];
  private m: Record<"body" | "head" | "hair" | "bun" | "eye" | "mouth" | "stick" | "disc" | "hand", Many>;
  private guests = new Map<string, { root: T.Group; coin: T.Group; seed: number; born: number; x: number; paddle: T.Group; flip: number }>();
  private guestRow: V3 = [0, 0, 0];
  private low: number[]; // in front of the podiums, paddles stay below the answers
  constructor(p: Plan, private talk: boolean) {
    const rows = 3;
    this.low = [p.pods.a.at[0] * 0.8, p.pods.b.at[0] * 0.8];
    for (let r = 0; r < rows; r++) {
      const z = p.crowd.z + r * 1.35, n = Math.ceil((p.crowd.half * 2 * (1 - r * 0.07)) / p.crowd.gap) + 1;
      for (let i = 0; i < n; i++) {
        const seed = r * 40 + i + 1, x = (i - (n - 1) / 2) * p.crowd.gap + (r % 2 ? p.crowd.gap / 2 : 0) + (rand(seed) - 0.5) * 0.22;
        if (talk && (r === 0 || p.tall || Math.abs(x) < 4.6)) continue; // the front row is for people who've joined
        this.seats.push({ x, y: p.crowd.y - r * 0.62 - (talk ? 0.35 : 0) + (rand(seed + 5) - 0.5) * 0.16, z, size: 0.92 + rand(seed + 9) * 0.16, seed, bun: rand(seed + 3) > 0.55, vote: rand(seed + 2) > 0.5 ? 1 : 0, flip: 0, turn: 0, turned: 0, until: 1 + rand(seed + 8) * 9, up: 0 });
      }
    }
    const n = this.seats.length, soft = () => toy(WHITE, { rim: 0.75 });
    this.m = {
      body: new Many(this.group, new T.CapsuleGeometry(0.46, 0.7, 8, 20), soft(), n),
      head: new Many(this.group, ball(0.42, 22), soft(), n), hair: new Many(this.group, ball(0.45, 22), soft(), n), bun: new Many(this.group, ball(0.2, 16), soft(), n),
      eye: new Many(this.group, ball(0.055, 10), flat(INK), n * 2, false), mouth: new Many(this.group, ball(0.1, 12), flat(INK), n, false),
      stick: new Many(this.group, new T.CylinderGeometry(0.045, 0.045, 0.62, 8), toy(WHITE), n), hand: new Many(this.group, ball(0.13, 12), soft(), n),
      disc: new Many(this.group, new T.CylinderGeometry(0.34, 0.34, 0.09, 28).rotateX(Math.PI / 2), [flat(INK), toy(CORAL, { glow: 0.12 }), toy(SKY, { glow: 0.12 })], n),
    };
    this.seats.forEach((s, i) => {
      this.m.body.tint(i, TOPS[Math.floor(rand(s.seed + 11) * TOPS.length)]!);
      const skin = SKINS[Math.floor(rand(s.seed + 12) * SKINS.length)]!, hair = HAIRS[Math.floor(rand(s.seed + 13) * HAIRS.length)]!;
      this.m.head.tint(i, skin); this.m.hand.tint(i, skin); this.m.hair.tint(i, hair); this.m.bun.tint(i, hair);
    });
    this.guestRow = [p.tall ? 0 : -1.15, p.crowd.y, p.crowd.z - 0.1];
  }

  /** People who've joined, by face. Each one turns up with a hop. */
  seat(list: Guest[], t: number) {
    const keep = new Set(list.map((g) => g.id));
    for (const [id, g] of this.guests) if (!keep.has(id)) { this.group.remove(g.root); this.guests.delete(id); }
    const gap = Math.min(1.36, (this.guestRow[0] ? 5.4 : 4.1) / Math.max(1, list.length)), mid = this.guestRow[0], size = Math.min(0.8, gap * 0.66);
    list.forEach((g, i) => {
      let had = this.guests.get(g.id);
      if (!had) {
        const c = document.createElement("canvas"); c.width = c.height = 192;
        const x = c.getContext("2d")!;
        x.fillStyle = "#fff"; x.fillRect(0, 0, 192, 192);
        x.font = "132px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(g.face, 96, 106);
        const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
        const root = new T.Group(), coin = new T.Group(), paddle = new T.Group();
        const body = part(new T.CapsuleGeometry(0.42, 0.6, 8, 20), WHITE); root.add(put(body, 0, -0.55, 0));
        coin.add(part(new T.CylinderGeometry(0.6, 0.6, 0.2, 40).rotateX(Math.PI / 2), WHITE));
        coin.add(put(new T.Mesh(new T.CircleGeometry(0.55, 40), new T.MeshBasicMaterial({ map: tex })), 0, 0, 0.115));
        root.add(put(coin, 0, 0.42, 0.05));
        const disc = new T.Mesh(new T.CylinderGeometry(0.27, 0.27, 0.08, 28).rotateX(Math.PI / 2), [flat(INK), toy(CORAL, { glow: 0.15 }), toy(SKY, { glow: 0.15 })]);
        paddle.add(put(disc, 0, 0.5, 0), put(part(box(0.08, 0.5, 0.08, 0.03), WHITE, { line: "thin" }), 0, 0.05, 0));
        root.add(put(paddle, 0.66, 0, 0.1));
        root.position.x = mid; this.group.add(root);
        had = { root, coin, paddle, seed: i * 1.7, born: t, x: 0, flip: 0 };
        this.guests.set(g.id, had);
      }
      had.x = mid + (i - (list.length - 1) / 2) * gap; had.root.scale.setScalar(size);
    });
  }
  /** Where each guest's name goes. */
  nameSpots(): Map<string, V3> {
    return new Map([...this.guests].map(([id, g]) => [id, [g.root.position.x, this.guestRow[1] - 0.22, this.guestRow[2] + 0.4]]));
  }

  private o = new T.Object3D(); private base = new T.Matrix4(); private q = new T.Matrix4();
  private set(m: Many, i: number, x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
    this.o.position.set(x, y, z); this.o.rotation.set(rx, ry, rz); this.o.scale.set(sx, sy, sz); this.o.updateMatrix();
    m.mesh.setMatrixAt(i, this.q.multiplyMatrices(this.base, this.o.matrix));
  }
  update(t: number, dt: number, s: { mood: "chat" | "hush" | "cheer" | "laugh"; lean: Side | null; still: boolean }) {
    const loud = s.mood === "cheer" ? 1 : s.mood === "laugh" ? 0.6 : 0, fast = s.still ? 1e4 : 1;
    this.seats.forEach((a, i) => {
      if (!s.still && t > a.until) { // now and then somebody looks round at you, or changes sides
        a.until = t + 2.5 + rand(a.seed + t) * 8;
        a.turn = s.mood === "chat" && rand(a.seed + t * 1.3) > 0.62 ? 1 : 0;
        if (!s.lean && rand(a.seed + t * 2.1) > 0.6) a.vote = 1 - a.vote;
      }
      if (s.still) a.turn = a.seed % 5 === 2 ? 1 : 0;
      if (s.mood === "hush") a.turn = 0;
      const vote = s.lean && rand(a.seed + 21) > 0.12 ? (s.lean === "a" ? 0 : 1) : a.vote;
      a.turned = ease(a.turned, a.turn, 6 * fast, dt); a.flip = ease(a.flip, vote, (3 + rand(a.seed + 4) * 6) * fast, dt);
      const holds = rand(a.seed + 6) > (loud || s.lean ? 0.2 : 0.55) && s.mood !== "hush" ? 1 : 0;
      a.up = ease(a.up, holds, 5 * fast, dt);
      const wave = s.still ? 0 : Math.sin(t * (loud ? 9 : 1.7) + a.seed * 1.9);
      const hop = loud * Math.abs(wave) * 0.34 + (s.still ? 0 : wave * 0.02);
      this.o.position.set(a.x, a.y + hop, a.z); this.o.rotation.set(0, a.turned * Math.PI * (a.seed % 2 ? 0.86 : -0.86) + (1 - a.turned) * Math.sin(a.seed + t * 0.4) * 0.3, wave * 0.05); this.o.scale.setScalar(a.size); this.o.updateMatrix();
      this.base.copy(this.o.matrix);
      const { m } = this;
      this.set(m.body, i, 0, 0, 0, 1, 1, 0.85); this.set(m.head, i, 0, 0.98, 0);
      this.set(m.hair, i, 0, 1.06, 0.085, 1.03, 0.98, 0.98); this.set(m.bun, i, a.bun ? 0 : 0.02, a.bun ? 1.6 : 1.38, 0.12, a.bun ? 1 : 1.5, a.bun ? 1 : 0.65, a.bun ? 1 : 1.5);
      this.set(m.eye, i * 2, -0.14, 0.98, -0.395, 1, 1.35, 0.5); this.set(m.eye, i * 2 + 1, 0.14, 0.98, -0.395, 1, 1.35, 0.5);
      this.set(m.mouth, i, 0, 0.8, -0.375, 1, loud ? 0.9 : 0.3, 0.4);
      const py = 0.3 + a.up * (this.low.some((x) => Math.abs(a.x - x) < 1.75) ? 0.5 : 0.95), px = 0.6;
      this.set(m.hand, i, px, py - 0.24, -0.1); this.set(m.stick, i, px, py, -0.1);
      this.set(m.disc, i, px, py + 0.5, -0.1, a.up, a.up, a.up, 0, a.flip * Math.PI, wave * 0.12);
    });
    for (const m of Object.values(this.m)) m.mesh.instanceMatrix.needsUpdate = true;
    for (const g of this.guests.values()) {
      const up = s.still ? 1 : Math.min(1, (t - g.born) * 1.8), pop = 1 - Math.pow(1 - up, 3) * Math.cos(up * 9);
      const beat = s.still ? 0 : Math.sin(t * (loud ? 9 : 2.4) + g.seed);
      g.root.position.set(ease(g.root.position.x, g.x, 8 * fast, dt), this.guestRow[1] - 2.4 * (1 - pop) + Math.abs(beat) * (0.05 + loud * 0.3), this.guestRow[2]);
      g.coin.rotation.set(0, s.still ? 0 : Math.sin(t * 0.8 + g.seed) * 0.28, beat * 0.07);
      g.flip = ease(g.flip, s.lean === "b" ? 1 : 0, 7 * fast, dt);
      g.paddle.rotation.set(0, g.flip * Math.PI, 0); g.paddle.position.y = 0.05 + (s.lean ? 0.2 : 0) + Math.abs(beat) * 0.06; g.paddle.visible = this.talk && s.lean !== null;
    }
  }
}
