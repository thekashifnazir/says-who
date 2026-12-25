/** Your hall: the wall, the coats, and the front door with a frosted window in it. */
import * as T from "three";
import { look } from "../look";
import type { Plan } from "./layout";
import { daylight } from "./paint";
import { fairyLights, type Lights } from "./street";
import { ball, box, flat, INK, part, print, put, SKY, squircle, toy, words, YELLOW } from "./toys";

const { hall: PAINT } = look, WHITE = PAINT.trim;

/** Reeded glass: whoever's behind it, in soft upright ripples. Plain enough to see there's somebody there and what they're up to. */
function frosted(behind: T.Texture) {
  return new T.ShaderMaterial({
    uniforms: { behind: { value: behind }, size: { value: new T.Vector2(1, 1) } },
    vertexShader: "varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D behind; uniform vec2 size; varying vec2 q;
      void main() {
        vec2 at = gl_FragCoord.xy / size; float reed = fract(q.x * 5.2) - 0.5, tall = size.y / size.x;
        at.x += reed * 0.022 * min(tall, 1.6);
        vec3 c = vec3(0.0); for (int i = 0; i < 10; i++) { float a = float(i) * 2.4, r = sqrt(float(i) / 10.0) * 0.0055; c += texture2D(behind, at + vec2(cos(a) * tall, sin(a)) * r).rgb; }
        c /= 10.0;
        c = mix(c, vec3(0.86, 0.92, 1.0), 0.05 + 0.12 * smoothstep(0.3, 0.5, abs(reed))) + 0.05 * smoothstep(0.16, 0.0, abs(reed + 0.16));
        gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
      }`,
  });
}

/** A flat plate with round corners. */
function plate(w: number, h: number, r: number) {
  const s = new T.Shape(), x = w / 2, y = h / 2;
  s.moveTo(r - x, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, r - y).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y).lineTo(r - x, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, r - y).quadraticCurveTo(-x, -y, r - x, -y);
  return new T.ShapeGeometry(s, 6);
}

export function hall(p: Plan, behind: T.Texture) {
  const set = new T.Group(), door = new T.Group(), lights: Lights[] = [], { z, half, h } = p.door;
  const room = 9, wall = toy(PAINT.wall, { rim: 0 }), stripe = toy(PAINT.stripe, { rim: 0 });
  for (const s of [-1, 1]) {
    const w = new T.Mesh(new T.PlaneGeometry(room, 11), wall); w.receiveShadow = true; set.add(put(w, s * (half + 0.2 + room / 2), 4.4, z));
    for (let i = 0; i < 6; i++) { const b = new T.Mesh(new T.PlaneGeometry(0.42, 11), stripe); b.receiveShadow = true; set.add(put(b, s * (half + 0.85 + i * 0.95), 4.4, z + 0.01)); }
    set.add(put(part(box(room, 0.62, 0.2, 0.07), WHITE, { rim: 0 }), s * (half + 0.42 + room / 2), -0.38, z + 0.08));
    // Frame.
    set.add(put(part(box(0.42, h + 1.1, 0.44, 0.08), WHITE, { rim: 0 }), s * (half + 0.21), h / 2 - 0.3, z + 0.02));
  }
  const over = new T.Mesh(new T.PlaneGeometry(half * 2 + 0.6, 4), wall); set.add(put(over, 0, h + 2.4, z), put(part(box(half * 2 + 0.95, 0.46, 0.5, 0.1), WHITE, { rim: 0 }), 0, h + 0.18, z + 0.03));
  const floor = new T.Mesh(new T.PlaneGeometry(22, 12), toy(PAINT.floor, { rim: 0 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; set.add(put(floor, 0, -0.72, z + 5.9));
  for (let i = -7; i <= 7; i++) { const l = new T.Mesh(new T.PlaneGeometry(0.035, 12), flat(PAINT.boards)); l.rotation.x = -Math.PI / 2; set.add(put(l, i * 0.95, -0.71, z + 5.9)); }
  set.add(put(part(box(half * 1.7, 0.1, 1.5, 0.04), PAINT.mat, { line: "thin" }), 0, -0.68, z + 1.35));
  // Lights round the inside of the doorway.
  const y = Math.min(h - 0.05, p.tall ? 5.32 : 4.24), f = fairyLights([-1, -0.34, 0.34, 1].map((k) => new T.Vector3(half * k, y, z - 0.35)), p.tall ? 0.2 : 0.15, p.tall ? 0.075 : 0.085, p.tall ? 4 : 6); set.add(f.group); lights.push(f.lights);

  if (!p.tall) {
    // Coats on the left, a picture and the keys on the right.
    const cx = -half - 1.75;
    set.add(put(part(box(2.1, 0.24, 0.14, 0.06), WHITE, { line: "thin" }), cx, 4.35, z + 0.1));
    for (const x of [-0.75, 0, 0.75]) set.add(put(part(ball(0.1, 14), PAINT.brass, { line: "thin" }), cx + x, 4.3, z + 0.26));
    const mac = new T.Group(); mac.add(part(squircle(0.62, 1.15, 0.24, 3), PAINT.coat), put(part(squircle(0.36, 0.26, 0.24, 2.4), PAINT.coat, { line: "thin" }), 0, 1.1, 0.05), put(part(box(0.035, 1.9, 0.02, 0.008), INK, { line: "none" }), 0, -0.1, 0.25));
    for (const s of [-1, 1]) { const a = part(new T.CapsuleGeometry(0.17, 1.2, 6, 14), PAINT.coat, { line: "thin" }); a.rotation.z = s * 0.14; mac.add(put(a, s * 0.62, -0.1, 0.02)); }
    for (const q of [0.4, 0, -0.4]) mac.add(put(part(ball(0.06, 10), INK, { line: "none" }), 0.12, q, 0.26));
    set.add(put(mac, cx - 0.55, 2.95, z + 0.32));
    for (const [x, l, r] of [[0.62, 1.7, 0.05], [0.88, 1.35, -0.05]] as const) { const s = part(box(0.24, l, 0.12, 0.05), PAINT.scarf, { line: "thin" }); s.rotation.z = r; set.add(put(s, cx + x, 4.25 - l / 2, z + 0.26)); }
    const frame = new T.Group(); frame.add(part(box(1.35, 1.6, 0.14, 0.05), YELLOW));
    // The two of you, on a good day. Heads turned away.
    const photo = print(270, 330, (c) => { c.fillStyle = "#83cdff"; c.fillRect(0, 0, 270, 330); c.fillStyle = "#4fae6e"; c.fillRect(0, 230, 270, 100); c.strokeStyle = "#14213d"; c.lineWidth = 7; for (const [x, a, b] of [[92, "#ff6f57", "#2a2140"], [176, "#ffe04a", "#c98a3c"]] as const) { c.fillStyle = a; c.beginPath(); c.roundRect(x - 44, 190, 88, 160, 34); c.fill(); c.stroke(); c.fillStyle = b; c.beginPath(); c.arc(x, 150, 42, 0, 7); c.fill(); c.stroke(); } words(c, "♥", 134, 70, 62, "#ff6f57"); });
    frame.add(put(new T.Mesh(new T.PlaneGeometry(1.1, 1.35), new T.MeshBasicMaterial({ map: photo })), 0, 0, 0.075)); frame.rotation.z = -0.05; frame.name = "photo"; set.add(put(frame, half + 1.75, 4.55, z + 0.1));
    set.add(put(part(box(1.5, 0.14, 0.5, 0.05), WHITE, { line: "thin" }), half + 1.7, 2.1, z + 0.28), put(part(new T.CylinderGeometry(0.2, 0.15, 0.26, 20), PAINT.scarf, { line: "thin" }), half + 1.45, 2.31, z + 0.32));
    // A very small tree, doing its best.
    for (const [r, y, l] of [[0.42, 2.7, 0.6], [0.33, 2.98, 0.52], [0.22, 3.22, 0.42]] as const) set.add(put(part(new T.ConeGeometry(r, l, 22), 0x2f9a62, { line: "thin" }), half + 1.45, y, z + 0.34));
    set.add(put(part(ball(0.1, 12), YELLOW, { line: "thin" }), half + 1.45, 3.48, z + 0.34), put(part(squircle(0.24, 0.1, 0.16, 2.4), SKY, { line: "thin" }), half + 2.1, 2.24, z + 0.32));
  }

  /* the door, on its hinges */
  const leaf = new T.Group(), w = half * 2 - 0.06, tall = h + 0.55, bottom = p.tall ? 1.72 : 1.75, top = p.tall ? 5 : h - 0.75, side = p.tall ? 0.36 : 0.5;
  const frost = frosted(behind), wood = toy(PAINT.door, { rim: 0.15, glow: 0.22 }), deep = PAINT.deep;
  const low = -0.62, gw = w - side * 2, gh = top - bottom, gy = (top + bottom) / 2, high = tall + low;
  // One slab of wood with a hole in it.
  const slab = new T.Shape([[-w / 2, low], [w / 2, low], [w / 2, high], [-w / 2, high]].map(([x, y]) => new T.Vector2(x, y)));
  slab.holes.push(new T.Path([[-gw / 2, bottom], [-gw / 2, top], [gw / 2, top], [gw / 2, bottom]].map(([x, y]) => new T.Vector2(x, y))));
  leaf.add(put(part(new T.ExtrudeGeometry(slab, { depth: 0.26, bevelEnabled: false }), wood, { line: "none" }), 0, 0, -0.13));
  // Things fixed to it. Each has a thin ink plate behind, because the usual outline would be buried in the wood.
  const fix = (x: number, y: number, ww: number, hh: number, d: number, color: number, r = 0.06) => leaf.add(put(new T.Mesh(plate(ww + 0.09, hh + 0.09, r + 0.035), flat(INK)), x, y, 0.137), put(part(box(ww, hh, d, r), color, { line: "none" }), x, y, 0.15 + d / 2 - 0.03));
  leaf.add(put(new T.Mesh(new T.PlaneGeometry(gw, gh), frost), 0, gy, 0));
  const trim = 0.13;
  for (const s of [-1, 1]) fix(s * (gw / 2 + 0.03), gy, trim, gh + 0.06 + trim, 0.1, WHITE, 0.04);
  for (const s of [-1, 1]) leaf.add(put(part(box(gw + 0.06 + trim, trim, 0.1, 0.04), WHITE, { line: "none" }), 0, gy + s * (gh / 2 + 0.03), 0.172), put(part(box(gw + trim * 2, 0.045, 0.03, 0.01), flat(INK), { line: "none" }), 0, gy + s * (gh / 2 + 0.03 + trim / 2), 0.13));
  for (const [x, y, ww, hh] of [[0, bottom + gh * 0.82, gw, 0.07]] as const) leaf.add(put(part(box(ww + 0.07, hh, 0.04, 0.01), flat(INK), { line: "none" }), x, y, 0.06), put(part(box(ww, hh, 0.1, 0.03), WHITE, { line: "none" }), x, y, 0.09));
  // Two panels below, the letterbox, the lock and the handle.
  const pw = w / 2 - 0.42, ph = bottom - low - 1.55; for (const s of [-1, 1]) fix(s * (pw / 2 + 0.12), low + 0.32 + ph / 2, pw, ph, 0.05, deep, 0.02);
  const brass = PAINT.brass, lb = p.tall ? 0.95 : 1.3;
  fix(0, bottom - 0.52, lb, 0.32, 0.1, brass); leaf.add(put(part(box(lb - 0.26, 0.09, 0.05, 0.02), INK, { line: "none" }), 0, bottom - 0.52, 0.22));
  fix(w / 2 - 0.27, bottom - 0.5, 0.26, 0.5, 0.08, brass); fix(w / 2 - 0.21, bottom + 0.75, 0.26, 0.42, 0.2, brass); leaf.add(put(part(ball(0.18, 24), brass), w / 2 - 0.27, bottom - 0.5, 0.36));
  leaf.position.x = half; door.add(leaf); set.add(put(door, -half, 0, z));
  set.traverse((m) => { m.castShadow = false; });
  let painted = false; over.frustumCulled = false; over.onBeforeRender = (_, scene) => { if (!painted) { painted = true; daylight(scene); } };
  return {
    set, lights, glass: frost, frame: set.getObjectByName("photo"),
    /** `open` is 0 shut to 1 right back against the wall. `rattle` is somebody knocking. */
    swing(open: number, rattle: number) { door.rotation.y = -open * 1.92; leaf.rotation.y = rattle * 0.006; leaf.position.z = rattle * 0.035; door.visible = open < 0.995 || !p.tall; },
  };
}
