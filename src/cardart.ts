import type { Ending, PersonId } from "../shared/game";

/** The pictures on the front of the Christmas cards. Each fills 1080 x 720, and the snow runs down into the white of the card. */

export const INK = "#14213d";
const WHITE = "#fff", CORAL = "#ff6f57", SKY = "#83cdff", YELLOW = "#ffe04a", GREEN = "#2f9e5b", BLUE = "#2742a6", BROWN = "#a9683c", TAN = "#e8b27a", PUD = "#6b3a26";
type C = CanvasRenderingContext2D;
type Path = (c: C) => void;

function shape(c: C, fill: string | null, path: Path, line = 11) {
  c.beginPath();
  path(c);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (line) { c.lineWidth = line; c.strokeStyle = INK; c.lineJoin = c.lineCap = "round"; c.stroke(); }
}
const dot = (c: C, x: number, y: number, r: number, fill = INK, line = 0) => shape(c, fill, (p) => p.arc(x, y, r, 0, 7), line);
const poly = (...xy: number[]): Path => (c) => { for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i]!, xy[i + 1]!); c.closePath(); };
const box = (x: number, y: number, w: number, h: number, r: number): Path => (c) => c.roundRect(x, y, w, h, r);
const oval = (x: number, y: number, rx: number, ry: number, turn = 0): Path => (c) => c.ellipse(x, y, rx, ry, turn, 0, 7);
const at = (c: C, x: number, y: number, turn: number, draw: () => void, size = 1) => { c.save(); c.translate(x, y); c.rotate(turn); c.scale(size, size); draw(); c.restore(); };

/** How they took it. Two eyes and a mouth, on whatever's got a face. */
function face(c: C, x: number, y: number, how: Ending, gap = 46, mouthY: number | null = 62, size = 1) {
  at(c, x, y, 0, () => {
    for (const side of [-1, 1]) {
      const ex = side * gap;
      dot(c, ex, 0, 25, WHITE, 8);
      const look = how === "silent" ? 11 : 0;
      dot(c, ex + look, how === "right" ? -3 : 3, 12);
      if (how === "wrong") { // not impressed
        c.save(); c.beginPath(); c.rect(ex - 32, -34, 64, 33); c.clip(); dot(c, ex, 0, 25, "#ffd9a8", 8); c.restore();
        shape(c, null, (p) => { p.moveTo(ex - 27, -1); p.lineTo(ex + 27, -1); }, 9);
      }
      if (how === "caught") shape(c, null, (p) => { p.moveTo(ex - 26, side < 0 ? -34 : -52); p.lineTo(ex + 26, side < 0 ? -28 : -58); }, 10);
    }
    if (mouthY === null) return; // it's got a beak
    if (how === "right") shape(c, "#8d1f2d", (p) => { p.moveTo(-34, mouthY - 10); p.quadraticCurveTo(0, mouthY + 48, 34, mouthY - 10); p.closePath(); }, 8);
    else if (how === "silent") shape(c, "#8d1f2d", oval(8, mouthY + 6, 10, 13), 8);
    else shape(c, null, (p) => { p.moveTo(-26, mouthY + (how === "caught" ? 8 : 6)); p.quadraticCurveTo(0, mouthY + (how === "caught" ? 0 : -6), 28, mouthY + (how === "caught" ? -4 : 10)); }, 9);
  }, size);
}

function hat(c: C, x: number, y: number, turn: number, size: number) {
  at(c, x, y, turn, () => {
    shape(c, CORAL, (p) => { p.moveTo(-92, 0); p.quadraticCurveTo(-60, -150, 50, -158); p.quadraticCurveTo(120, -150, 142, -62); p.quadraticCurveTo(96, -104, 70, -84); p.quadraticCurveTo(92, -40, 92, 0); p.closePath(); });
    dot(c, 144, -48, 27, WHITE, 11);
    shape(c, WHITE, box(-112, -20, 224, 48, 24));
  }, size);
}
function holly(c: C, x: number, y: number, size: number) {
  at(c, x, y, 0, () => {
    for (const side of [-1, 1]) at(c, side * 34, -6, side * 0.35, () => shape(c, GREEN, (p) => { p.moveTo(-42, 0); p.quadraticCurveTo(-24, -8, -20, -24); p.quadraticCurveTo(0, -10, 20, -24); p.quadraticCurveTo(26, -8, 44, 0); p.quadraticCurveTo(26, 8, 20, 24); p.quadraticCurveTo(0, 10, -20, 24); p.quadraticCurveTo(-24, 8, -42, 0); }, 9));
    dot(c, -10, 6, 13, CORAL, 8); dot(c, 13, 8, 13, CORAL, 8); dot(c, 1, -12, 13, CORAL, 8);
  }, size);
}
function sky(c: C, colour: string, ground: [number, number, number]) {
  c.fillStyle = colour;
  c.fillRect(0, 0, 1080, 760);
  // Snow in the same places every time, and none on the title.
  for (let i = 0; i < 46; i++) dot(c, (i * 397 + 60) % 1080, 215 + ((i * 211) % 420), 5 + (i % 4) * 2.4, WHITE);
  const [a, b, d] = ground;
  shape(c, WHITE, (p) => { p.moveTo(-20, a); p.bezierCurveTo(240, a - 70, 380, b + 30, 580, b); p.bezierCurveTo(780, b - 34, 900, d - 40, 1100, d); p.lineTo(1100, 1500); p.lineTo(-20, 1500); });
}

