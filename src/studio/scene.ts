/** The doorstep: outside, the hall, who's at the door, and the camera. Loaded after the page is already usable. */
import * as T from "three";
import type { Ending, Mood, Who } from "../../shared/game";
import type { GuestLook } from "../../shared/guest";
import { coming } from "./coming";
import { Person, type Now } from "./cast";
import { GUNGE, Gunge } from "./gunge";
import { hall } from "./hall";
import { faceAt, gnomeAt, MOUTH, plan, roomFor, type Plan } from "./layout";
import { lens } from "./lens";
import { Partner } from "./partner";
import { sfx } from "./sfx";
import { street, type Lights } from "./street";
import { blob, box, CORAL, ease, flat, INK, pixel, put, shadowsWork, SKY, toy, WHITE, YELLOW } from "./toys";

/** All a phone's ever told about how a guest looks. Without `made`, or once it's 6, they're finished and they knock. */
export type Seen = { look?: GuestLook; they?: "he" | "she" | "they"; /** How many of STEPS have landed. */ made?: number };
export type Cue = { person: Who; /** When that's "guest". */ guest?: Seen; open: boolean; mood: Mood; talking: boolean; listening: boolean; /** Working out what to say. */ thinking?: boolean; suspicion: number; partner: number; ending: Ending | null; /** They've got the paper up. */ reading?: boolean; /** What they've turned up with: see props.ts. */ tonight?: string | null };
export type Doorstep = { cue: (c: Cue) => void; look: (x: number, y: number) => void; resize: () => void; run: (on: boolean) => void; dispose: () => void; stats: () => { fps: number; ratio: number; calls: number; triangles: number } };
/** How long they stare before the gunge comes, in seconds. */
export const STARE = 2.3;
const QUICK = 0.4, WIPE = 0.6; // and in the lesson, where it gets wiped off again
/** And how long after you're caught before the door meets its frame. */
export const SLAM = 2.45;
/** How long the page takes to swap its still picture for this one, in seconds. Door.tsx and door.css go by it too. */
export const FADE = 0.4;
const LOUD = 9; // raps, so his first three goes
const PUSH = 0.24; // how long the door takes to get there

/** No graphics chip: the processor would have to draw every dot, at about eight pictures a second. */
function byHand() {
  const g = document.createElement("canvas").getContext("webgl2");
  if (!g) return true;
  const info = g.getExtension("WEBGL_debug_renderer_info"), name = String(info ? g.getParameter(info.UNMASKED_RENDERER_WEBGL) : "");
  g.getExtension("WEBGL_lose_context")?.loseContext();
  return /swiftshader|llvmpipe|software|basic render/i.test(name);
}

