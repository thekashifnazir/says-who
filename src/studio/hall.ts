/** Your hall: the wall, the coats, and the front door with a frosted window in it. */
import * as T from "three";
import { look, view } from "../look";
import { standBack, type Plan } from "./layout";
import { daylight } from "./paint";
import { fairyLights, halo, type Lights } from "./street";
import { ball, box, ease, flat, INK, part, print, put, SKY, squircle, toy, words, YELLOW } from "./toys";

const { hall: PAINT } = look, WHITE = PAINT.trim;

/**
 * Reeded glass: whoever's behind it, in soft upright ripples. The door stands further off than they do, so the glass
 * finds their face and holds it in the middle of the window, a bit bigger than life.
 */
function frosted(behind: T.Texture, face: T.Vector3) {
  return new T.ShaderMaterial({
    uniforms: { behind: { value: behind }, size: { value: new T.Vector2(1, 1) }, face: { value: face }, zoom: { value: 1 } },
    vertexShader: `uniform vec3 face; varying vec2 q, there, here;
      void main() {
        q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec4 a = projectionMatrix * viewMatrix * vec4(face, 1.0), b = projectionMatrix * modelViewMatrix * vec4(0.0, -0.25, 0.0, 1.0);
        there = a.xy / a.w * 0.5 + 0.5; here = b.xy / b.w * 0.5 + 0.5;
      }`,
    fragmentShader: `uniform sampler2D behind; uniform vec2 size; uniform float zoom; varying vec2 q, there, here;
      void main() {
        vec2 at = gl_FragCoord.xy / size; float reed = fract(q.x * 5.2) - 0.5, tall = size.y / size.x;
        at = mix(at, there + (at - here) / 1.3, zoom);
        at.x += reed * 0.013 * min(tall, 1.6);
        vec3 c = vec3(0.0); for (int i = 0; i < 10; i++) { float a = float(i) * 2.4, r = sqrt(float(i) / 10.0) * 0.0032; c += texture2D(behind, at + vec2(cos(a) * tall, sin(a)) * r).rgb; }
        c /= 10.0;
        c = mix(c, vec3(0.86, 0.92, 1.0), 0.04 + 0.12 * smoothstep(0.3, 0.5, abs(reed))) + 0.05 * smoothstep(0.16, 0.0, abs(reed + 0.16));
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
  const set = new T.Group(), door = new T.Group(), lights: Lights[] = [], { z, half, h } = p.door, string = (points: [number, number][], sag: number, each: number) => { const f = fairyLights(points.map(([x, y]) => new T.Vector3(x, y, z + 0.42)), sag, 0.12, each, 0.03); set.add(f.group); lights.push(f.lights); };
  const room = 9, wall = toy(PAINT.wall, { rim: 0 }), stripe = toy(PAINT.stripe, { rim: 0 });
  for (const s of [-1, 1]) {
    const w = new T.Mesh(new T.PlaneGeometry(room, 11), wall); w.receiveShadow = true; set.add(put(w, s * (half + 0.2 + room / 2), 4.4, z));
    for (let i = 0; i < 6; i++) { const b = new T.Mesh(new T.PlaneGeometry(0.42, 11), stripe); b.receiveShadow = true; set.add(put(b, s * (half + 0.85 + i * 0.95), 4.4, z + 0.01)); }
    set.add(put(part(box(room, 0.62, 0.2, 0.07), WHITE, { rim: 0 }), s * (half + 0.42 + room / 2), 0.26, z + 0.08));
    // Frame.
    set.add(put(part(box(0.42, h + 1.1, 0.44, 0.08), WHITE, { rim: 0 }), s * (half + 0.21), h / 2 - 0.1, z + 0.02));
  }
  const over = new T.Mesh(new T.PlaneGeometry(half * 2 + 0.6, 4), wall); set.add(put(over, 0, h + 2.4, z), put(part(box(half * 2 + 0.95, 0.46, 0.5, 0.1), WHITE, { rim: 0 }), 0, h + 0.18, z + 0.03));
  const floor = new T.Mesh(new T.PlaneGeometry(22, 12), toy(PAINT.floor, { rim: 0 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; set.add(put(floor, 0, -0.05, z + 5.9));
  for (let i = -7; i <= 7; i++) { const l = new T.Mesh(new T.PlaneGeometry(0.035, 12), flat(PAINT.boards)); l.rotation.x = -Math.PI / 2; set.add(put(l, i * 0.95, -0.04, z + 5.9)); }
// The mat. It says what you're thinking.
  const mw = half * 1.75, md = 1.45, hello = print(700, 300, (c) => { c.fillStyle = "#4fae6e"; c.fillRect(0, 0, 700, 300); c.strokeStyle = "#14213d"; c.lineWidth = 12; c.strokeRect(26, 26, 648, 248); words(c, "OH NO", 350, 162, 190); });
  const mat = new T.Mesh(new T.PlaneGeometry(mw, md), new T.MeshBasicMaterial({ map: hello })), edge = new T.Mesh(new T.PlaneGeometry(mw + 0.16, md + 0.2), flat(INK));
  mat.rotation.x = edge.rotation.x = -Math.PI / 2; set.add(put(edge, 0, -0.02, z + 1.2), put(mat, 0, 0, z + 1.2));
  // The evening gets in under the door.
  const crack = new T.Mesh(new T.PlaneGeometry(half * 2 - 0.04, 0.16), flat(0xffe9a8)), spill = halo(0xffc56b, half * 3.4, 0.55); spill.rotation.x = -Math.PI / 2; spill.scale.y = 0.5;
  set.add(put(crack, 0, 0.0, z + 0.2), put(spill, 0, 0.02, z + 0.75));
  // Lights up one side of the frame, over the top and down the other.
  const fx = half + 0.24, fy = h + 0.32; string([[-fx, 0.7], [-fx, h * 0.5], [-fx, fy]], 0, 4); string([[-fx, fy], [0, fy + 0.04], [fx, fy]], 0.2, 4); string([[fx, fy], [fx, h * 0.5], [fx, 0.7]], 0, 4);
  if (p.tall) { // a hook, with a scarf on it
    const sx = -half - 0.86; set.add(put(part(box(0.5, 0.2, 0.12, 0.05), WHITE, { line: "thin" }), sx, 4.15, z + 0.1), put(part(ball(0.11, 14), PAINT.brass, { line: "thin" }), sx, 4.12, z + 0.26));
    for (const [x, l, r] of [[-0.12, 2.1, 0.05], [0.13, 1.6, -0.05]] as const) { const k = part(box(0.3, l, 0.12, 0.05), SKY, { line: "thin" }); k.rotation.z = r;
      for (const y of [0.22, 0.42]) k.add(put(part(box(0.31, 0.1, 0.13, 0.03), WHITE, { line: "none" }), 0, y - l / 2, 0.005)); set.add(put(k, sx + x, 4.05 - l / 2, z + 0.24)); }
  }
  // Lights round the inside of the doorway.
  const y = Math.min(h - 0.05, p.tall ? 5.32 : 4.24), f = fairyLights([-1, -0.34, 0.34, 1].map((k) => new T.Vector3(half * k, y, z - 0.35)), p.tall ? 0.2 : 0.15, p.tall ? 0.075 : 0.085, p.tall ? 4 : 6); set.add(f.group); lights.push(f.lights);

  if (!p.tall) {
    // A picture, a shelf and the keys. The left wall's kept clear for the name of the game.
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
  const leaf = new T.Group(), w = half * 2 - 0.06, low = 0.06, tall = h - 0.07 - low, bottom = p.tall ? 1.95 : 1.8, top = h - 0.5, side = p.tall ? 0.3 : 0.42;
  const face = new T.Vector3(p.stand, 3.05, z - 1.3), frost = frosted(behind, face), wood = toy(PAINT.door, { rim: 0.15, glow: 0.22 }), deep = PAINT.deep;
  const gw = w - side * 2, gh = top - bottom, gy = (top + bottom) / 2, high = tall + low;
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
  const pw = w / 2 - 0.42, ph = bottom - low - 1.14; for (const s of [-1, 1]) fix(s * (pw / 2 + 0.12), low + 0.22 + ph / 2, pw, ph, 0.05, deep, 0.02);
  const brass = PAINT.brass, lb = p.tall ? 0.95 : 1.3;
  fix(0, bottom - 0.52, lb, 0.32, 0.1, brass); leaf.add(put(part(box(lb - 0.26, 0.09, 0.05, 0.02), INK, { line: "none" }), 0, bottom - 0.52, 0.22));
  fix(w / 2 - 0.27, bottom - 0.5, 0.26, 0.5, 0.08, brass); fix(w / 2 - 0.21, bottom + 0.75, 0.26, 0.42, 0.2, brass); leaf.add(put(part(ball(0.18, 24), brass), w / 2 - 0.27, bottom - 0.5, 0.36));
  // A chain across to the frame. Somebody takes it off before they open up.
  const chain = new T.Group(), cy = bottom + 1.6; chain.add(put(part(box(0.3, 0.2, 0.1, 0.05), brass, { line: "thin" }), w / 2 - 0.36, cy, 0.24), put(part(box(0.2, 0.34, 0.12, 0.05), brass, { line: "thin" }), w / 2 + 0.2, cy + 0.28, 0.34));
  for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6, k = part(new T.TorusGeometry(0.075, 0.03, 6, 12), brass, { line: "thin" }); k.rotation.y = i % 2 ? 1.1 : 0; chain.add(put(k, w / 2 - 0.3 + u * 0.46, cy + 0.28 * u - Math.sin(u * Math.PI) * 0.3, 0.36)); }
  leaf.add(chain);
  leaf.position.x = half; door.add(leaf); set.add(put(door, -half, 0, z));
  // How far back to stand, and how high the floor comes, to get the door in between the name of the game and the button.
  const { fit, ground } = standBack(p);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; // then nothing's drawn twice, so it has to be right first time
  let was = performance.now(), rapping = false, hit = 0, back = 1, first = true;
  // Snow and dust, shaken off the top of the frame.
  const FLECKS = 26, snow = new T.InstancedMesh(ball(0.06, 12), flat(0xffffff), FLECKS), o = new T.Object3D(), fleck = Array.from({ length: FLECKS }, () => ({ x: 0, y: -1, vx: 0, vy: 0, s: 1 })); let next = 0;
  snow.frustumCulled = false; snow.visible = false; set.add(snow);
  function shed() { for (let i = 0; i < 9; i++) { const f = fleck[next++ % FLECKS]!; Object.assign(f, { x: (Math.random() * 2 - 1) * (half + 0.3), y: h + 0.1, vx: (Math.random() - 0.5) * 1.6, vy: 0.6 + Math.random() * 1.4, s: 0.5 + Math.random() * 1.1 }); } snow.visible = true; }
  function settle(dt: number) { let up = 0; fleck.forEach((f, i) => { f.vy -= 7 * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.y > 0) up++; o.position.set(f.x, f.y, z + 0.6); o.scale.setScalar(f.y > 0 ? f.s : 0.0001); o.updateMatrix(); snow.setMatrixAt(i, o.matrix); }); snow.instanceMatrix.needsUpdate = true; snow.visible = up > 0; }
  set.traverse((m) => { m.castShadow = false; });
  let painted = false; over.frustumCulled = false; over.onBeforeRender = (_, scene) => { if (!painted) { painted = true; daylight(scene); } };
  return {
    set, lights, glass: frost, frame: set.getObjectByName("photo"),
    /** Be where you should be next time, without gliding there. */
    snap() { first = true; },
    /** Where the letterbox is just now, for whoever's peering through it, and how big everything's drawn. */
    slot(at: T.Vector3) { const k = set.scale.x; at.set(0, bottom - 0.52, z + 0.262).multiplyScalar(k).add(set.position); return k; },
    /**
     * `open` is 0 shut to 1 right back against the wall. `rattle` is somebody knocking: it's only ever not 0 while their
     * knuckles are on the wood.
     */
    swing(open: number, rattle: number) {
      const now = performance.now(), dt = Math.min(0.05, (now - was) / 1000); was = now;
      if (rattle && !rapping && open < 0.01) { hit = 1; shed(); }
      rapping = rattle !== 0; hit = Math.max(0, hit - dt * 3.4);
      const jolt = hit * hit * Math.sin(now * 0.075);
      door.rotation.y = -open * 1.92; leaf.rotation.y = jolt * 0.055; leaf.rotation.z = jolt * 0.011; leaf.position.z = Math.abs(jolt) * 0.16; door.visible = open < 0.995 || !p.tall; chain.visible = crack.visible = spill.visible = open < 0.02; chain.rotation.z = jolt * 0.05;
      // Shut, you see all of it. As it opens, you're drawn into the doorway.
      const to = view.whole ? 1 : 0; back = first || calm ? to : Math.abs(to - back) < 0.002 ? to : ease(back, to, 6, dt); first = false;
      const k = 1 - back * (1 - fit), up = back * ground; set.scale.setScalar(k); set.position.set(0, up, z * (1 - k)); frost.uniforms.zoom!.value = back;
      // It's drawn small, because it used to be a blur. He's worth more than that now.
      const target = behind.renderTarget, { x, y } = frost.uniforms.size!.value as T.Vector2, fine = Math.min(1, 460 / Math.max(x, 1));
      if (target && x > 1 && target.width !== Math.round(x * fine)) target.setSize(Math.round(x * fine), Math.round(y * fine));
      if (snow.visible) settle(dt);
    },
  };
}