/** Next door's wheelie bin, dressed up, and the traffic cone he's fond of. */
function bin(c: C, how: Ending) {
  sky(c, SKY, [600, 610, 590]);
  // the fence
  for (let x = -14; x < 1080; x += 96) if (x < 300 || x > 690) shape(c, TAN, poly(x, 640, x, 410, x + 40, 366, x + 80, 410, x + 80, 640));
  for (const [x, w] of [[-20, 408], [738, 380]] as const) shape(c, TAN, box(x, 470, w, 34, 6));
  // the snow in front of it
  shape(c, WHITE, (p) => { p.moveTo(-20, 622); p.quadraticCurveTo(120, 584, 300, 634); p.quadraticCurveTo(560, 690, 780, 632); p.quadraticCurveTo(940, 590, 1100, 626); p.lineTo(1100, 1500); p.lineTo(-20, 1500); });
  // bin
  at(c, 512, 0, -0.03, () => {
    dot(c, -112, 668, 34, INK); dot(c, 112, 668, 34, INK); dot(c, -112, 668, 12, WHITE); dot(c, 112, 668, 12, WHITE);
    shape(c, GREEN, poly(-158, 352, 158, 352, 128, 672, -128, 672));
    shape(c, "#25834a", box(-182, 312, 364, 54, 20));
    face(c, 0, 438, how, 52, 66, 1.12);
    // tinsel
    c.save();
    for (let i = 0; i <= 22; i++) { const t = i / 22, x = -146 + 292 * t, y = 566 + Math.sin(t * Math.PI) * 52; dot(c, x, y, 17, i % 2 ? YELLOW : CORAL, 7); }
    c.restore();
    hat(c, -8, 306, -0.1, 0.92);
  });
  // cone
  at(c, 838, 660, 0.07, () => {
    shape(c, CORAL, poly(-74, 0, -22, -206, 22, -206, 74, 0));
    shape(c, WHITE, poly(-56, -74, -42, -128, 42, -128, 56, -74));
    shape(c, CORAL, box(-104, -14, 208, 36, 12));
    shape(c, YELLOW, (p) => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 21 : 48, a = (i * Math.PI) / 5 - Math.PI / 2; p.lineTo(Math.cos(a) * r, -232 + Math.sin(a) * r); } p.closePath(); }, 9);
    for (const [x, y, f] of [[-32, -44, SKY], [6, -36, YELLOW], [40, -46, GREEN]] as const) dot(c, x, y, 13, f, 7);
  });
  // your slippers, or his
  for (const [x, turn] of [[196, -0.1], [270, 0.06]] as const) at(c, x, 678, turn, () => {
    shape(c, BLUE, (p) => { p.moveTo(-36, 16); p.quadraticCurveTo(-46, -40, 0, -42); p.quadraticCurveTo(46, -40, 36, 16); p.closePath(); }, 9);
    dot(c, 0, -34, 15, WHITE, 7);
  });
}

