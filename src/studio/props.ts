/** What they've turned up with tonight. The ids are the ones in shared/tonight.ts. Small shapes, few of them, and any writing's a scribble. */
import * as T from "three";
import { ball, box, CORAL, INK, part, print, put, SKY, squircle, toy, WHITE, words, YELLOW } from "./toys";

const PINK = 0xff8fc0, GOLD = 0xffc52e, PAPER = 0xfffaf0, STEEL = 0xc9d4ff, WOOD = 0xa9683c, RED = 0xe23b2e, LEAF = 0x4fae6e;
type C = CanvasRenderingContext2D;
/** Where things can go: on the body, on the head, or in either hand. */
export type Holder = { torso: T.Object3D; head: T.Object3D; left: T.Object3D; right: T.Object3D; /** The top of the right arm. */ sleeve: T.Object3D };
export type Prop = { put: [keyof Holder, T.Object3D][]; /** They've put down what's usually in their left hand. */ instead?: boolean; /** How much higher to hold it, so it's in the picture. */ up?: number };

const group = (...parts: T.Object3D[]) => { const g = new T.Group(); if (parts.length) g.add(...parts); return g; };
const turn = <O extends T.Object3D>(o: O, x: number, y: number, z: number) => { o.rotation.set(x, y, z); return o; };
const rod = (r: number, long: number, color: number, thin = true) => part(new T.CylinderGeometry(r, r, long, 14), color, { line: thin ? "thin" : "thick" });
const disc = (r: number, deep: number, color: number, line: "thick" | "thin" | "none" = "thin") => part(new T.CylinderGeometry(r, r, deep, 28), color, { line });
/** A bit of card with something drawn on the front. */
function sheet(w: number, h: number, paint: (c: C, w: number, h: number) => void, { deep = 0.07, edge = PAPER } = {}) {
  const wide = 256, tall = Math.round((wide * h) / w), mat = toy(WHITE);
  mat.map = print(wide, tall, (c) => { c.fillStyle = "#fffaf0"; c.fillRect(0, 0, wide, tall); c.strokeStyle = c.fillStyle = "#14213d"; c.lineCap = c.lineJoin = "round"; paint(c, wide, tall); });
  return group(part(box(w, h, deep, 0.03), edge), put(new T.Mesh(new T.PlaneGeometry(w * 0.94, h * 0.95), mat), 0, 0, deep / 2 + 0.004));
}
/** Handwriting, from further away than you could read it. */
function scrawl(c: C, x: number, y: number, long: number, tall = 9) {
  c.lineWidth = tall * 0.8; c.beginPath(); c.moveTo(x, y);
  for (let i = 1; i * tall < long; i++) c.lineTo(x + i * tall, y + (i % 2 ? -tall : tall * 0.6) * (0.6 + ((i * 7) % 5) * 0.12));
  c.stroke();
}
const list = (c: C, w: number, from: number, rows: number, gap: number, ticks = 0) => { for (let i = 0; i < rows; i++) { const y = from + i * gap; if (i < ticks) { c.save(); c.strokeStyle = "#1c7a43"; c.lineWidth = 11; c.beginPath(); c.moveTo(22, y - 4); c.lineTo(34, y + 9); c.lineTo(54, y - 18); c.stroke(); c.restore(); } else c.strokeRect(24, y - 14, 24, 24); scrawl(c, 74, y, w - 104 - (i % 3) * 26); } };
const clipboard = (w: number, h: number, back: number, paint: (c: C, w: number, h: number) => void) => group(part(box(w, h, 0.07, 0.05), back), put(sheet(w * 0.86, h * 0.86, paint, { deep: 0.03 }), 0, -h * 0.03, 0.05), put(part(box(w * 0.4, 0.13, 0.12, 0.04), STEEL, { line: "thin" }), 0, h * 0.46, 0.05));
const pencil = (color: number) => group(rod(0.045, 0.62, color), put(part(new T.ConeGeometry(0.045, 0.12, 14), 0xf0d9a8, { line: "thin" }), 0, 0.36, 0), put(rod(0.05, 0.08, PINK), 0, -0.33, 0));
/** Something round the neck, with whatever hangs off it. */
const ribbon = (color: number, drop: number) => { const bits = [-1, 1].map((s) => { const long = Math.hypot(0.34, drop), m = part(box(0.075, long, 0.05, 0.02), color, { line: "thin" }); m.rotation.z = s * -Math.atan2(0.34, drop); return put(m, s * 0.17, -drop / 2, 0); }); return group(...bits); };

