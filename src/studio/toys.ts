/** The look: soft-stepped shading, a cool rim, and a thick ink line round everything. */
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const INK = 0x14213d, CORAL = 0xff6f57, SKY = 0x83cdff, WHITE = 0xffffff, GROUND = 0x2742a6, DEEP = 0x1c3184, YELLOW = 0xffe04a;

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
  gl_FragColor.rgb += vec3(0.42, 0.56, 1.0) * rimF * RIMK * (0.35 + 0.65 * saturate(normal.y + 0.35));`;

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
const THICK = inkLine(3.4), THIN = inkLine(2.4);

type Look = { line?: "thick" | "thin" | "none"; cast?: boolean; receive?: boolean; rim?: number };
export function part(geo: T.BufferGeometry, color: number | T.Material, { line = "thick", cast = true, receive = true, rim }: Look = {}) {
  const m = new T.Mesh(geo, typeof color === "number" ? toy(color, { rim }) : color);
  m.castShadow = cast;
  m.receiveShadow = receive;
  if (line !== "none") m.add(new T.Mesh(geo, line === "thick" ? THICK : THIN));
  return m;
}
export const box = (w: number, h: number, d: number, r = 0.15) => new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
export const ball = (r: number, detail = 32) => new T.SphereGeometry(r, detail, Math.round(detail * 0.7));
export const put = <O extends T.Object3D>(o: O, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };

/** A round, slightly square head. */
export function squircle(w: number, h: number, d: number, n: number) {
  const g = new T.SphereGeometry(1, 48, 36), p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = (Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n) ** (-1 / n);
    p.setXYZ(i, x * k * w, y * k * h, z * k * d);
  }
  g.computeVertexNormals();
  // The seam up the back has two copies of every point: give them one direction.
  const m = g.attributes.normal!;
  for (let r = 0; r <= 36; r++) { const i = r * 49, j = i + 48; m.setXYZ(j, m.getX(i), m.getY(i), m.getZ(i)); }
  return g;
}

/** Eases a number toward another, the same at any frame rate. */
export const ease = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);