/** A reindeer, benching two Christmas puddings. */
function lift(c: C, how: Ending) {
  sky(c, CORAL, [626, 640, 620]);
  c.save();
  c.translate(0, 34);
  // body
  shape(c, BROWN, (p) => { p.moveTo(396, 690); p.quadraticCurveTo(372, 520, 460, 474); p.lineTo(620, 474); p.quadraticCurveTo(708, 520, 684, 690); p.closePath(); });
  shape(c, YELLOW, (p) => { p.moveTo(446, 690); p.lineTo(440, 560); p.quadraticCurveTo(480, 540, 474, 482); p.lineTo(500, 476); p.quadraticCurveTo(540, 530, 580, 476); p.lineTo(606, 482); p.quadraticCurveTo(600, 540, 640, 560); p.lineTo(634, 690); p.closePath(); });
  // bar and puddings
  const y = 316;
  shape(c, "#c9d3ea", box(96, y - 13, 888, 26, 13), 10);
  for (const x of [166, 914]) {
    dot(c, x, y, 112, PUD, 12);
    for (const [dx, dy] of [[-52, 34], [10, 62], [54, 30], [-14, 22], [-64, -8], [66, -14]] as const) dot(c, x + dx, y + dy, 9, "#3a1d12");
    shape(c, WHITE, (p) => { p.moveTo(x - 103, y - 42); p.quadraticCurveTo(x - 84, y + 14, x - 52, y - 22); p.quadraticCurveTo(x - 30, y + 44, x + 2, y - 14); p.quadraticCurveTo(x + 30, y + 26, x + 50, y - 20); p.quadraticCurveTo(x + 84, y + 6, x + 103, y - 42); p.quadraticCurveTo(x + 66, y - 112, x, y - 112); p.quadraticCurveTo(x - 66, y - 112, x - 103, y - 42); }, 10);
    holly(c, x, y - 112, 0.92);
  }
  // arms, bent and big
  for (const s of [-1, 1]) at(c, 540, 0, 0, () => {
    c.scale(s, 1);
    shape(c, BROWN, (p) => { p.moveTo(110, 494); p.quadraticCurveTo(196, 474, 222, 548); p.quadraticCurveTo(284, 560, 292, 490); p.lineTo(270, y + 20); p.lineTo(210, y + 20); p.lineTo(214, 454); p.quadraticCurveTo(160, 424, 96, 474); });
    shape(c, "#5b3420", box(196, y - 36, 88, 70, 24));
  });
  // antlers
  for (const s of [-1, 1]) at(c, 540, 0, 0, () => {
    c.scale(s, 1);
    const antler: Path = (p) => { p.moveTo(48, 272); p.quadraticCurveTo(70, 214, 128, 196); p.moveTo(78, 226); p.lineTo(66, 176); p.moveTo(104, 206); p.lineTo(150, 236); };
    shape(c, null, antler, 38);
    c.beginPath(); antler(c); c.lineWidth = 18; c.strokeStyle = TAN; c.stroke();
    shape(c, BROWN, oval(118, 322, 46, 23, -0.35));
  });
  // head
  shape(c, BROWN, oval(540, 360, 98, 112));
  shape(c, TAN, oval(540, 424, 82, 58));
  face(c, 540, 334, how, 40, 106, 0.98);
  dot(c, 540, 392, 27, "#e8332a", 10);
  dot(c, 531, 383, 7, WHITE);
  // sweatband
  shape(c, WHITE, (p) => { p.moveTo(452, 306); p.quadraticCurveTo(540, 256, 628, 306); p.lineTo(618, 276); p.quadraticCurveTo(540, 226, 462, 276); p.closePath(); }, 10);
  // the effort
  for (const [x, yy, t] of [[398, 268, -0.5], [682, 268, 0.5], [368, 244, -0.7]] as const) at(c, x, yy, t, () => shape(c, SKY, (p) => { p.moveTo(0, -24); p.quadraticCurveTo(20, 8, 0, 14); p.quadraticCurveTo(-20, 8, 0, -24); }, 7));
  c.restore();
  shape(c, WHITE, (p) => { p.moveTo(-20, 676); p.quadraticCurveTo(300, 640, 540, 672); p.quadraticCurveTo(800, 700, 1100, 664); p.lineTo(1100, 1500); p.lineTo(-20, 1500); });
}

