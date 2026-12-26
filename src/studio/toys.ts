/** The look: soft-stepped shading, a cool rim, and a thick ink line round everything. */
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const INK = 0x14213d, CORAL = 0xff6f57, SKY = 0x83cdff, WHITE = 0xffffff, GROUND = 0x2742a6, YELLOW = 0xffe04a;

const ramp = (() => {
  const n = 128, data = new Uint8Array(n);
  const step = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < n; i++) { const d = (i / (n - 1)) * 2 - 1; data[i] = 255 * (0.62 * step(d, -0.12, 0.2) + 0.38 * step(d, 0.3, 0.75)); }
  const t = new T.DataTexture(data, n, 1, T.RedFormat);
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
})();

const RIM = `#include <opaque_fragment>
  float rimF = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.6);
  gl_FragColor.rgb += vec3(0.42, 0.56, 1.0) * rimF * RIMK * (0.35 + 0.65 * saturate(normal.y + 0.35));
  if (!(gl_FragColor.r + gl_FragColor.g + gl_FragColor.b >= 0.0)) gl_FragColor.rgb = diffuse * 0.8;`; // where a surface pinches to a point the sums fail, and the glass turned that one dot into a black smudge

export function toy(color: number, { rim = 0.35, glow = 0 } = {}) {
  const m = new T.MeshToonMaterial({ color, gradientMap: ramp, emissive: glow ? color : 0, emissiveIntensity: glow });
  m.onBeforeCompile = (s) => { s.fragmentShader = `#define RIMK ${rim.toFixed(2)}\n${s.fragmentShader.replace("#include <opaque_fragment>", RIM)}`; };
  m.customProgramCacheKey = () => `toy${rim}`;
  return m;
}
export const flat = (color: number) => new T.MeshBasicMaterial({ color });

/** One pixel, as an angle. Set on every resize, so the line stays the same thickness as the ones in the page. */
export const pixel = { value: 0.001 };
export function inkLine(px: number) {
  return new T.ShaderMaterial({
    side: T.BackSide, uniforms: { pixel, px: { value: px }, ink: { value: new T.Color(INK) } },
    vertexShader: `uniform float pixel; uniform float px;
      void main() {
        vec4 p = vec4(position, 1.0); vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        vec4 mv = modelViewMatrix * p;
        mv.xyz += normalize(normalMatrix * n) * (px * pixel * -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 ink; void main() { gl_FragColor = vec4(ink, 1.0);
      #include <colorspace_fragment>
    }`,
  });
}
const LINES = { thick: inkLine(3.4), thin: inkLine(2.4), far: inkLine(1.5) };

type Look = { line?: keyof typeof LINES | "none"; cast?: boolean; receive?: boolean; rim?: number };
export function part(geo: T.BufferGeometry, color: number | T.Material, { line = "thick", cast = true, receive = true, rim }: Look = {}) {
  const m = new T.Mesh(geo, typeof color === "number" ? toy(color, { rim }) : color);
  m.castShadow = cast;
  m.receiveShadow = receive;
  if (line !== "none") m.add(new T.Mesh(geo, LINES[line]));
  return m;
}
export const box = (w: number, h: number, d: number, r = 0.15) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
export const ball = (r: number, detail = 32) => new T.SphereGeometry(r, detail, Math.round(detail * 0.7));
export const put = <O extends T.Object3D>(o: O, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };

/** A round, slightly square head. */
export function squircle(w: number, h: number, d: number, n: number) {
  const across = Math.max(w, h, d) < 0.4 ? 24 : 40, down = across * 0.75, g = new T.SphereGeometry(1, across, down), p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = (Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n) ** (-1 / n);
    p.setXYZ(i, x * k * w, y * k * h, z * k * d);
  }
  g.computeVertexNormals();
  // The seam up the back has two copies of every point: give them one direction.
  const m = g.attributes.normal!;
  for (let r = 0; r <= down; r++) { const i = r * (across + 1), j = i + across; m.setXYZ(j, m.getX(i), m.getY(i), m.getZ(i)); }
  return g;
}

/** How far forward a squircle's front is at a point on it. */
export const frontOf = (w: number, h: number, d: number, n: number) => (x: number, y: number) => d * Math.max(0.02, 1 - Math.abs(x / w) ** n - Math.abs(y / h) ** n) ** (1 / n);

/** Words or a drawing on a flat bit of card, painted once. */
export function print(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  const draw = () => { paint(c.getContext("2d")!); map.needsUpdate = true; };
  draw();
  void document.fonts.load('40px "Bagel Fat One"').then(draw, () => {});
  return map;
}
export function words(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color = "#14213d") {
  c.font = `${size}px "Bagel Fat One", sans-serif`; c.fillStyle = color; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, x, y);
}

/** Eases a number toward another, the same at any frame rate. */
export const ease = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);

/**
 * Do shadows work here? Three.js asks the graphics chip to compare depths as it reads them, and somewhere that isn't there
 * (Safari on a simulated iPhone, for one) every answer comes back "in shadow" and the whole picture goes dark. So: two dabs
 * of white, one in the sun and one behind a bit of card, and look at what colour they come out. Keep `spare` till the end:
 * the real scene uses the same shader, so it costs next to nothing.
 */
export function shadowsWork(gl: T.WebGLRenderer): { work: boolean; spare: T.Material } {
  const scene = new T.Scene(), spare = toy(WHITE, { rim: 0 }), sun = new T.DirectionalLight(0xffffff, 3), eye = new T.OrthographicCamera(-2, 2, 1, -1, 0.1, 20), seen = new T.WebGLRenderTarget(4, 2), dots = new Uint8Array(32);
  const wall = new T.Mesh(new T.PlaneGeometry(4, 2), spare), card = new T.Mesh(new T.BoxGeometry(2, 2, 0.1), Object.assign(flat(WHITE), { colorWrite: false, depthWrite: false })); // casts a shadow, but can't be seen itself
  wall.receiveShadow = card.castShadow = true; sun.castShadow = true; sun.position.z = eye.position.z = 10; sun.shadow.mapSize.set(64, 64); sun.shadow.normalBias = 0.035; sun.shadow.camera.far = 20;
  scene.add(wall, put(card, 1, 0, 2), sun, new T.HemisphereLight(0xffffff, 0xffffff, 0.1));
  gl.setRenderTarget(seen); gl.clear(); gl.render(scene, eye); gl.readRenderTargetPixels(seen, 0, 0, 4, 2, dots); gl.setRenderTarget(null);
  const [lit, dark] = [dots[0]!, dots[12]!];
  for (const m of [wall, card]) m.geometry.dispose(); card.material.dispose(); sun.dispose(); seen.dispose();
  return { work: lit > 100 && dark < lit * 0.6, spare };
}
/** A soft patch on the snow, for when they don't. */
export function blob(w: number, d: number) {
  const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { c: { value: new T.Color(0x3a4fae) } },
    vertexShader: "varying vec2 v; void main() { v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 c; varying vec2 v; void main() { gl_FragColor = vec4(c, smoothstep(1.0, 0.35, length(v)) * 0.55);
      #include <colorspace_fragment>
    }`,
  }));
  m.rotation.x = -Math.PI / 2;
  return m;
}