export function createDoorstep(canvas: HTMLCanvasElement, first: Cue, still: boolean, onFace: (x: number, y: number) => void, onSlow: () => void, onShown: () => void): Doorstep {
  if (byHand()) throw new Error("no graphics chip");
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", stencil: false });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.NoToneMapping;
  const { work: shadows, spare } = shadowsWork(gl); gl.shadowMap.enabled = shadows;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.5, 130);
  scene.background = new T.Color(0x2742a6);

  // Warm light from your hall on the front of them, blue dusk on everything else.
  const sky = new T.HemisphereLight(0xcdd8ff, 0x5a5fc0, 1.75), key = new T.DirectionalLight(0xffeed2, 2.1);
  key.position.set(-5, 11, 13); key.target.position.set(0, 1.5, 0); key.castShadow = true;
  const shade = matchMedia("(pointer: coarse)").matches ? 1024 : 2048;
  key.shadow.mapSize.set(shade, shade); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.035;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -4, near: 4, far: 30 });
  scene.add(sky, key, key.target);

  let W = 1, H = 1, room = { left: 0, right: 0, up: 0, lean: 1, across: 2 }, ratio = Math.min(devicePixelRatio || 1, 1.75), p: Plan = plan(390, 844), shape = "";
  // What the frosted glass sees: the same view, very small.
  const blur = new T.WebGLRenderTarget(64, 64, { type: T.HalfFloatType });
  let out: ReturnType<typeof street> | null = null, inside: ReturnType<typeof hall> | null = null, lights: Lights[] = [];
  const same = (a?: Seen, b?: Seen) => a?.look === b?.look || JSON.stringify(a?.look) === JSON.stringify(b?.look), someone = (c: Cue) => new Person(c.person, c.guest);
  let who = someone(first); who.bring(first.tonight ?? null);
  const partner = new Partner(), gunge = new Gunge();
  scene.add(who.group, partner.group, gunge.mesh);
  // No real shadows on this phone? A soft patch on the snow by them, and one by the gnome.
  const patches = shadows ? null : [blob(4.6, 3), blob(2.6, 1.1)] as const;
  if (patches) scene.add(...patches);

  const bin = (g: T.Object3D) => g.traverse((o) => { if (o instanceof T.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat() as T.Material[]) { (m as T.MeshToonMaterial).map?.dispose(); m.dispose(); } } });
  function build() {
    for (const s of [out?.set, inside?.set]) if (s) { scene.remove(s); bin(s); }
    out = street(p); inside = hall(p, blur.texture, cue.person); lights = [...out.lights, ...inside.lights];
    scene.add(out.set, inside.set); flashed = -1;
  }

  /* somebody looking through the letterbox */
  const peeper = new T.Group(), hatch = new T.Mesh(new T.PlaneGeometry(1, 0.26), flat(INK)), peeping = [-0.17, 0.17].map((x) => {
    const eye = new T.Group(), dot = put(new T.Mesh(new T.CircleGeometry(0.062, 18), flat(INK)), 0, 0, 0.012); eye.add(new T.Mesh(new T.CircleGeometry(0.135, 26), flat(WHITE)), dot);
    peeper.add(put(eye, x, 0, 0.012)); return { eye, dot };
  });
  peeper.add(hatch); peeper.visible = false; scene.add(peeper);
  let eyeX = 0, flashed = -1;
  function peep(open: number, gx: number, dt: number) {
    peeper.visible = open > 0.02;
    if (!peeper.visible) return;
    eyeX = ease(eyeX, gx, 13, dt); const k = inside!.slot(peeper.position); hatch.scale.x = p.tall ? 0.74 : 1.0;
    const blink = t % 1.9 < 0.13 ? 0.12 : 1; peeper.scale.set(k, k * (0.3 + open * 0.7), k);
    for (const { eye, dot } of peeping) { eye.scale.y = open * blink * 0.86; dot.position.x = eyeX * 0.062; }
  }

  /* confetti */
  const BITS = 130, o = new T.Object3D(), bits = new T.InstancedMesh(box(0.15, 0.1, 0.03, 0.012), toy(WHITE, { glow: 0.1 }), BITS), bit = Array.from({ length: BITS }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, s: Math.random() * 9 }));
  bits.frustumCulled = false; bits.visible = false; scene.add(bits);
  bit.forEach((_, i) => bits.setColorAt(i, new T.Color([CORAL, WHITE, YELLOW, SKY, GUNGE][i % 5]!)));
  function pop() {
    const half = p.tall ? 1.5 : 2.6;
    for (const [i, b] of bit.entries()) {
      const s = i % 2 ? 1 : -1, a = Math.random();
      if (still) Object.assign(b, { x: (a * 2 - 1) * half * 1.2, y: 1 + ((i * 0.618) % 1) * 4.6, z: 1.1 - Math.random() * 3.4, vx: 0, vy: 0, vz: 0 });
      else Object.assign(b, { x: s * half, y: 0.2, z: 0.4 + Math.random() * 0.8, vx: -s * (0.3 + a * 2.6), vy: 7.5 + Math.random() * 5.5, vz: -0.6 + Math.random() * 1.6 });
    }
    bits.visible = true; flutter(0);
  }
  function flutter(dt: number) {
    let up = 0;
    bit.forEach((b, i) => {
      if (!still) { b.vy = Math.max(-1.5, b.vy - 10 * dt); const drag = Math.exp(-1.1 * dt); b.vx *= drag; b.vz *= drag; b.x += (b.vx + Math.sin(t * 3 + b.s) * 0.4) * dt; b.y += b.vy * dt; b.z += b.vz * dt; }
      if (b.y > -2) up++;
      o.position.set(b.x, b.y, b.z); o.rotation.set((still ? 0 : t * 5) + b.s, (still ? 0 : t * 3) + b.s, b.s); o.updateMatrix(); bits.setMatrixAt(i, o.matrix);
    });
    bits.instanceMatrix.needsUpdate = true; bits.visible = up > 0;
  }

  /* running order */
  let cue = first, t = 0, since = 99, opened = first.open ? 99 : 0, hinge = first.open ? 1 : 0, spin = 0, raps = 0, heard = 0, rap = 0, landed = false, relief = 99, slammed = false, cut = 0, gloom = 0, foot = 0, squeaked = first.partner > 0.05;
  // Nothing moves until the first pictures have really been drawn, and the page has faded them in over the still one.
  let shown = false, drawn = 0, held = FADE;
  const show = () => { if (!shown && !gone) { shown = true; onShown(); } };
  const pointer = { x: 0, y: 0, at: -9 }, cam = { pos: new T.Vector3(), look: new T.Vector3(), tan: 0.3, set: false }, at = new T.Vector3();
  let faceX = -1, faceY = -1;
  let wiping = 1;
  const glow = new T.Color();
  // Filled in again every frame.
  const now: Now = { mood: "warm", suspicion: 0, talking: false, listening: false, ending: null, since: 0, closed: true, still, pointer: [0, 0], partner: 0, reading: false, made: 9, room, relief: 99, gone: -1 };
  const walk = { partner: 0, rush: false, ending: null as Ending | null, since: 0, open: false, still };

  function step(dt: number) {
    t += dt; since += dt; opened += dt; relief += dt;
    const { ending } = cue, caught = ending === "caught", placed = cam.set, gone = caught ? since - SLAM : -1, bang = gone >= 0;
    const closed = !cue.open, shut = closed || bang, s = shut ? p.shut : p.open;
    if (bang && !slammed) { slammed = true; if (!still) sfx.slam(); }
    // He knocks whenever he gets round to it. You always hear it, but it's softer once you've had the idea.
    if (closed && !still && who.move.raps !== raps) { raps = who.move.raps; rap = 1; sfx.knock(heard++ < LOUD ? 1 : 0.5); dispatchEvent(new CustomEvent("knock", { detail: { rap: who.move.rap } })); } // the page joins in
    rap = Math.max(0, rap - dt * 8);
    // The door swings back and bounces off the wall.
    if (still) hinge = shut ? 0 : 1;
    else if (caught && !closed && since > SLAM - PUSH) { hinge = bang ? 0 : 1 - ((since - SLAM + PUSH) / PUSH) ** 2; spin = 0; }
    else if (shut) { hinge = ease(hinge, 0, 7, dt); spin = 0; }
    else if (hinge < 1 || Math.abs(spin) > 0.01) { spin += (1 - hinge) * 13 * dt - spin * 2.6 * dt; hinge += spin * dt; if (hinge > 1) { hinge = 1; spin *= -0.28; } }
    inside!.swing(hinge, still ? 0 : bang ? Math.exp(-gone * 6) * Math.sin(gone * 60) * 2.5 : rap * Math.sin(t * 70));
    if (inside!.frame) inside!.frame.rotation.z = -0.05 - (bang ? 0.2 + (still ? 0 : Math.exp(-gone * 2.2) * Math.sin(gone * 13) * 0.3) : 0); // knocked skew-whiff
    // The light goes out of the evening.
    gloom = ease(gloom, caught && !bang ? 1 : 0, still ? 1e4 : bang ? 9 : 3.2, dt); key.intensity = 2.1 - gloom * 1.35; sky.intensity = 1.75 - gloom * 0.85; out!.sky.color.setScalar(1 - gloom * 0.62);

    // The camera comes to a full stop, so the words and buttons hold still to be read and pressed.
    const hard = still || !cam.set, px = still || t - pointer.at > 6 ? 0 : pointer.x, py = still || t - pointer.at > 6 ? 0 : pointer.y;
    const stare = coming.quick ? QUICK : STARE;
    const near = ending === "wrong" ? (still ? 0.13 : 0.13 * Math.min(1, since / stare)) : caught && !shut ? 0.12 * Math.min(1, since / 1.2) : ending === "right" ? -0.03 : 0;
    const glide = (from: number, to: number, rate: number) => (hard || Math.abs(to - from) < 0.0008 ? to : ease(from, to, rate, dt)), rate = bang ? 16 : opened < 2 && !shut ? 3.4 : 4;
    const want = [s.pos[0] + px * (shut ? 0.3 : 0.16), s.pos[1] + py * 0.08, s.pos[2]] as const;
    (["x", "y", "z"] as const).forEach((k, i) => { cam.pos[k] = glide(cam.pos[k], want[i]!, rate); cam.look[k] = glide(cam.look[k], s.look[i]!, rate); });
    cam.tan = glide(cam.tan, s.tan * (1 - near), 5); cam.set = true;
    camera.position.copy(cam.pos); camera.lookAt(cam.look);
    if (bang && !still && gone < 0.9) { const k = Math.exp(-gone * 5.5); camera.position.x += Math.sin(gone * 83) * 0.16 * k; camera.position.y += Math.cos(gone * 71) * 0.2 * k; camera.rotation.z += Math.sin(gone * 57) * 0.028 * k; } camera.fov = T.MathUtils.radToDeg(Math.atan(cam.tan)) * 2; camera.updateProjectionMatrix();
    pixel.value = (2 * cam.tan) / H;

    // Behind the glass they're right up against it. When it opens they step back.
    const toGlass = closed || (!still && opened < 0.15) ? p.door.z - 1.55 : 0;
    who.group.position.set(p.stand, 0, still || !placed ? toGlass : ease(who.group.position.z, toGlass, 5, dt));
    now.mood = cue.mood; now.suspicion = cue.suspicion; now.partner = cue.partner; now.ending = ending; now.talking = cue.talking && !shut; now.listening = cue.listening && !shut; if (cue.thinking && !now.thinking) now.ponder = (now.ponder ?? 0) + 1; now.thinking = Boolean(cue.thinking) && !shut; now.reading = Boolean(cue.reading) && !shut;
    now.naming = coming.naming; now.made = cue.guest?.made ?? 9; now.since = since; now.closed = closed; now.relief = relief; now.gone = bang ? gone : -1; now.pointer[0] = px; now.pointer[1] = py; now.room = room;
    who.update(t, dt, now); peep(closed && !still && hinge < 0.02 ? who.move.peep : 0, who.move.gx, dt);
    if (patches) patches[0].position.set(p.stand + 1.1 + who.place.x, 0.1, Math.min(-2.3, who.place.z - 2.3 + who.group.position.z));
    walk.partner = caught ? 1 : cue.partner; walk.rush = caught; walk.ending = ending; walk.since = since; walk.open = !shut; partner.update(t, dt, p, walk);
    if (bang && !still && gone < 1.7 && Math.floor((gone * 10) / Math.PI) > foot) { foot++; sfx.stomp(Math.min(0.8, gone * 0.45)); }
    if (!squeaked && partner.z > -30 && !shut) { squeaked = true; sfx.gate(); }
    out!.update(still ? 3 : t, partner.gate);
    const flash = Math.floor(t * 1.6);
    if (still || flash !== flashed) { flashed = flash; lights.forEach(({ mesh, base }, n) => { base.forEach((c, i) => mesh.setColorAt(i, glow.copy(c).multiplyScalar(still || (flash + i + n) % 3 ? 1 : 0.42))); mesh.instanceColor!.needsUpdate = true; }); }
    if (bits.visible) flutter(dt);

    // Where their mouth is, for the page.
    if (shut) at.set(p.stand, MOUTH, p.door.z); else who.mouth.getWorldPosition(at);
    at.project(camera);
    const x = ((at.x + 1) / 2) * W, y = ((1 - at.y) / 2) * H;
    // The page is told where the mouth comes to rest, not where it is this instant, or the bubble would bob about with it.
    const [fx, fy] = faceAt(p, W, H, !shut);
    if (Math.abs(fx - faceX) + Math.abs(fy - faceY) > 1) { faceX = fx; faceY = fy; onFace(fx, fy); }

    at.copy(partner.group.position); at.y += 4.35; at.project(camera); coming.head.x = shut ? 0 : ((at.x + 1) / 2) * W; coming.head.y = ((1 - at.y) / 2) * H;

    wiping = Math.min(1, wiping + dt / WIPE);
    const goo = ending === "wrong" ? since - stare : wiping < 1 ? 5 : -1;
    if (goo > 0.12 && !landed) { landed = true; sfx.splat(); }
    who.fleck(ending === "wrong" && (still || goo > 0.3) ? Math.min(1, still ? 1 : (goo - 0.3) * 0.6) : 0);
    gunge.update(still && ending === "wrong" ? 9 : goo, W, H, [x, y - H * 0.055], still, ending === "wrong" ? 0 : wiping);
  }

  function draw(dt: number) {
    step(dt);
    if (hinge < 0.97) { // the view through the glass
      const peeking = peeper.visible; inside!.set.visible = gunge.mesh.visible = peeper.visible = false;
      const old = pixel.value; pixel.value = old * 1.6;
      gl.setRenderTarget(blur); gl.render(scene, camera); gl.setRenderTarget(null);
      gl.shadowMap.autoUpdate = false; // same shadows, so once is enough
      pixel.value = old; inside!.set.visible = true; peeper.visible = peeking;
      gl.getDrawingBufferSize(inside!.glass.uniforms.size!.value);
    }
    gl.render(scene, camera);
    gl.shadowMap.autoUpdate = true;
    lens.frame?.(canvas);
  }
  function resize() {
    const r = canvas.parentElement!.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
    if (w < 2 || h < 2 || (w === W && h === H)) return;
    W = w; H = h; p = plan(W, H); if (patches) { const [x, z] = gnomeAt(p); patches[1].position.set(x + 0.8, 0.1, z - 0.3); } room = roomFor(p, W, H);
    const now = JSON.stringify([p.door, p.slope, p.tall]);
    if (now !== shape) { shape = now; build(); }
    blur.setSize(Math.max(48, Math.round(W / 5)), Math.max(48, Math.round(H / 5)));
    cam.set = false;
    gl.setPixelRatio(ratio); gl.setSize(W, H, false); camera.aspect = W / H;
    draw(still ? 0.016 : 0);
  }

  /* the clock: stops when nobody's looking, and turns the detail down if the phone is struggling */
  let raf = 0, last = 0, on = false, gone = false, slow = 0, count = 0, clock = 0, fps = 60, crawl = 0;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const real = now - last; last = now;
    // The picture was asked for before `last` was read if starting up took a while, so this can come out less than nothing.
    // Time running backwards once threw him through the door and into the hall.
    const dt = Math.min(0.05, Math.max(0, real / 1000)), wait = held > 0;
    if (shown && wait) held -= dt;
    draw(wait ? 0 : dt);
    if (!shown && ++drawn > 1) show();
    if (real < 200) { clock += real; count++; }
    if (clock > 1000) {
      lens.fps = fps = (count * 1000) / clock; clock = count = 0;
      crawl = fps < 12 ? crawl + 1 : 0;
      // A busy start or a phone saving its battery isn't a reason to stop. First make it cheap to draw, and only then give in.
      if (fps < 24 && ratio > 1) { ratio = 1; gl.setPixelRatio(ratio); gl.setSize(W, H, false); slow = crawl = 0; }
      else if (fps < 24 && key.castShadow) { key.castShadow = false; slow = crawl = 0; }
      else if (crawl >= 8) { onSlow(); return; } // a still picture beats a slideshow
      slow = fps < 48 ? slow + 1 : 0;
      if (slow >= 2 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); gl.setPixelRatio(ratio); gl.setSize(W, H, false); slow = 0; }
      else if (slow >= 3 && key.shadow.mapSize.x > 512) { key.shadow.mapSize.multiplyScalar(0.5); key.shadow.map?.dispose(); key.shadow.map = null; slow = 0; }
    }
  };
  resize();
  // With motion off nothing's redrawn by itself, so do it once the lettering on the props has arrived.
  const sigh = () => { relief = 0; if (still) { clearTimeout(cut); cut = window.setTimeout(() => { if (!gone) { relief = 99; draw(0.016); } }, 1600); } else sfx.phew(); };
  const settle = () => { if (still) void document.fonts.load('40px "Bagel Fat One"').finally(() => setTimeout(() => { if (!gone) { draw(0.016); show(); } }, 30)); };
  settle();
  return {
    cue(c) {
      const was = cue; cue = c;
      const moved = c.person !== who.id;
      if (moved || !same(c.guest, was.guest)) { const { z } = who.group.position; scene.remove(who.group); bin(who.group); who = someone(c); who.group.position.z = z; raps = 0; scene.add(who.group); if (moved) { build(); cam.set = false; } settle(); } // their own hall comes with them
      who.bring(c.tonight ?? null);
      if (!shown && c.open !== was.open) { opened = c.open ? 99 : 0; hinge = c.open ? 1 : 0; cam.set = false; inside!.snap(); } // the still picture has already changed
      else if (c.open !== was.open) { opened = 0; if (c.open) { if (!still) sfx.open(); } else { heard = 0; partner.reset(); squeaked = false; } }
      if (c.suspicion < was.suspicion && c.open && was.open && !c.ending && c.person === was.person) sigh();
      if (c.ending !== was.ending) {
        if (was.ending === "wrong" && coming.quick && !still) wiping = 0;
        clearTimeout(cut); relief = 99; slammed = false; foot = 0;
        since = still ? (c.ending === "caught" ? SLAM - PUSH - 0.1 : 99) : 0;
        // With motion off there's no swing and no shake: you see their face, and then you see the door.
        if (still && c.ending === "caught") cut = window.setTimeout(() => { if (!gone) { since = SLAM + 0.55; draw(0); draw(0.001); sfx.slam(); } }, 2300); landed = false; bits.visible = false;
        if (c.ending === "right") pop();
      }
      if (c.partner < was.partner - 0.3) { partner.reset(); squeaked = false; }
      if (still) draw(0.016);
    },
    look(x, y) { pointer.x = x; pointer.y = y; pointer.at = t; },
    resize,
    run(want) { if (still || want === on) return; on = want; if (on) { last = performance.now(); raf = requestAnimationFrame(tick); } else cancelAnimationFrame(raf); },
    stats: () => ({ fps, ratio, calls: gl.info.render.calls, triangles: gl.info.render.triangles }),
    dispose() { gone = true; lens.fps = 0; clearTimeout(cut); cancelAnimationFrame(raf); on = false; bin(scene); blur.dispose(); spare.dispose(); gl.dispose(); },
  };
}