/** A robin with a clipboard, marking a snowman. */
function marking(c: C, how: Ending) {
  sky(c, BLUE, [600, 630, 606]);
  // the snowman, nervous
  at(c, 330, 0, 0, () => {
    shape(c, null, (p) => { p.moveTo(-104, 470); p.lineTo(-206, 404); p.moveTo(-176, 424); p.lineTo(-186, 376); p.moveTo(104, 470); p.lineTo(196, 420); p.moveTo(170, 434); p.lineTo(204, 460); }, 14);
    shape(c, "#f4f8ff", oval(0, 556, 148, 128));
    shape(c, "#f4f8ff", oval(0, 366, 100, 94));
    shape(c, SKY, (p) => { p.moveTo(-90, 424); p.quadraticCurveTo(0, 478, 90, 424); p.lineTo(96, 456); p.quadraticCurveTo(0, 512, -96, 456); p.closePath(); });
    shape(c, SKY, poly(34, 474, 82, 460, 98, 566, 52, 574));
    for (const y of [540, 596]) dot(c, -14, y, 12);
    dot(c, -30, 346, 12); dot(c, 42, 346, 12);
    shape(c, "#ff9a3d", poly(6, 362, 92, 384, 6, 396), 9);
    shape(c, null, (p) => { p.moveTo(-34, 410); p.quadraticCurveTo(-18, 398, -4, 410); p.quadraticCurveTo(10, 420, 24, 408); }, 8);
    shape(c, INK, box(-74, 196, 148, 92, 10)); shape(c, INK, box(-116, 276, 232, 22, 11)); shape(c, CORAL, box(-74, 250, 148, 26, 2), 0);
    // sweat
    shape(c, SKY, (p) => { p.moveTo(-122, 300); p.quadraticCurveTo(-100, 334, -122, 340); p.quadraticCurveTo(-144, 334, -122, 300); }, 7);
  });
  // the robin
  at(c, 744, 0, 0, () => {
    shape(c, null, (p) => { p.moveTo(-36, 630); p.lineTo(-40, 682); p.lineTo(-74, 688); p.moveTo(36, 630); p.lineTo(40, 682); p.lineTo(6, 688); }, 12);
    shape(c, "#7d4d30", poly(136, 566, 246, 628, 212, 660, 104, 624));
    shape(c, "#8f5b3a", oval(0, 480, 172, 168));
    shape(c, CORAL, (p) => { p.moveTo(-160, 428); p.quadraticCurveTo(-150, 640, 0, 646); p.quadraticCurveTo(150, 640, 152, 428); p.quadraticCurveTo(60, 350, 0, 392); p.quadraticCurveTo(-60, 350, -160, 428); }, 10);
    shape(c, WHITE, (p) => { p.moveTo(-104, 600); p.quadraticCurveTo(0, 560, 104, 600); p.quadraticCurveTo(60, 646, 0, 646); p.quadraticCurveTo(-60, 646, -104, 600); }, 0);
    face(c, -12, 410, how, 50, null, 1.05);
    // reading glasses
    for (const s of [-1, 1]) shape(c, null, (p) => p.arc(-12 + s * 52, 410, 41, 0, 7), 10);
    shape(c, null, (p) => { p.moveTo(-23, 404); p.quadraticCurveTo(-12, 396, -1, 404); }, 9);
    shape(c, YELLOW, poly(-38, 454, 14, 454, -14, 496), 10);
    // wing and clipboard
    at(c, -128, 556, -0.13, () => {
      shape(c, TAN, box(-70, -96, 140, 178, 12));
      shape(c, WHITE, box(-54, -74, 108, 142, 4), 7);
      shape(c, "#c9d3ea", box(-30, -112, 60, 30, 8), 8);
      c.fillStyle = how === "right" ? "#1c7a43" : "#c22d17"; c.font = '400 60px "Bagel Fat One", sans-serif'; c.textAlign = "center"; c.textBaseline = "alphabetic";
      c.fillText(how === "right" ? "7" : how === "silent" ? "?" : "4", 0, 2);
      shape(c, null, (p) => { p.moveTo(-32, 20); p.lineTo(32, 20); }, 6);
      c.fillStyle = INK; c.font = '400 34px "Bagel Fat One", sans-serif'; c.fillText("10", 0, 54);
    });
    shape(c, "#7d4d30", (p) => { p.moveTo(150, 452); p.quadraticCurveTo(60, 480, -38, 566); p.quadraticCurveTo(-76, 600, -50, 616); p.quadraticCurveTo(90, 632, 158, 540); p.closePath(); });
    holly(c, 46, 312, 0.95);
  });
}

export const FRONTS: Record<PersonId, { title: string; draw: (c: C, how: Ending) => void; /** For anybody who can't see it. */ says: string }> = {
  neighbour: { title: "Merry Binmas", draw: bin, says: "A wheelie bin in a Santa hat, next to a decorated traffic cone" },
  gym: { title: "Merry Liftmas", draw: lift, says: "A reindeer lifting a bar with a Christmas pudding on each end" },
  boss: { title: "Season’s Regards", draw: marking, says: "A robin with a clipboard, giving a snowman marks out of ten" },
};
