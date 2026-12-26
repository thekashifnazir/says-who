/** Outside: a snowy front garden at dusk, the gate, and the houses over the road. */
import * as T from "three";
import { EYE, GATE, gnomeAt, littleGnomeAt, pathAt, type Plan } from "./layout";
import { ball, box, CORAL, flat, INK, part, put, SKY, squircle, toy, WHITE, YELLOW } from "./toys";

const rand = (n: number) => { const s = Math.sin((n + 1) * 78.233 + (n % 7) * 12.9898) * 43758.5453; return s - Math.floor(s); };
const FAIRY = [YELLOW, CORAL, 0x8ff06a, SKY, 0xff9ed2];
export type Lights = { mesh: T.InstancedMesh; base: T.Color[] };

/** A string of coloured bulbs along a sagging wire. */
export function fairyLights(points: T.Vector3[], sag: number, size: number, each = 8, wire = 0.022): { group: T.Group; lights: Lights } {
  const group = new T.Group(), spots: T.Vector3[] = [], line: T.Vector3[] = [];
  for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < each; k++) { const u = k / each, v = points[i]!.clone().lerp(points[i + 1]!, u); v.y -= Math.sin(u * Math.PI) * sag; line.push(v); if (k % 1 === 0) spots.push(v.clone().setY(v.y - size * 1.1)); }
  line.push(points.at(-1)!.clone());
  group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(line), line.length * 3, wire, 5), flat(INK)));
  const mesh = new T.InstancedMesh(new T.SphereGeometry(size, 12, 9).scale(0.8, 1.15, 0.8), new T.MeshBasicMaterial(), spots.length), rim = new T.InstancedMesh(mesh.geometry, flat(INK), spots.length), o = new T.Object3D();
  const base = spots.map((v, i) => { o.position.copy(v); o.scale.setScalar(1); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); o.scale.setScalar(1.32); o.position.z -= size; o.updateMatrix(); rim.setMatrixAt(i, o.matrix); const c = new T.Color(FAIRY[i % 5]!); mesh.setColorAt(i, c); return c; });
  group.add(rim, mesh);
  return { group, lights: { mesh, base } };
}

export function halo(color: number, size: number, k: number) {
  const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(color) }, k: { value: k } },
    vertexShader: "varying vec2 v; void main() { v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform vec3 c; uniform float k; varying vec2 v; void main() { float d = max(0.0, 1.0 - length(v)); gl_FragColor = vec4(c, d * d * k); }",
  }));
  m.renderOrder = 5;
  return m;
}

