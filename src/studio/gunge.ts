/** What you get for saying the wrong name: a bucket of green, straight in the face. It's drawn on the glass between you and them. */
import * as T from "three";
import { INK } from "./toys";

export const GUNGE = 0x7ed321;
const DRIPS = 11;
const smooth = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Gunge {
  mesh: T.Mesh;
  private mat: T.ShaderMaterial;
  constructor() {
    const drip = Array.from({ length: DRIPS }, () => new T.Vector4());
    this.mat = new T.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      uniforms: { span: { value: new T.Vector2(1, 1) }, hole: { value: new T.Vector4(0, 0, 0.5, 0.5) }, top: { value: 9 }, clear: { value: 0 }, line: { value: 0.012 }, t: { value: 0 }, drip: { value: drip }, ink: { value: new T.Color(INK) } },
      vertexShader: `varying vec2 q; uniform vec2 span; void main() { q = position.xy * span; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `varying vec2 q; uniform vec4 hole; uniform float top; uniform float clear; uniform float line; uniform float t; uniform vec4 drip[${DRIPS}]; uniform vec3 ink;
        float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
        // Less than nothing is inside the goo.
        float goo(vec2 p) {
          float edge = top + 0.10 * sin(p.x * 5.1 + 1.0) + 0.07 * sin(p.x * 11.3 + t * 2.0);
          float d = edge - p.y;
          if (clear > 0.001) {
            vec2 c = p - hole.xy; float a = atan(c.y, c.x);
            vec2 r = hole.zw * clear * (1.0 + 0.05 * sin(a * 3.0 + 1.3) + 0.045 * sin(a * 5.0) + 0.02 * sin(a * 9.0 + 2.0));
            float n = pow(pow(abs(c.x) / r.x, 2.6) + pow(abs(c.y) / r.y, 2.6), 1.0 / 2.6);
            d = max(d, (1.0 - n) * min(r.x, r.y));
          }
          for (int i = 0; i < ${DRIPS}; i++) { // a stem that thins, with a fat drop on the end
            vec4 g = drip[i]; if (g.w <= 0.001) continue;
            float y = clamp(p.y, g.y - g.w, g.y + 0.04), k = clamp((g.y - y) / g.w, 0.0, 1.0);
            float stem = length(p - vec2(g.x, y)) - g.z * mix(1.0, 0.62, k), drop = length((p - vec2(g.x, g.y - g.w)) * vec2(1.0, 0.86)) - g.z * 1.12;
            d = smin(d, min(stem, drop), 0.1);
          }
          return d;
        }
        void main() {
          float d = goo(q), w = fwidth(q.y);
          if (d > line + w) discard;
          vec2 e = vec2(0.006, 0.0); vec2 slope = vec2(goo(q + e.xy) - goo(q - e.xy), goo(q + e.yx) - goo(q - e.yx)) / 0.012;
          float deep = clamp(-d / 0.085, 0.0, 1.0), lean = sqrt(1.0 - deep * deep * (2.0 - deep) * (deep > 0.99 ? 1.0 : 0.98));
          // Long folds, so it looks like it's still running.
          float fold = q.x * 7.0 + sin(q.y * 1.9 + q.x * 2.0 + t * 0.5) * 1.1 + sin(q.y * 4.3 + t * 0.8) * 0.25;
          vec2 lump = vec2(cos(fold) * 0.42, 0.12 + 0.1 * sin(q.y * 2.0 + fold));
          vec3 n = normalize(vec3(slope * lean * 1.5 + lump * deep, 1.0));
          float lit = dot(n, normalize(vec3(-0.45, 0.62, 0.64)));
          vec3 c = vec3(0.208, 0.651, 0.014); // #7ed321
          c = mix(vec3(0.078, 0.38, 0.012), c, smoothstep(0.3, 0.34, lit));
          c = mix(c, vec3(0.42, 0.86, 0.09), smoothstep(0.8, 0.83, lit));
          c = mix(c, vec3(0.95, 1.0, 0.8), smoothstep(0.955, 0.975, lit));
          c = mix(c, ink, smoothstep(-w, w, d));
          gl_FragColor = vec4(c, 1.0 - smoothstep(line - w, line + w, d));
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new T.Mesh(new T.PlaneGeometry(2, 2), this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 99; this.mesh.visible = false;
  }
  /** `since` is how long ago the bucket went. `face` is where they are on the screen, so the hole opens round their stare. */
  update(since: number, W: number, H: number, face: [x: number, y: number], still: boolean, /** Wiped off again, 0 to 1. */ wipe = 0) {
    const on = since > 0;
    this.mesh.visible = on;
    if (!on) return;
    const u = this.mat.uniforms, short = Math.min(W, H), hx = W / short, hy = H / short, tall = H > W; // the short side is 2 across
    const s = still ? 8 : since;
    u.span!.value.set(hx, hy); u.t!.value = still ? 0 : since;
    u.line!.value = (2 * 3.6) / short;
    u.top!.value = hy + 0.35 - (hy * 2 + 0.7) * Math.min(1, (s / 0.42) ** 2);
    const clear = smooth(s, 0.75, 1.9) * (1 + 0.04 * smooth(s, 1.9, 7)) * (1 + 5 * wipe * wipe);
    u.clear!.value = clear;
    const cx = ((face[0] / W) * 2 - 1) * hx, cy = (1 - (face[1] / H) * 2) * hy, rx = tall ? 0.86 : 1.28, ry = tall ? 1.18 : 0.76, y0 = cy + (tall ? 0.05 : -0.02);
    u.hole!.value.set(cx, y0, rx, ry);
    const list = u.drip!.value as T.Vector4[];
    list.forEach((g, i) => {
      const k = ((i + 0.5) / DRIPS) * 2 - 1, x = cx + k * rx * 0.93, roof = y0 + ry * clear * Math.max(0, 1 - Math.abs(k * 0.93) ** 2.6) ** (1 / 2.6);
      const long = [0.34, 0.62, 0.2, 0.4, 0.1, 0.16, 0.08, 0.3, 0.17, 0.72, 0.42][i]! * (tall ? 1 : 0.62), late = [0.2, 0, 0.5, 0.1, 0.6, 0.3, 0.7, 0.2, 0.45, 0.05, 0.3][i]!;
      const run = smooth(s, 1.15 + late, 3.2 + late * 2) + 0.12 * (1 - Math.exp(-Math.max(0, s - 3) * 0.12));
      g.set(x, roof + 0.03, [0.055, 0.075, 0.045, 0.062, 0.04, 0.05, 0.036, 0.058, 0.045, 0.08, 0.06][i]!, long * run * smooth(clear, 0.3, 0.9) * Math.max(0, 1 - wipe * 2.5));
    });
  }
}