const PROPS: Record<string, () => Prop> = {
  /* the neighbour: parcel in one hand, mug in the other, and both of them stay put */
  raffle: () => {
    // Everybody's tickets, worn as a scarf.
    const loop = part(new T.TorusGeometry(0.56, 0.15, 10, 30), PINK); turn(loop, Math.PI / 2 - 0.2, 0, 0).scale.set(1, 0.86, 1.5);
    const tail = (long: number) => { const g = group(part(box(0.36, long, 0.06, 0.02), PINK)); for (let y = long / 2 - 0.2; y > -long / 2 + 0.05; y -= 0.24) g.add(put(part(box(0.365, 0.045, 0.07, 0.01), WHITE, { line: "none", cast: false }), 0, y, 0)); return g; };
    return { put: [
      ["left", turn(put(clipboard(0.72, 0.84, WOOD, (c, w) => list(c, w, 46, 6, 40, 3)), 0.18, 0.98, -0.1), -0.12, 0.16, 0.1)],
      ["torso", put(loop, 0, 1.98, 0.08)], ["torso", turn(put(tail(1.0), 0.44, 1.5, 0.9), -0.06, 0.1, 0.06)], ["torso", turn(put(tail(0.7), 0.06, 1.62, 0.95), -0.1, 0, -0.1)],
    ] };
  },
  glove: () => {
    const palm = part(squircle(0.23, 0.25, 0.13, 2.6), RED), g = group(rod(0.045, 1.9, WOOD), put(palm, 0, 1.12, 0), put(part(box(0.4, 0.17, 0.27, 0.07), WHITE, { line: "thin" }), 0, 0.86, 0));
    for (const [x, y, r, k] of [[-0.18, 1.4, 0.16, 0.17], [-0.06, 1.46, 0.04, 0.2], [0.07, 1.46, -0.06, 0.2], [0.19, 1.39, -0.2, 0.17], [0.27, 1.12, -0.95, 0.15]] as const) g.add(turn(put(part(new T.CapsuleGeometry(0.062, k, 4, 10), RED, { line: "thin" }), x, y, 0.01), 0, 0, r));
    g.add(put(sheet(0.62, 0.58, (c, w, h) => { words(c, "FOUND", w / 2, 40, 62, "#c22d17"); c.fillStyle = "#e23b2e"; c.fillRect(w / 2 - 34, 100, 68, 62); for (const x of [-32, -10, 12]) c.fillRect(w / 2 + x, 74, 18, 34); c.fillRect(w / 2 + 32, 118, 28, 18); scrawl(c, 40, h - 34, 176); }), 0, 0.5, 0.08));
    return { put: [["left", turn(put(g, -0.14, 0.62, -0.12), -0.04, 0.1, 0.16)]] };
  },
  newsletter: () => {
    const pile = group(); for (let i = 0; i < 4; i++) pile.add(turn(put(part(box(0.84, 0.07, 0.56, 0.02), i % 2 ? 0xe9e2d0 : PAPER, { line: "thin" }), 0, i * 0.075, 0), 0, (i % 3) * 0.07 - 0.07, 0));
    const news = sheet(0.86, 0.72, (c, w, h) => { words(c, "BINS!", w / 2, 50, 92); c.fillRect(16, 92, w - 32, 7); c.fillStyle = "#2f9e5b"; c.fillRect(30, 124, 70, 80); c.fillRect(20, 110, 90, 16); c.strokeRect(30, 124, 70, 80); for (let y = 122; y < h - 8; y += 26) scrawl(c, 130, y, 104, 7); });
    return { put: [["left", put(pile, 0.32, 0.69, -0.06)], ["left", turn(put(news, 0.16, 1.24, -0.04), -0.2, 0.12, 0.08)], ["head", turn(put(pencil(YELLOW), 0.78, 0.2, 0.2), 0.9, 0.2, -0.5)]] };
  },
  pie: () => {
    const crust = part(new T.CylinderGeometry(0.56, 0.42, 0.26, 32), 0xd9983f), top = put(disc(0.53, 0.06, 0xf0bc62), 0, 0.14, 0), rim = turn(put(part(new T.TorusGeometry(0.53, 0.07, 10, 34), 0xe5a94e, { line: "thin" }), 0, 0.14, 0), Math.PI / 2, 0, 0);
    const g = group(crust, top, rim, put(rod(0.03, 0.66, WOOD), 0, 0.46, 0));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28 + 0.3; g.add(turn(put(part(box(0.16, 0.03, 0.06, 0.01), 0x8a4f1e, { line: "none", cast: false }), Math.cos(a) * 0.3, 0.18, Math.sin(a) * 0.3), 0, -a, 0)); }
    g.add(put(sheet(0.5, 0.32, (c, _w, h) => { c.fillStyle = "#83cdff"; c.fillRect(0, 0, 256, h); scrawl(c, 34, h / 2 - 22, 190, 14); scrawl(c, 34, h / 2 + 38, 130, 14); }, { deep: 0.04, edge: SKY }), 0.26, 0.66, 0));
    return { put: [["left", turn(put(g, 0.24, 0.86, 0), 0.34, 0.1, 0.05)]] };
  },
  snow: () => {
    const blade = group(part(box(0.66, 0.74, 0.1, 0.09), CORAL), put(part(squircle(0.31, 0.15, 0.17, 2.3), WHITE), 0.02, 0.36, 0.04), put(part(ball(0.13, 16), WHITE, { line: "thin" }), -0.2, 0.26, 0.09));
    const shovel = group(put(rod(0.055, 2.5, WOOD), 0, -1.3, 0), blade);
    const whistle = group(ribbon(CORAL, 0.62), put(turn(disc(0.14, 0.14, GOLD), Math.PI / 2, 0, 0), 0, -0.7, 0.04), put(part(box(0.2, 0.1, 0.13, 0.02), GOLD, { line: "thin" }), 0.14, -0.61, 0.04));
    const band = part(new T.CylinderGeometry(0.225, 0.225, 0.4, 24), 0xd8ff3d), patch = put(sheet(0.34, 0.26, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); scrawl(c, 26, h * 0.35, 200, 15); scrawl(c, 26, h * 0.75, 150, 15); }, { deep: 0.03, edge: WHITE }), 0, 0, 0.22);
    return { put: [["torso", turn(put(shovel, -0.98, 2.6, 0.3), 0, 0.2, 0.1)], ["torso", put(whistle, 0, 2.0, 0.84)], ["sleeve", put(group(band, patch), 0, 0.1, 0)]] };
  },

  /* the gym regular: the shaker and the towel have his name on, so the little dumbbell stays at home */
  sponsor: () => {
    const g = clipboard(0.66, 0.84, SKY, (c, w) => { c.lineWidth = 13; c.beginPath(); c.moveTo(48, 92); c.lineTo(176, 66); c.moveTo(70, 88); c.lineTo(70, 112); c.moveTo(150, 72); c.lineTo(160, 112); c.stroke(); c.beginPath(); c.arc(200, 56, 17, 0, 7); c.fill(); c.lineWidth = 7; list(c, w, 156, 4, 42, 2); }); // somebody doing a press-up
    return { instead: true, up: 0.3, put: [["left", turn(put(g, 0.02, 0.36, 0.2), -0.12, 0.2, 0.08)], ["left", turn(put(pencil(CORAL), 0.4, 0.4, 0.3), 0, 0, -0.35)], ["right", turn(put(part(new T.CylinderGeometry(0.3, 0.3, 0.2, 24), CORAL, { line: "thin" }), 0.02, -0.12, -0.18), 0.9, 0, 0)]] };
  },
  trophy: () => {
    const cup = part(new T.CylinderGeometry(0.36, 0.17, 0.52, 28), GOLD), g = group(put(cup, 0, 0.66, 0), put(turn(part(new T.TorusGeometry(0.35, 0.045, 10, 30), 0xffe58a, { line: "thin" }), Math.PI / 2, 0, 0), 0, 0.92, 0), put(rod(0.07, 0.24, GOLD), 0, 0.3, 0), put(part(box(0.56, 0.3, 0.4, 0.04), 0x5b3420), 0, 0.05, 0));
    for (const s of [-1, 1]) g.add(put(part(new T.TorusGeometry(0.17, 0.045, 10, 22), GOLD, { line: "thin" }), s * 0.4, 0.7, 0));
    g.add(put(sheet(0.42, 0.18, (c, _w, h) => { c.fillStyle = "#ffe58a"; c.fillRect(0, 0, 256, h); scrawl(c, 34, h / 2 + 4, 190, 17); }, { deep: 0.02, edge: 0xffe58a }), 0, 0.05, 0.21), put(part(ball(0.05, 10), WHITE, { line: "none", cast: false }), -0.14, 0.78, 0.29));
    return { instead: true, up: 0.3, put: [["left", turn(put(g, 0.05, 0.22, 0.16), 0.05, 0.12, 0.06)]] };
  },
  snowman: () => {
    const phone = group(part(box(0.62, 1.04, 0.09, 0.1), INK), put(sheet(0.54, 0.9, (c, w, h) => {
      c.fillStyle = "#5b8def"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.fillRect(0, h - 70, w, 70); c.lineWidth = 9;
      const lump = (x: number, y: number, rx: number, ry: number) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = "#fff"; c.fill(); c.stroke(); };
      lump(38, 226, 32, 58); lump(w - 38, 226, 32, 58); lump(w / 2, 330, 72, 66); lump(56, 178, 42, 36); lump(w - 56, 178, 42, 36); lump(w / 2, 220, 84, 74); lump(w / 2, 104, 52, 50); // shoulders
      c.fillStyle = "#ffe04a"; c.beginPath(); c.moveTo(78, 176); c.lineTo(104, 166); c.quadraticCurveTo(w / 2, 226, w - 104, 166); c.lineTo(w - 78, 176); c.lineTo(w - 66, 290); c.lineTo(66, 290); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = "#14213d"; for (const x of [-18, 18]) { c.beginPath(); c.arc(w / 2 + x, 94, 7, 0, 7); c.fill(); } c.fillStyle = "#ff9a3d"; c.beginPath(); c.moveTo(w / 2, 104); c.lineTo(w / 2 + 44, 114); c.lineTo(w / 2, 122); c.fill();
    }, { deep: 0.02, edge: INK }), 0, 0, 0.05));
    const caked = () => { const g = group(); for (const [x, y, z, r] of [[-0.16, 0.16, 0.12, 0.13], [0.12, 0.2, 0.1, 0.15], [0.22, -0.06, 0.13, 0.11], [-0.04, 0.24, -0.06, 0.13]] as const) g.add(put(part(ball(r, 12), WHITE, { line: "thin", cast: false }), x, y, z)); return g; };
    return { instead: true, up: 0.36, put: [["left", turn(put(phone, 0.2, 0.5, 0.14), -0.1, 0.22, 0.1)], ["left", caked()], ["right", caked()]] };
  },
  smoothie: () => {
    const GREEN = 0x5cc423, g = group(part(new T.CylinderGeometry(0.3, 0.27, 0.72, 28), GREEN), put(part(new T.CylinderGeometry(0.13, 0.28, 0.24, 24), GREEN), 0, 0.48, 0), put(disc(0.16, 0.14, YELLOW), 0, 0.66, 0), put(rod(0.035, 0.44, CORAL), 0.05, 0.9, 0));
    const label = toy(WHITE); label.map = print(320, 200, (c) => { c.fillStyle = "#fffaf0"; c.fillRect(0, 0, 320, 200); c.lineWidth = 8; c.strokeStyle = "#14213d"; c.lineCap = "round"; c.fillStyle = "#a5653f"; c.beginPath(); c.roundRect(112, 26, 96, 84, 26); c.fill(); c.stroke(); c.fillStyle = "#ffe04a"; c.fillRect(110, 34, 100, 18); c.strokeRect(110, 34, 100, 18); c.fillStyle = "#14213d"; for (const x of [140, 180]) { c.beginPath(); c.arc(x, 72, 6, 0, 7); c.fill(); } c.beginPath(); c.arc(160, 80, 16, 0.3, 2.8); c.stroke(); scrawl(c, 70, 146, 180, 12); }); // him, by him
    g.add(new T.Mesh(new T.CylinderGeometry(0.304, 0.286, 0.5, 24, 1, true, -1.1, 2.2), label));
    for (const [x, y] of [[-0.3, -0.42], [0.3, -0.4]] as const) g.add(put(part(ball(0.15, 16), LEAF, { line: "thin" }), x, y, 0.12)); // sprouts
    return { instead: true, up: 0.3, put: [["left", turn(put(g, 0.02, 0.42, 0.14), 0, 0.1, 0.08)]] };
  },
  library: () => {
    const book = group(part(box(0.5, 0.62, 0.17, 0.04), CORAL), put(part(box(0.47, 0.56, 0.12, 0.02), PAPER, { line: "none" }), 0.03, 0, 0), put(sheet(0.4, 0.5, (c, w, h) => { c.fillStyle = "#ff6f57"; c.fillRect(0, 0, w, h); c.fillStyle = "#ffe04a"; c.beginPath(); c.arc(w / 2, 100, 56, 0, 7); c.fill(); c.stroke(); c.strokeStyle = "#fff"; scrawl(c, 44, 220, 170, 16); scrawl(c, 74, 272, 110, 16); }, { deep: 0.02, edge: CORAL }), 0, 0, 0.086));
    const pass = group(ribbon(YELLOW, 0.5), put(sheet(0.66, 0.46, (c, w, h) => { c.fillStyle = "#2742a6"; c.fillRect(0, 0, w, 58); words(c, "LIBRARY", w / 2, 32, 50, "#fff"); c.fillStyle = "#83cdff"; c.fillRect(18, 76, 66, 78); scrawl(c, 104, 100, 130); scrawl(c, 104, h - 44, 100); }), 0, -0.68, 0.04));
    return { instead: true, up: 0.5, put: [["left", turn(put(book, 0.04, 0.38, 0.16), -0.1, 0.28, 0.1)], ["torso", put(pass, 0, 1.98, 1.0)]] };
  },

  /* the boss: a bag in one hand, her name round her neck, and a hand free for this */
  agenda: () => {
    const watch = group(put(turn(disc(0.2, 0.09, GOLD), Math.PI / 2, 0, 0), 0, -0.42, 0), put(turn(disc(0.155, 0.1, WHITE, "none"), Math.PI / 2, 0, 0), 0, -0.42, 0.006), put(part(box(0.03, 0.13, 0.02, 0.01), RED, { line: "none", cast: false }), 0, -0.37, 0.06), put(rod(0.05, 0.08, GOLD), 0, -0.2, 0));
    for (const y of [0.02, -0.07, -0.16]) watch.add(put(part(new T.TorusGeometry(0.04, 0.014, 6, 12), GOLD, { line: "none", cast: false }), 0, y, 0));
    return { up: 0.1, put: [["right", turn(put(clipboard(0.8, 1.04, STEEL, (c, w) => { for (const [i, y] of [50, 108, 166, 224, 282].entries()) { words(c, `${i + 1}`, 34, y, 42, "#c22d17"); scrawl(c, 66, y, w - 100 - (i % 2) * 40, 10); } }), -0.06, 0.52, 0.1), -0.12, -0.16, -0.06)], ["right", put(watch, -0.42, 0.62, 0.24)]] };
  },
  certificate: () => {
    const g = group(part(box(1.1, 0.86, 0.1, 0.03), GOLD), put(sheet(0.94, 0.7, (c, w, h) => { c.lineWidth = 6; c.strokeRect(12, 12, w - 24, h - 24); words(c, "1st", w / 2, 58, 64, "#c22d17"); scrawl(c, 48, 106, 166); scrawl(c, 74, 142, 104); }, { deep: 0.02 }), 0, 0, 0.055), put(turn(disc(0.13, 0.06, RED), Math.PI / 2, 0, 0), -0.32, -0.24, 0.09));
    const rosette = group(); for (const s of [-1, 1]) rosette.add(turn(put(part(box(0.13, 0.36, 0.04, 0.01), CORAL, { line: "thin" }), s * 0.09, -0.24, 0), 0, 0, s * 0.25));
    rosette.add(turn(part(new T.CylinderGeometry(0.23, 0.23, 0.08, 12), CORAL), Math.PI / 2, 0, 0), put(turn(disc(0.13, 0.1, YELLOW), Math.PI / 2, 0, 0), 0, 0, 0.01));
    return { up: 0.12, put: [["right", turn(put(g, -0.2, 0.46, 0.16), -0.08, -0.14, -0.05)], ["right", put(rosette, 0.22, 0.8, 0.28)]] };
  },
  quiz: () => {
    const papers = group(); for (let i = 0; i < 3; i++) papers.add(turn(put(sheet(0.8, 0.98, (c, w) => { words(c, "?", w / 2, 104, 190, "#7a4fe0"); for (const y of [212, 250, 288]) scrawl(c, 34, y, 184); }, { deep: 0.05 }), i * 0.05, i * -0.03, i * 0.055), 0, 0, 0.16 - i * 0.1));
    const bell = group(part(new T.SphereGeometry(0.27, 24, 12, 0, 6.3, 0, 1.6), GOLD), put(disc(0.32, 0.07, INK), 0, -0.03, 0), put(rod(0.045, 0.12, GOLD), 0, 0.3, 0), put(part(ball(0.06, 12), GOLD, { line: "thin" }), 0, 0.36, 0));
    return { up: 0.1, put: [["right", turn(put(papers, 0.04, 0.56, 0), -0.1, -0.14, -0.04)], ["right", put(bell, 0, 0.13, 0.34)], ["head", turn(put(pencil(RED), 0.74, 0.18, 0.14), 0.8, 0.2, -0.45)]] };
  },
  parking: () => {
    const g = group(put(rod(0.06, 1.7, STEEL), 0, -0.4, -0.04), put(sheet(1.02, 0.78, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#2742a6"; c.beginPath(); c.roundRect(w / 2 - 34, 14, 68, 68, 12); c.fill(); words(c, "P", w / 2, 50, 62, "#fff"); words(c, "RESERVED", w / 2, 112, 50, "#c22d17"); scrawl(c, 44, 160, 170, 11); }, { edge: WHITE }), 0, 0.48, 0.05));
    return { up: 0.1, put: [["right", turn(put(g, 0.02, 0.42, 0.08), -0.04, -0.16, -0.09)]] };
  },
  gingerbread: () => {
    const BISCUIT = 0xb8702f, g = group(put(part(box(1.16, 0.08, 0.7, 0.03), STEEL), 0, 0, 0), put(part(box(0.86, 0.68, 0.46, 0.03), BISCUIT), 0, 0.38, 0), put(part(box(0.98, 0.1, 0.56, 0.04), WHITE), 0, 0.75, 0));
    for (const [x, y] of [[-0.27, 0.54], [0, 0.54], [0.27, 0.54], [-0.27, 0.26], [0.27, 0.26]] as const) g.add(put(part(box(0.19, 0.18, 0.04, 0.02), YELLOW, { line: "thin", cast: false }), x, y, 0.235));
    g.add(put(part(box(0.2, 0.3, 0.04, 0.02), CORAL, { line: "thin", cast: false }), 0, 0.2, 0.235), put(sheet(0.3, 0.1, (c, _w, h) => scrawl(c, 34, h / 2, 190, 18), { deep: 0.02, edge: WHITE }), 0, 0.41, 0.25));
    for (const [x, c] of [[-0.4, CORAL], [-0.2, LEAF], [0, YELLOW], [0.2, SKY], [0.4, CORAL]] as const) g.add(put(part(ball(0.065, 12), c, { line: "thin", cast: false }), x, 0.84, 0.2)); // sweets along the roof
    return { up: 0.12, put: [["right", turn(put(g, 0, 0.26, 0.18), 0.1, -0.2, -0.03)]] };
  },
};
export const PROP_IDS = Object.keys(PROPS);

/** Dresses them for tonight, and gives back how to undo it. */
export function dress(holder: Holder, tonight?: string | null): { instead: boolean; up: number; undo: () => void } {
  const prop = tonight && Object.hasOwn(PROPS, tonight) ? PROPS[tonight]!() : null;
  for (const [where, thing] of prop?.put ?? []) holder[where].add(thing);
  return {
    instead: Boolean(prop?.instead), up: prop?.up ?? 0,
    undo: () => { for (const [, thing] of prop?.put ?? []) { thing.removeFromParent(); thing.traverse((o) => { if (!(o instanceof T.Mesh)) return; o.geometry.dispose(); const m = o.material as T.Material & { map?: T.Texture }; if (!(m instanceof T.ShaderMaterial)) { m.map?.dispose(); m.dispose(); } }); } }, // the ink's everybody's
  };
}