export function street(p: Plan) {
  const set = new T.Group(), lights: Lights[] = [];
  // Sky: deep blue down to a warm strip behind the roofs.
  const sky = new T.Mesh(new T.PlaneGeometry(190, 90, 1, 40), new T.MeshBasicMaterial({ vertexColors: true, depthWrite: false })), sp = sky.geometry.attributes.position!, sc = new Float32Array(sp.count * 3), c = new T.Color();
  const stops = [[0, 0xffb27a], [5, 0xff8f86], [12, 0x9a78dc], [22, 0x4a5fd6], [40, 0x2742a6], [60, 0x1c3184]] as const;
  for (let i = 0; i < sp.count; i++) {
    const y = sp.getY(i) + 20; let k = 0; while (k < stops.length - 2 && y > stops[k + 1]![0]) k++;
    const [a, ca] = stops[k]!, [b, cb] = stops[k + 1]!; c.set(ca).lerp(new T.Color(cb), T.MathUtils.clamp((y - a) / (b - a), 0, 1)); sc.set([c.r, c.g, c.b], i * 3);
  }
  sky.geometry.setAttribute("color", new T.BufferAttribute(sc, 3)); sky.renderOrder = -9; set.add(put(sky, 0, 20, -78));
  const stars = new T.InstancedMesh(ball(0.17, 6), flat(0xffffff), 46), o = new T.Object3D();
  for (let i = 0; i < 46; i++) { o.position.set((rand(i) - 0.5) * 105, 17 + rand(i + 60) * 26, -77); o.scale.setScalar(0.5 + rand(i + 9) * 0.9); o.updateMatrix(); stars.setMatrixAt(i, o.matrix); }
  set.add(stars);
  const mx = p.tall ? -8.2 : -19; set.add(put(part(ball(2.3, 30), new T.MeshBasicMaterial({ color: 0xfff3cf }), { line: "far", cast: false }), mx, p.tall ? 20.5 : 15.6, -74));

  const snow = toy(0xc9d6ff, { rim: 0 }), drift = toy(0xe4ebff, { rim: 0.2 });
  const ground = new T.Mesh(new T.PlaneGeometry(150, 80), snow); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; set.add(put(ground, 0, 0, -40));
  const road = new T.Mesh(new T.PlaneGeometry(150, 9), toy(0x4a5cb4, { rim: 0 })); road.rotation.x = -Math.PI / 2; set.add(put(road, 0, 0.03, GATE - 10));
  for (let x = -40; x < 40; x += 6) { const d = new T.Mesh(new T.PlaneGeometry(2.6, 0.3), flat(0xc9d6ff)); d.rotation.x = -Math.PI / 2; set.add(put(d, x, 0.05, GATE - 10)); }

  // Houses over the road.
  const at = (z: number, side: number) => pathAt(p, z) + side, HZ = GATE - 21, walls = [0x3a4fae, 0x4558c0, 0x33469c, 0x5a5fc4], doors = [CORAL, YELLOW, 0x4fc46a, SKY];
  const roofShape = new T.Shape([new T.Vector2(-4.9, 0), new T.Vector2(4.9, 0), new T.Vector2(3.4, 3.6), new T.Vector2(-3.4, 3.6)]), roofGeo = new T.ExtrudeGeometry(roofShape, { depth: 5, bevelEnabled: false });
  const pane = box(1.5, 1.7, 0.2, 0.06), shine = new T.MeshBasicMaterial({ color: 0xffdf7a }), off = flat(0x24347f), sill = box(1.8, 0.24, 0.4, 0.06), wallGeo = box(9, 7, 5, 0.12), ledge = box(9.9, 0.5, 5.6, 0.2);
  const many = p.tall ? 2 : 3;
  for (let i = -many; i <= many; i++) {
    const h = new T.Group(), k = i + many;
    h.add(put(part(wallGeo, walls[k % 4]!, { line: "far", cast: false, rim: 0 }), 0, 3.5, 0), put(part(roofGeo, 0x24347f, { line: "none", cast: false }), 0, 7, -2.4), put(part(ledge, drift, { line: "far", cast: false }), 0, 7.05, 0.2), put(part(box(7.2, 0.5, 3, 0.2), drift, { line: "far", cast: false }), 0, 10.6, 0.2));
    h.add(put(part(box(1.2, 2.4, 1.2, 0.1), walls[(k + 1) % 4]!, { line: "far", cast: false }), 2.4, 11.2, -0.6), put(part(box(1.5, 0.35, 1.5, 0.12), drift, { line: "far", cast: false }), 2.4, 12.5, -0.6));
    for (const [n, [x, y]] of ([[-2.6, 5.1], [2.6, 5.1], [-2.6, 2.1]] as const).entries()) {
      const lit = rand(k * 5 + n) > 0.28, w = part(pane, lit ? shine : off, { line: "far", cast: false }); h.add(put(w, x, y, 2.55), put(part(sill, drift, { line: "far", cast: false }), x, y - 1, 2.65));
      h.add(put(new T.Mesh(new T.PlaneGeometry(0.12, 1.7), flat(INK)), x, y, 2.67), put(new T.Mesh(new T.PlaneGeometry(1.5, 0.12), flat(INK)), x, y, 2.67));
    }
    h.add(put(part(box(1.7, 3, 0.2, 0.1), doors[k % 4]!, { line: "far", cast: false }), 2.5, 1.5, 2.55));
    if (k % 2 === 0) { const f = fairyLights([new T.Vector3(-4.6, 7, 3.2), new T.Vector3(-1.5, 7, 3.2), new T.Vector3(1.5, 7, 3.2), new T.Vector3(4.6, 7, 3.2)], 0.5, 0.2, 5, 0.05); h.add(f.group); lights.push(f.lights); }
    set.add(put(h, at(HZ, 0) * 0.45 + i * 10.4 + 1.5, 0, HZ));
  }

  // The path, in slabs.
  const slabs = 19, from = -0.75, cols = [0x7f8fe0, 0x8d9ce8].map((x) => toy(x, { rim: 0 }));
  for (let i = 0; i < slabs; i++) {
    const a = from + (GATE - 1 - from) * (i / slabs), b = from + (GATE - 1 - from) * ((i + 0.93) / slabs), g = new T.BufferGeometry(), v: number[] = [];
    for (const [z, s] of [[a, -1], [a, 1], [b, -1], [b, 1]] as const) v.push(pathAt(p, z) * Math.min(1, (EYE - 6 - z) / 5 + 0.2) + s * 1.35, 0.06, z);
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3)); g.setAttribute("normal", new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
    const m = new T.Mesh(g, cols[i % 2]!); m.receiveShadow = true; set.add(m);
  }
  // Hedges: a row along the front with a gap for the gate, and one down each side.
  const hedge = 0x23786a, bush = (x: number, z: number, w: number, d: number, h = 2.5) => { set.add(put(part(box(w, h, d, 0.45), hedge, { line: "far", cast: false }), x, h / 2 - 0.1, z), put(part(squircle(w / 2 + 0.08, 0.36, d / 2 + 0.08, 5), drift, { line: "far", cast: false }), x, h - 0.05, z)); };
  const gx = pathAt(p, GATE);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) bush(gx + s * (6.9 + i * 8.2), GATE, 8, 2, 2.5 + rand(i + s) * 0.3);
  const f = fairyLights([-10.6, -7.3, -4, -2.9].map((x) => new T.Vector3(gx + x, 2.75, GATE + 1.2)), 0.35, 0.17, 6, 0.04), f2 = fairyLights([2.9, 6, 9, 12].map((x) => new T.Vector3(gx + x, 2.75, GATE + 1.2)), 0.35, 0.17, 6, 0.04);
  set.add(f.group, f2.group); lights.push(f.lights, f2.lights);
  for (let i = 0; i < 4; i++) { const z = -5 - i * 6.6, half = (EYE - z) * (p.tall ? 0.21 : 0.47); bush(-half - 1.6, z, 2.4, 6.2, 2.1); bush(Math.max(half + 1.8, pathAt(p, z) + 3.4), z, 2.4, 6.2, 2.1); }
  // Gate posts and a gate that swings when they come through.
  for (const s of [-1, 1]) { set.add(put(part(box(0.7, 3.1, 0.7, 0.1), WHITE, { line: "far" }), gx + s * 2.1, 1.5, GATE), put(part(ball(0.46, 16), drift, { line: "far" }), gx + s * 2.1, 3.4, GATE)); }
  const gate = new T.Group();
  for (let i = 0; i < 5; i++) gate.add(put(part(box(0.42, 2 + (i % 2 ? 0.25 : 0), 0.16, 0.12), CORAL, { line: "far" }), 0.45 + i * 0.68, 1.15, 0));
  for (const y of [0.7, 1.6]) gate.add(put(part(box(3.3, 0.24, 0.1, 0.05), CORAL, { line: "far" }), 1.8, y, -0.12));
  set.add(put(gate, gx - 1.8, 0, GATE));
  // One street lamp, right behind where they come in.
  const lx = gx + 3.6; set.add(put(part(new T.CylinderGeometry(0.14, 0.2, 9, 12), INK, { line: "none", cast: false }), lx, 4.5, GATE - 3.4), put(part(squircle(0.62, 0.7, 0.62, 3), new T.MeshBasicMaterial({ color: 0xfff0b0 }), { line: "far", cast: false }), lx, 9.2, GATE - 3.4), put(part(squircle(0.85, 0.26, 0.85, 2.6), INK, { line: "none", cast: false }), lx, 9.95, GATE - 3.4), put(halo(0xffcf7a, 17, 0.75), lx, 8.6, GATE - 3.2));
  const pool = halo(0xffd890, 13, 0.5); pool.rotation.x = -Math.PI / 2; set.add(put(pool, gx + 0.6, 0.12, GATE - 1));
  // A gnome who has seen everything, and a little one who's heard about it.
  const gnomes = [CORAL, YELLOW].map((hat) => {
    const gnome = new T.Group(); gnome.add(put(part(squircle(0.42, 0.5, 0.36, 2.4), SKY, { line: "thin" }), 0, 0.45, 0), put(part(ball(0.28, 18), 0xffc7a1, { line: "thin" }), 0, 1.05, 0.04), put(part(new T.ConeGeometry(0.34, 0.85, 20), hat, { line: "thin" }), 0, 1.62, 0), put(part(squircle(0.27, 0.3, 0.16, 2.2), WHITE, { line: "thin" }), 0, 0.86, 0.2), put(part(ball(0.075, 10), 0xff9a7c, { line: "none" }), 0, 1.05, 0.34));
    for (const s of [-1, 1]) gnome.add(put(part(ball(0.04, 8), INK, { line: "none" }), s * 0.11, 1.14, 0.29));
    return gnome;
  }) as [T.Group, T.Group], [gnome, little] = gnomes, [lx2, lz2] = littleGnomeAt(p);
  little.rotation.y = -0.25; little.scale.setScalar(0.85); set.add(put(little, lx2, 0, lz2));
  const [gnomeX, gz] = gnomeAt(p); gnome.rotation.y = 0.4; gnome.scale.setScalar(p.tall ? 1.25 : 1.2); set.add(put(gnome, gnomeX, 0, gz));

  // The step they're standing on.
  set.add(put(part(box(9, 0.5, 5, 0.1), 0x8d9ce8, { rim: 0, line: "none" }), 0, -0.98, 2.2), put(part(box(9, 0.9, 0.3, 0.05), 0x7f8fe0, { rim: 0, line: "thin" }), 0, -0.46, -0.1));

  // It's snowing, a bit.
  const flakes = new T.InstancedMesh(ball(0.045, 6), flat(0xffffff), 70), fall = Array.from({ length: 70 }, (_, i) => { const z = 1 - rand(i) * 26; return { x: (rand(i + 20) - 0.5) * (EYE - z) * (p.tall ? 0.5 : 1.15), z, seed: rand(i + 40) * 9, s: 0.7 + rand(i + 80) * 0.9 }; });
  flakes.frustumCulled = false; set.add(flakes);
  return {
    set, lights, sky: sky.material,
    update(t: number, partner: number) {
      gate.rotation.y = -1.9 * T.MathUtils.smoothstep(partner, -23.6 - 9.4, -29);
      fall.forEach((q, i) => { o.position.set(q.x + Math.sin(t * 0.8 + q.seed) * 0.3, 8 - ((t * (0.75 + q.s * 0.3) + q.seed * 2.4) % 9.5), q.z); o.scale.setScalar(q.s * (1 - q.z * 0.02)); o.updateMatrix(); flakes.setMatrixAt(i, o.matrix); });
      flakes.instanceMatrix.needsUpdate = true;
    },
  };
}
