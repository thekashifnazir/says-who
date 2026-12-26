/**
 * Not part of the game: a sheet of guests picked by chance, to look at hard. Run the dev server and open /dev/guests.html.
 * ?seed=3 for another lot, ?n=24, ?only=hats (or any list) to see one of everything, ?mood=suspicious, ?ending=right, ?reading, ?talking, ?big for close up.
 */
import "@fontsource/bagel-fat-one/latin-400.css";
import * as T from "three";
import * as lists from "../shared/guest";
import type { GuestLook } from "../shared/guest";
import { somebody } from "./somebody";
import { Person, type Now } from "../src/studio/cast";
import { drawGuest, portrait } from "../src/guestart";
import { pixel } from "../src/studio/toys";

const q = new URLSearchParams(location.search), n = Number(q.get("n") ?? 24), across = Number(q.get("across") ?? 6), size = Number(q.get("size") ?? 300), tall = 1.25;
const seed = Number(q.get("seed") ?? 1);
const KEYS = { heads: "head", hairs: "hair", hats: "hat", faces: "face", tops: "top", holds: "holds", pets: "pet" } as const, only = q.get("only") as keyof typeof KEYS | null;
const list = only ? (lists as unknown as Record<string, readonly string[]>)[only.toUpperCase()]! : [];
const looks = Array.from({ length: only ? list.length : n }, (_, i) => (only ? { ...somebody(seed * 100 + i), ...(only === "hairs" ? { hat: "none" } : {}), [KEYS[only]]: list[i] } : somebody(seed * 100 + i)) as GuestLook);

/** The drawn ones: ?drawn for all of them, ?drawn=portrait for the round pictures. */
if (q.has("drawn")) {
  await document.fonts.load('40px "Bagel Fat One"'); const round = q.get("drawn") === "portrait", row = document.getElementById("row")!; row.style.setProperty("--across", String(across));
  for (const [i, look] of looks.entries()) {
    const f = document.createElement("figure"), cv = Object.assign(document.createElement("canvas"), { width: size, height: round ? size : size * tall }), c = cv.getContext("2d")!, she = (i * 7 + seed) % 5 > 2, mood = (q.get("mood") ?? "warm") as "warm"; c.fillStyle = "#6ec6ff"; if (round) cv.style.borderRadius = "50%"; c.fillRect(0, 0, size, size * tall);
    if (round) portrait(c, look, size, { she, mood }); else { c.translate(size / 2, size * tall * 0.96); c.scale(size / 390, size / 390); drawGuest(c, look, { she, mood }); }
    f.append(cv); row.append(f);
  }
  document.title = "ready"; throw new Error("that's all of them drawn");
}
await document.fonts.load('40px "Bagel Fat One"');
const row = document.getElementById("row")!; row.style.setProperty("--across", String(across));
const gl = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); gl.setSize(size, size * tall); gl.shadowMap.enabled = true; gl.toneMapping = T.NoToneMapping;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1 / tall, 0.5, 130); scene.background = new T.Color(0x3a5bd0);
const key = new T.DirectionalLight(0xffeed2, 2.1); key.position.set(-5, 11, 13); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.035; Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -4, near: 4, far: 30 });
scene.add(new T.HemisphereLight(0xcdd8ff, 0x5a5fc0, 1.75), key);
const big = q.has("big"); camera.position.set(0, big ? 3.0 : 2.35, big ? 8.5 : 12); camera.lookAt(0, big ? 2.55 : 2.05, 0); pixel.value = (2 * Math.tan(T.MathUtils.degToRad(15))) / (size * tall) * (size > 260 ? 1.2 : 1);
const now: Now = { mood: (q.get("mood") ?? "warm") as "warm", suspicion: Number(q.get("suspicion") ?? 0), talking: q.has("talking"), listening: q.has("listening"), ending: q.get("ending") as "right" | null, since: 2, closed: q.has("closed"), still: !q.has("move"), pointer: [0, 0], partner: 0, reading: q.has("reading"), made: Number(q.get("made") ?? 9), room: { left: 1, right: 1, up: 1, lean: 1, across: 2 }, relief: 99, gone: -1 };
for (const [i, look] of looks.entries()) {
  const who = new Person("guest", { look: now.made < 4 ? undefined : look, they: (i * 7 + seed) % 5 > 2 ? "she" : "he", made: now.made }); scene.add(who.group);
  who.group.rotation.y = Number(q.get("turn") ?? 0); if (now.ending === "wrong") who.fleck(1);
  for (let i = 0, t = Number(q.get("t") ?? 4); i < (now.still ? 2 : 90); i++) who.update((t += 1 / 60), 1 / 60, now);
  gl.render(scene, camera); scene.remove(who.group);
  const c = Object.assign(document.createElement("canvas"), { width: gl.domElement.width, height: gl.domElement.height }); c.getContext("2d")!.drawImage(gl.domElement, 0, 0);
  const f = document.createElement("figure"), cap = document.createElement("figcaption"); cap.textContent = [look.head, look.hair, look.hat, look.face, look.top, look.holds, look.pet].filter((x) => x !== "none").join(", "); f.append(c, cap); row.append(f);
}
document.title = "ready";
