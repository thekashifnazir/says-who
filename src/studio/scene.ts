/** The studio itself: set, lights, camera and the running order. Loaded after the page is already usable. */
import * as T from "three";
import { Contestant, Host, type Act } from "./cast";
import { Audience, type Guest } from "./crowd";
import type { LookName } from "./face";
import { arrange, type Slots } from "./arrange";
import { plan, type Beat, type Plan, type Shot, type Side, type V3 } from "./layout";
import { GUNGE } from "./gunge";
import { sfx } from "./sfx";
import { ball, box, CORAL, ease, flat, INK, inkLine, part, pixel, put, SKY, toy, WHITE } from "./toys";

export type Cue = { beat: Beat; talker: Side | null; hostTalking: boolean; hostLook: LookName | null; /** Not on the set just now. */ hostAway?: boolean; guests: Guest[]; done?: boolean; winner?: Side | null; /** Who gets it: "a", "b", "ab" or nobody. */ gunge?: string; names?: Record<Side, string> };
export type Studio = { cue: (c: Cue) => void; look: (x: number, y: number) => void; resize: () => void; run: (on: boolean) => void; buzz: (s: Side) => void; dispose: () => void; stats: () => { fps: number; ratio: number; calls: number; triangles: number } };

const beamShader = (color: number) => new T.ShaderMaterial({
  transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
  uniforms: { c: { value: new T.Color(color) }, k: { value: 0.3 } },
  vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 c; uniform float k; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.7); float fall = pow(vUv.y, 1.5); gl_FragColor = vec4(c, edge * fall * k);
      #include <colorspace_fragment>
  }`,
});

/** No graphics chip: the processor would have to draw every dot, at about eight pictures a second. */
function byHand() {
  const g = document.createElement("canvas").getContext("webgl2");
  if (!g) return true;
  const info = g.getExtension("WEBGL_debug_renderer_info"), name = String(info ? g.getParameter(info.UNMASKED_RENDERER_WEBGL) : "");
  g.getExtension("WEBGL_lose_context")?.loseContext();
  return /swiftshader|llvmpipe|software|basic render/i.test(name);
}

export function createStudio(canvas: HTMLCanvasElement, slots: Slots, mode: "home" | "talk", still: boolean, onSlow: () => void): Studio {
  if (byHand()) throw new Error("no graphics chip");
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", stencil: false });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;
  gl.toneMapping = T.NoToneMapping;
  const scene = new T.Scene();
  scene.background = new T.Color(0x223a98);
  const camera = new T.PerspectiveCamera(30, 1, 1, 80);

  /* lights */
  const sky = new T.HemisphereLight(0xc4d0ff, 0x4450b8, 1.7);
  const key = new T.DirectionalLight(0xffeed2, 2.15);
  key.position.set(-5, 13, 13); key.target.position.set(0, 1.5, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.035;
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 9, bottom: -5, near: 4, far: 34 });
  const spot = new T.SpotLight(0xfff0d0, 0, 40, 0.19, 0.55, 0);
  spot.position.set(0, 14, 13);
  scene.add(sky, key, key.target, spot, spot.target);

  let named = "?";
  let W = 1, H = 1, p: Plan = plan(1440, 900, mode), ratio = Math.min(devicePixelRatio || 1, 1.75);
  let set = new T.Group(), audience!: Audience;
  const host = new Host(), mo = new Contestant("a"), ellie = new Contestant("b");
  scene.add(host.group, mo.group, ellie.group);

  /* the set, rebuilt only when the shape of the screen changes */
  const bulbs: T.InstancedMesh[] = [];
  const beams: { pivot: T.Group; mat: T.ShaderMaterial; side: number; i: number }[] = [];
  function build() {
    scene.remove(set);
    set.traverse((o) => { if (o instanceof T.Mesh) o.geometry.dispose(); });
    set = new T.Group(); bulbs.length = 0; beams.length = 0;
    // Back wall and curtains.
    const wall = new T.Mesh(new T.PlaneGeometry(70, 34, 1, 24), new T.MeshBasicMaterial({ vertexColors: true }));
    const wp = wall.geometry.attributes.position!, wc = new Float32Array(wp.count * 3), low = new T.Color(0x3a5bd0), high = new T.Color(0x16266b), c = new T.Color();
    for (let i = 0; i < wp.count; i++) { c.lerpColors(low, high, T.MathUtils.smoothstep(wp.getY(i), -9, 7)); wc.set([c.r, c.g, c.b], i * 3); }
    wall.geometry.setAttribute("color", new T.BufferAttribute(wc, 3));
    set.add(put(wall, 0, 5, -9));
    const fold = new T.PlaneGeometry(9, 15, 150, 1), fp = fold.attributes.position!;
    for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.pow(Math.abs(Math.sin(fp.getX(i) * 2.6)), 0.7) * 0.55);
    fold.computeVertexNormals();
    const cloth = toy(0x2f4cc0, { rim: 0 }); cloth.side = T.DoubleSide;
    const edge = p.tall ? p.pods.b.at[0] + 2.9 : p.pods.b.at[0] + 5.4;
    for (const s of [-1, 1]) { const m = new T.Mesh(fold, cloth); m.receiveShadow = true; set.add(put(m, s * edge, 5.4, -4.4)); }
    // The stage: a big drum with a white lip and lights round it.
    const r = p.tall ? Math.max(4.6, p.pods.b.at[0] * 2.6) : p.pods.b.at[0] + 3.4, flatten = mode === "talk" ? 3.3 / (r + 0.75) : p.tall ? 0.8 : 0.52, back = mode === "talk" ? -0.6 : 0.3;
    const drum = (rad: number, h: number, color: number, y: number, line: "thick" | "none" = "thick") => { const m = part(new T.CylinderGeometry(rad, rad, h, 96), color, { line, cast: false, rim: 0 }); m.scale.z = flatten; return put(m, 0, y, back); };
    set.add(drum(r, 0.5, 0x3d5fe0, -0.25), drum(r + 0.16, 0.16, WHITE, -0.1), drum(r + 0.75, 0.6, 0x2b46b4, -0.75));
    for (const [k, col] of [[0.8, 0x4a6ef0], [0.62, 0x3d5fe0], [0.34, 0x4a6ef0]] as const) { const m = new T.Mesh(new T.CircleGeometry(r * k, 72), toy(col, { rim: 0 })); m.receiveShadow = true; m.rotation.x = -Math.PI / 2; m.scale.y = flatten; set.add(put(m, 0, 0.004 + (1 - k) * 0.01, back)); }
    const row = (spots: V3[], size: number) => {
      const m = new T.InstancedMesh(ball(size, 12), new T.MeshBasicMaterial({ color: 0xffffff }), spots.length), o = new T.Object3D();
      spots.forEach(([x, y, z], i) => { o.position.set(x, y, z); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, new T.Color(0xfff3d6)); });
      bulbs.push(m); set.add(m);
    };
    row(Array.from({ length: 46 }, (_, i) => { const a = (i / 45) * Math.PI; return [Math.cos(a) * (r + 0.76), -0.72, back + Math.sin(a) * (r + 0.76) * flatten] as V3; }), 0.085);
    // The big screen, with bulbs round the frame.
    const { at, w, h } = p.screen;
    const frame = new T.Group();
    frame.add(put(part(box(w + 0.62, h + 0.62, 0.5, 0.24), 0x6f8cff, { rim: 0.2 }), 0, 0, -0.2), put(part(box(w, h, 0.3, 0.2), DEEPER, { line: "thin", rim: 0 }), 0, 0, 0.02));
    // Rays on the screen, coming out from behind the host.
    const cy = p.cloud[mode === "talk" ? "talk" : "ask"].at[1] - at[1] - (p.tall ? -0.4 : 0.1);
    const rm = new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { halfSize: { value: new T.Vector2(w / 2 - 0.12, h / 2 - 0.12) }, mid: { value: new T.Vector2(0, cy) }, spin: { value: 0 }, c: { value: new T.Color(0x3f63ea) } },
      vertexShader: `varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec2 halfSize; uniform vec2 mid; uniform float spin; uniform vec3 c; varying vec2 q; void main() {
        vec2 d = abs(q) - halfSize + 0.14; if (length(max(d, 0.0)) > 0.14) discard;
        vec2 v = q - mid; float a = atan(v.y, v.x) + spin; float w = fwidth(a * 20.0 / 6.28318);
        float s = abs(fract(a * 20.0 / 6.28318) - 0.5) - 0.25; float m = smoothstep(-w, w, s);
        gl_FragColor = vec4(c, m * smoothstep(7.5, 1.0, length(v)) * 0.75);
      #include <colorspace_fragment>
      }`,
    });
    raysMat = rm;
    frame.add(put(new T.Mesh(new T.PlaneGeometry(w, h), rm), 0, 0, 0.185));
    set.add(put(frame, ...at));
    const round: V3[] = [], bx = w / 2 + 0.16, by = h / 2 + 0.16, nx = Math.round(bx * 2 / 0.62), ny = Math.round(by * 2 / 0.62);
    for (let i = 0; i < nx; i++) round.push([-bx + (i / nx) * bx * 2, by, 0.1]);
    for (let i = 0; i < ny; i++) round.push([bx, by - (i / ny) * by * 2, 0.1]);
    for (let i = 0; i < nx; i++) round.push([bx - (i / nx) * bx * 2, -by, 0.1]);
    for (let i = 0; i < ny; i++) round.push([-bx, -by + (i / ny) * by * 2, 0.1]);
    row(round.map(([x, y, z]) => [at[0] + x, at[1] + y, at[2] + z]), 0.095);
    // An arch of each side's colour behind each contestant.
    for (const s of ["a", "b"] as const) {
      const { at: q, size } = p.pods[s], col = s === "a" ? CORAL : SKY;
      const arch = new T.Group(), R = p.tall ? 1.32 : 2;
      for (const [k, tube, cc] of [[1, 0.2, col], [0.74, 0.13, WHITE]] as const) {
        arch.add(put(part(new T.TorusGeometry(R * k, tube, 18, 64, Math.PI), cc, { line: "thick" }), 0, 2.7, 0));
        for (const e of [-1, 1]) arch.add(put(part(new T.CylinderGeometry(tube, tube, 2.7, 20), cc), e * R * k, 1.35, 0));
      }
      arch.scale.setScalar(size); arch.rotation.y = p.pods[s].yaw * 0.6;
      set.add(put(arch, q[0] * (p.tall ? 1.02 : 1.04), 0, -1.55));
    }
    // Lamps up in the roof, and their beams.
    const cone = new T.CylinderGeometry(0.16, 1.75, 15, 40, 1, true); cone.translate(0, -7.5, 0);
    const spread = p.tall ? 4 : p.pods.b.at[0] + 2.2;
    [-1, -0.62, -0.3, 0.3, 0.62, 1].forEach((f, i) => {
      const pivot = new T.Group(), mat = beamShader(i === 0 ? 0xffb3a4 : i === 5 ? 0xb4e2ff : 0xdfe7ff);
      const b = new T.Mesh(cone, mat); b.renderOrder = 6; pivot.add(b);
      set.add(put(pivot, f * spread, p.tall ? 11.4 : 9.4, -1.2)); beams.push({ pivot, mat, side: Math.sign(f), i });
    });
    if (audience) scene.remove(audience.group);
    audience = new Audience(p, mode === "talk");
    scene.add(set, audience.group);
    for (const [who, s] of [[mo, "a"], [ellie, "b"]] as const) { who.group.position.set(...p.pods[s].at); who.group.rotation.y = p.pods[s].yaw; who.group.scale.setScalar(p.pods[s].size); }
  }
  let raysMat: T.ShaderMaterial;

  /* the proof: a board on two wires */
  const board = new T.Group(), swing = new T.Group(); swing.add(board); scene.add(swing);
  let boardFor = "";
  const WIRE = 9;
  function hang() {
    const id = `${p.page.w}x${p.page.h}`;
    if (id === boardFor) return;
    boardFor = id; board.clear();
    const { w, h } = p.page;
    board.add(part(box(w + 0.16, h + 0.16, 0.2, 0.09), WHITE, { rim: 0 }));
    for (const s of [-1, 1]) {
      board.add(put(part(box(0.34, 0.3, 0.34, 0.08), INK, { line: "none" }), s * w * 0.36, h / 2 + 0.1, 0));
      board.add(put(new T.Mesh(new T.CylinderGeometry(0.035, 0.035, WIRE + 2, 8), flat(INK)), s * w * 0.36, h / 2 + 0.2 + (WIRE + 2) / 2, 0));
    }
  }

  /* confetti, and what comes off the gunge when it lands */
  const BITS = 150, BLOBS = 34, o = new T.Object3D();
  const bits = new T.InstancedMesh(box(0.17, 0.11, 0.03, 0.012), toy(WHITE, { glow: 0.1 }), BITS), bit = Array.from({ length: BITS }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, s: Math.random() * 9 }));
  bits.frustumCulled = false; bits.castShadow = false;
  bit.forEach((_, i) => bits.setColorAt(i, new T.Color([CORAL, WHITE, 0xffa593, CORAL, 0xffd5cc][i % 5]!)));
  const blobs = new T.InstancedMesh(ball(0.15, 12), toy(GUNGE, { rim: 0.9, glow: 0.1 }), BLOBS), rimmed = new T.InstancedMesh(blobs.geometry, inkLine(2.4), BLOBS), blob = Array.from({ length: BLOBS }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, s: 1 }));
  rimmed.instanceMatrix = blobs.instanceMatrix; rimmed.frustumCulled = blobs.frustumCulled = false; blobs.add(rimmed); blobs.visible = bits.visible = false;
  scene.add(bits, blobs);
  function splat(side: Side) {
    const { at: [x, , z], size } = p.pods[side], top = (side === "a" ? mo : ellie).headTop * size;
    for (const [i, b] of blob.entries()) { const a = (i / BLOBS) * Math.PI * 2, f = 1.2 + Math.random() * 3.4; Object.assign(b, { x, y: top - 0.2, z: z + 0.3, vx: Math.cos(a) * f, vy: 2 + Math.random() * 5, vz: Math.sin(a) * f * 0.7 + 0.8, s: 0.55 + Math.random() * 1.1 }); }
    blobs.visible = true;
    sfx.splat();
  }
  mo.gunge.landed = () => splat("a"); ellie.gunge.landed = () => splat("b");
  function pop(side: Side) {
    const [x, , z] = p.pods[side].at, s = p.pods[side].size, shades = side === "a" ? [CORAL, WHITE, 0xffa593, CORAL, 0xffd5cc] : [SKY, WHITE, 0xb4e2ff, SKY, 0xe3f4ff];
    bit.forEach((_, i) => bits.setColorAt(i, new T.Color(shades[i % 5]!))); bits.instanceColor!.needsUpdate = true;
    for (const [i, b] of bit.entries()) { const l = i % 2 ? 1 : -1, a = Math.random(); Object.assign(b, { x: x + l * 1.7 * s, y: 0.6, z: z + 0.6, vx: -l * (0.4 + a * 2.6), vy: 8.5 + Math.random() * 6, vz: 0.4 + Math.random() * 2.6 }); }
    bits.visible = true;
  }

  /* running order */
  let cue: Cue = { beat: mode === "talk" ? "talk" : "ask", talker: null, hostTalking: false, hostLook: null, guests: [] };
  let since = 0, t = 0, row = 0, dim = 0, spotOn = 0;
  const pointer = { x: 0, y: 0, at: -9 };
  const cam = { pos: new T.Vector3(), look: new T.Vector3(), tan: 0.25, set: false };
  const aim = new T.Vector3();
  const drop = { y: 1, v: 0, a: 0, w: 0 };
  let answer: Side = "a";

  const shotNow = (): Shot => {
    if (cue.beat !== "talk") return p.shots[cue.beat];
    return cue.done ? p.shots.talk : cue.talker === "b" ? p.shots.talkB : p.shots.talkA;
  };
  function step(dt: number) {
    t += dt; since += dt;
    const { beat } = cue, s = shotNow(), hard = still || !cam.set, rate = beat === "ask" ? 2.4 : beat === "talk" ? 3 : 4.2;
    const drift = still ? 0 : 1, easy = beat === "ask" || beat === "talk" || beat === "vote" || beat === "party", hot = beat === "verdict" || beat === "rest";
    const px = drift * (t - pointer.at < 6 ? pointer.x : 0), py = drift * (t - pointer.at < 6 ? pointer.y : 0);
    const goal = { x: s.pos[0] + px * 0.42, y: s.pos[1] + py * 0.22, z: s.pos[2] };
    // It comes to a full stop, so the words and buttons hold still to be read and pressed.
    const glide = (from: number, to: number) => (hard || Math.abs(to - from) < 0.0015 ? to : ease(from, to, rate, dt));
    (["x", "y", "z"] as const).forEach((k, i) => { cam.pos[k] = glide(cam.pos[k], goal[k]); cam.look[k] = glide(cam.look[k], s.look[i]!); });
    cam.tan = glide(cam.tan, s.tan);
    cam.set = true;
    camera.position.copy(cam.pos); camera.lookAt(cam.look);
    camera.fov = T.MathUtils.radToDeg(Math.atan(cam.tan)) * 2; camera.updateProjectionMatrix();
    pixel.value = (2 * cam.tan) / H;

    // House lights: down for the suspense, up for the answer.
    dim = ease(dim, beat === "lock" ? 1 : beat === "page" ? 0.85 : beat === "rest" ? 0.6 : beat === "wrong" ? 0.4 : beat === "verdict" ? 0.3 : beat === "proof" ? 0.28 : 0, still ? 1e4 : 7, dt);
    sky.intensity = 1.7 - dim * 1.15; key.intensity = 2.15 - dim * 1.75;
    spotOn = ease(spotOn, easy ? 0 : beat === "proof" ? 1.1 : beat === "verdict" ? 2 : beat === "rest" ? 0.8 : 2.6, still ? 1e4 : 9, dt); spot.intensity = spotOn;
    const target = beat === "right" ? mo : beat === "wrong" ? ellie : hot && cue.winner ? (cue.winner === "a" ? mo : ellie) : null;
    aim.set(target ? target.group.position.x : beat === "proof" ? p.page.at[0] : p.cloud.lock.at[0], target ? 2.2 : beat === "proof" ? p.page.at[1] : p.cloud.lock.at[1], 0.6);
    spot.target.position.lerp(aim, still ? 1 : 1 - Math.exp(-10 * dt)); spot.position.x = spot.target.position.x * 0.5; spot.angle = p.tall ? 0.16 : 0.2;
    (scene.background as T.Color).setHex(0x223a98);

    // Who's saying what.
    if (beat === "ask" && !still) { row -= dt; if (row < 0) { row = 1.5 + Math.random() * 1.1; yap = yap === "a" ? "b" : "a"; } }
    const speaking: Side | null = beat === "talk" ? (cue.done ? null : cue.talker) : beat === "ask" ? (still ? "a" : cue.hostTalking && !still ? null : yap) : null;
    const act = (me: Side): Act => cue.gunge?.includes(me) ? "gunged" : hot ? (cue.winner === me ? "win" : cue.winner ? "lose" : "wait") : beat === "party" ? "win" : beat === "vote" ? "idle" : beat === "lock" || beat === "page" ? "freeze" : beat === "right" || beat === "proof" ? (me === "a" ? "win" : "lose") : beat === "wrong" ? (me === "b" ? "lose" : "win") : speaking === me ? "talk" : speaking ? "listen" : beat === "talk" ? (me === "a" ? "wait" : "freeze") : "idle";
    const you: [number, number] = [px * 0.8, py * 0.7];
    for (const [who, me] of [[mo, "a"], [ellie, "b"]] as const) {
      const over = me === "a" ? 0.85 : -0.85, a = act(me);
      const gaze: [number, number] = a === "freeze" ? [over, 0.6] : a === "talk" ? [over * 0.75 + px * 0.2, 0.05] : a === "listen" ? [over, 0.15] : a === "gunged" ? [px * 0.5, since < 0.4 ? 0.9 : 0] : a === "lose" ? [over * 0.2, -0.5] : a === "win" ? [over * 0.35, 0.2] : beat === "talk" ? [0, 0] : [you[0], you[1]];
      who.update(t, dt, { act: a, gaze, still, lit: beat === "lock" ? (mode === "home" && me === answer ? 1 : 0) : a === "win" && beat !== "wrong" ? 1 : a === "talk" && beat === "talk" ? 0.9 : 0, since });
    }
    const spotFor = p.cloud[cue.hostAway ? "rest" : beat];
    const look: LookName = cue.hostLook ?? (beat === "lock" ? "looking" : beat === "right" ? "cross" : beat === "wrong" ? "pleased" : "smug");
    const to = speaking === "a" ? -0.8 : speaking === "b" ? 0.8 : 0;
    const beside: [number, number] = beat === "proof" ? [p.tall ? -0.2 : -0.7, -0.1] : beat === "right" ? [-0.8, -0.2] : beat === "wrong" ? [0, -0.8] : beat === "talk" ? [to, -0.35] : beat === "verdict" && cue.gunge ? [cue.gunge === "a" ? -0.8 : cue.gunge === "b" ? 0.8 : 0, -0.6] : pointer.at > t - 6 ? you : [to * 0.7, -0.15];
    host.update(t, dt, { at: beat === "talk" && speaking && !p.tall ? [spotFor.at[0] + (speaking === "a" ? 0.55 : -0.55), spotFor.at[1], spotFor.at[2]] : spotFor.at, size: spotFor.size, look, talking: cue.hostTalking, gaze: beside, scan: beat === "lock" || beat === "page", still, laugh: Boolean(cue.gunge) && since > 0.4 && since < 4 });
    audience.update(t, dt, { mood: beat === "lock" || beat === "page" ? "hush" : beat === "right" || beat === "party" || (beat === "verdict" && cue.winner) ? "cheer" : beat === "wrong" || beat === "verdict" ? "laugh" : beat === "proof" && since < 2.5 ? "cheer" : "chat", lean: beat === "right" || beat === "wrong" || beat === "proof" ? "a" : hot ? cue.winner ?? null : beat === "talk" ? speaking : null, still });

    // Bulbs chase, beams sweep, rays turn.
    const c = new T.Color();
    bulbs.forEach((m) => {
      for (let i = 0; i < m.count; i++) { const on = still ? 1 : beat === "lock" || beat === "page" ? 0.16 : (Math.floor(t * (beat === "right" || beat === "verdict" || beat === "party" ? 14 : 5)) + i) % 3 === 0 ? 1 : 0.46; m.setColorAt(i, c.setRGB(on, on * 0.94, on * 0.8 + 0.03)); }
      m.instanceColor!.needsUpdate = true;
    });
    raysMat.uniforms.spin!.value = still ? 0.08 : t * 0.045;
    for (const b of beams) {
      const swingIt = still ? 0 : Math.sin(t * (easy ? 0.5 : 1.7) + b.i * 1.3);
      const tx = easy ? b.side * -0.16 + swingIt * 0.2 : Math.atan2(spot.target.position.x - b.pivot.position.x, b.pivot.position.y - 1.5);
      b.pivot.rotation.z = ease(b.pivot.rotation.z, tx, still ? 1e4 : 6, dt); b.pivot.rotation.x = 0.05;
      b.mat.uniforms.k!.value = ease(b.mat.uniforms.k!.value as number, beat === "lock" ? 0.34 : easy ? 0.17 : 0.26, 6, dt);
    }

    // The proof comes down on its wires, overshoots, and swings.
    const down = beat === "proof";
    if (still) Object.assign(drop, { y: down ? 0 : 1, v: 0, a: 0, w: 0 });
    else {
      const n = 2, d = dt / n;
      for (let i = 0; i < n; i++) {
        drop.v += ((down ? 0 : 1) - drop.y) * 46 * d - drop.v * 7.6 * d; drop.y += drop.v * d;
        drop.w += (-drop.a * 20 - drop.w * 2.3) * d; drop.a += drop.w * d;
      }
      if (down && Math.abs(drop.a) + Math.abs(drop.w) + Math.abs(drop.y) + Math.abs(drop.v) < 0.004) Object.assign(drop, { y: 0, v: 0, a: 0, w: 0 });
    }
    swing.visible = drop.y < 0.98;
    const { at, yaw } = p.page;
    swing.position.set(at[0], at[1] + WIRE + drop.y * 9, at[2]); board.position.y = -WIRE; swing.rotation.set(drop.a * 0.35, yaw + drop.a * 0.25, drop.a * 0.16);

    if (bits.visible) {
      let live = 0;
      bit.forEach((b, i) => {
        b.vy -= 11 * dt; const drag = Math.exp(-1.1 * dt); b.vx *= drag; b.vz *= drag; if (b.vy < -1.9) b.vy = -1.9;
        b.x += (b.vx + Math.sin(t * 3 + b.s) * 0.4) * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        if (b.y > -3) live++;
        o.position.set(b.x, b.y, b.z); o.rotation.set(t * 5 + b.s, t * 3 + b.s, b.s); o.scale.setScalar(1); o.updateMatrix(); bits.setMatrixAt(i, o.matrix);
      });
      bits.instanceMatrix.needsUpdate = true; bits.visible = live > 0;
    }
    if (blobs.visible) {
      let live = 0;
      blob.forEach((b, i) => {
        b.vy -= 15 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        if (b.y > -3) live++;
        o.position.set(b.x, b.y, b.z); o.rotation.set(0, 0, 0); o.scale.set(b.s, b.s * (1 + Math.min(0.8, Math.abs(b.vy) * 0.06)), b.s); o.updateMatrix(); blobs.setMatrixAt(i, o.matrix);
      });
      blobs.instanceMatrix.needsUpdate = true; blobs.visible = live > 0;
    }
  }
  let yap: Side = "a";

  /* the page's own words and buttons, carried along with the camera */
  const tmp = new T.Vector3();
  function pinPage() {
    let page: V3[] | null = null;
    if (swing.visible) {
      const { w, h } = p.page;
      swing.updateMatrixWorld(true);
      page = ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).map(([x, y]) => tmp.set((x * w) / 2, (y * h) / 2, 0.105).applyMatrix4(board.matrixWorld).toArray() as V3);
    }
    arrange(slots, {
      W, H, p, mode, beat: cue.beat, shot: { pos: cam.pos.toArray() as V3, look: cam.look.toArray() as V3, tan: cam.tan },
      host: { at: host.group.position.toArray() as V3, size: host.group.scale.x }, page,
      yap: !still && !cue.hostTalking ? yap : null, names: audience.nameSpots(),
    });
  }

  function draw(dt: number) { step(dt); pinPage(); gl.render(scene, camera); }
  function resize() {
    const r = canvas.parentElement!.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const w = Math.round(r.width), h = Math.round(r.height);
    if (w === W && h === H) return;
    const before = JSON.stringify([p.tall, p.pods, p.screen]), first = W === 1;
    W = w; H = h; p = plan(W, H, mode);
    if (first || JSON.stringify([p.tall, p.pods, p.screen]) !== before) { build(); audience.seat(cue.guests, still ? -9 : t); }
    hang(); cam.set = false;
    gl.setPixelRatio(ratio); gl.setSize(W, H, false); camera.aspect = W / H;
    draw(0);
  }

  /* the clock: stops when nobody's looking, and turns the detail down if the computer is struggling */
  let raf = 0, last = 0, on = false, slow = 0, count = 0, clock = 0, fps = 60, crawl = 0;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000), real = now - last; last = now;
    draw(dt);
    if (real < 200) { clock += real; count++; }
    if (clock > 1000) {
      fps = (count * 1000) / clock; clock = count = 0;
      crawl = fps < 18 ? crawl + 1 : 0;
      if (crawl >= 3) { onSlow(); return; } // a still picture beats a slideshow
      slow = fps < 48 ? slow + 1 : 0;
      if (slow >= 2 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); gl.setPixelRatio(ratio); gl.setSize(W, H, false); slow = 0; }
      else if (slow >= 3 && key.shadow.mapSize.x > 1024) { key.shadow.mapSize.set(1024, 1024); key.shadow.map?.dispose(); key.shadow.map = null; slow = 0; }
    }
  };
  resize();
  return {
    cue(c) {
      const fresh = c.beat !== cue.beat || c.talker !== cue.talker;
      if (c.beat !== cue.beat) {
        if (c.beat === "right" && !still) pop("a");
        if ((c.beat === "verdict" || (c.beat === "rest" && cue.beat !== "verdict" && cue.beat !== "page")) && c.winner && !still) pop(c.winner);
        if (c.beat === "proof") { drop.a = 0; drop.w = 1.9; }
        if (c.beat === "ask") row = 2;
      }
      cue = c;
      if (c.names && named !== `${c.names.a}|${c.names.b}`) { named = `${c.names.a}|${c.names.b}`; const n = c.names; void document.fonts.load('40px "Bagel Fat One"').then(() => { mo.label(n.a); ellie.label(n.b); if (still) draw(0.016); }); }
      if (fresh) since = 0;
      audience.seat(c.guests, t);
      if (still) draw(0.016);
    },
    look(x, y) { pointer.x = x; pointer.y = y; pointer.at = t; },
    resize,
    run(want) { if (still || want === on) return; on = want; if (on) { last = performance.now(); raf = requestAnimationFrame(tick); } else cancelAnimationFrame(raf); },
    buzz(s) { answer = s; (s === "a" ? mo : ellie).buzz(); },
    stats: () => ({ fps, ratio, calls: gl.info.render.calls, triangles: gl.info.render.triangles }),
    dispose() {
      cancelAnimationFrame(raf); on = false;
      scene.traverse((x) => { if (x instanceof T.Mesh) { x.geometry.dispose(); for (const m of [x.material].flat()) (m as T.Material).dispose(); } });
      gl.dispose();
    },
  };
}
const DEEPER = 0x1a2d80;
