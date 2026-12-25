/** Changes the time of day outside. The street's built at dusk, and this paints over it, once each time it's built. */
import * as T from "three";
import { look } from "../look";

const done = new WeakSet<T.Object3D>();
export function daylight(scene: T.Object3D) {
  const { street } = look;
  if (!street) return;
  if (scene instanceof T.Scene && scene.background instanceof T.Color) scene.background.set(street.swap[0x2742a6]!);
  const seen = new Set<T.Material>();
  scene.traverse((o) => {
    if (o instanceof T.HemisphereLight) { o.color.set(street.above); o.groundColor.set(street.below); }
    if (!(o instanceof T.Mesh) || done.has(o)) return;
    done.add(o);
    for (const m of [o.material].flat() as T.MeshToonMaterial[]) {
      if (seen.has(m) || !m.color) continue;
      seen.add(m);
      const to = street.swap[m.color.getHex()];
      if (to !== undefined) m.color.set(to);
    }
    const shades = o.geometry.getAttribute("color") as T.BufferAttribute | undefined, at = o.geometry.getAttribute("position") as T.BufferAttribute;
    if (!shades || o.renderOrder !== -9) return; // only the sky's painted by height
    const c = new T.Color(), next = new T.Color();
    for (let i = 0; i < shades.count; i++) {
      const y = at.getY(i) + 20, k = Math.max(0, Math.min(street.sky.length - 2, street.sky.findLastIndex(([h]) => y >= h))), [a, from] = street.sky[k]!, [b, to] = street.sky[k + 1]!;
      c.set(from).lerp(next.set(to), T.MathUtils.clamp((y - a) / (b - a), 0, 1)); shades.setXYZ(i, c.r, c.g, c.b);
    }
    shades.needsUpdate = true;
  });
}
