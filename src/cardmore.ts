import type { Ending, PersonId } from "../shared/game";
import { at, box, dot, FIRST, face, hat, holly, INK, oval, poly, shape, sky, WHITE, type C, type Path } from "./cardart";

/** The other fronts, in the order they're listed in shared/fronts.ts. Same rules: 1080 x 720, and the snow runs down into the white. */

const CORAL = "#ff6f57", SKY = "#83cdff", YELLOW = "#ffe04a", GREEN = "#2f9e5b", LEAF = "#4db56f", BLUE = "#2742a6", NIGHT = "#33307f", BROWN = "#a9683c", TAN = "#e8b27a", PINK = "#ffb3c7", ICE = "#d9efff", GREY = "#c9d3ea", LILAC = "#c9a2ff", PURPLE = "#7a4bd0", ORANGE = "#ff9a3d", RED = "#c22d17", TEA = "#b8672e";
type Draw = (c: C, how: Ending) => void;

/** Snow in front, so whoever it is stands in it. */
const drift = (c: C, a: number, b: number, d: number) => shape(c, WHITE, (p) => { p.moveTo(-20, a); p.quadraticCurveTo(260, a - 40, 540, b); p.quadraticCurveTo(820, b + 34, 1100, d); p.lineTo(1100, 1500); p.lineTo(-20, 1500); });
const star = (c: C, x: number, y: number, size: number) => at(c, x, y, 0, () => shape(c, YELLOW, (p) => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 22 : 50, a = (i * Math.PI) / 5 - Math.PI / 2; p.lineTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); }), size);
/** A line in one colour, with no ink. */
const line = (c: C, colour: string, wide: number, path: Path) => { c.beginPath(); path(c); c.lineWidth = wide; c.strokeStyle = colour; c.lineCap = c.lineJoin = "round"; c.stroke(); };
/** And one with an ink edge: arms, ropes, handles. */
const limb = (c: C, colour: string, wide: number, path: Path) => { line(c, INK, wide + 22, path); line(c, colour, wide, path); };
const letters = (c: C, text: string, x: number, y: number, size: number, fill = INK) => { c.fillStyle = fill; c.font = `400 ${size}px "Bagel Fat One", sans-serif`; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillText(text, x, y); };
const gift = (c: C, x: number, y: number, w: number, h: number, fill: string, ribbon: string, turn = 0) => at(c, x, y, turn, () => {
  shape(c, fill, box(-w / 2, -h, w, h, 10)); shape(c, ribbon, box(-13, -h, 26, h, 0), 8);
  for (const s of [-1, 1]) shape(c, ribbon, oval(s * 26, -h - 14, 27, 16, s * -0.4), 8);
});
const bulbs = (c: C, spots: [number, number][]) => spots.forEach(([x, y], i) => dot(c, x, y, 15, [YELLOW, CORAL, SKY, PINK][i % 4], 8));
/** The effort. */
const sweat = (c: C, drops: [number, number, number][]) => { for (const [x, y, turn] of drops) at(c, x, y, turn, () => shape(c, SKY, (p) => { p.moveTo(0, -24); p.quadraticCurveTo(20, 8, 0, 14); p.quadraticCurveTo(-20, 8, 0, -24); }, 7)); };
const glasses = (c: C, x: number, y: number, gap: number, r: number) => { for (const s of [-1, 1]) shape(c, null, (p) => p.arc(x + s * gap, y, r, 0, 7), 10); shape(c, null, (p) => { p.moveTo(x - gap + r, y - 6); p.quadraticCurveTo(x, y - 14, x + gap - r, y - 6); }, 9); };

/** The hedge he won't let anybody else touch. */
function hedge(c: C, how: Ending) {
  sky(c, LILAC, [610, 620, 600]);
  // Clouds of leaves, all inked first so they join up.
  const leaves: [number, number, number][] = [[360, 560, 84], [440, 596, 84], [540, 604, 90], [640, 590, 84], [700, 540, 84], [400, 500, 80], [500, 510, 92], [600, 510, 92], [330, 400, 76], [300, 330, 70], [380, 340, 84], [410, 420, 80], [250, 384, 56]];
  for (const s of [-1, 1]) limb(c, BROWN, 20, (p) => { p.moveTo(340 + s * 40, 290); p.quadraticCurveTo(340 + s * 76, 240, 340 + s * 128, 222); p.moveTo(340 + s * 84, 244); p.lineTo(340 + s * 82, 196); });
  for (const x of [400, 660]) shape(c, BROWN, box(x - 20, 600, 40, 100, 6));
  for (const [x, y, r] of leaves) dot(c, x, y, r + 7, INK);
  for (const [x, y, r] of leaves) dot(c, x, y, r - 4, GREEN);
  for (const [x, y] of [[470, 560], [560, 580], [650, 560], [420, 610], [360, 480], [690, 600], [600, 450]] as const) shape(c, null, (p) => p.arc(x, y, 24, 0.4, 2.2), 8);
  face(c, 330, 340, how, 48, 104, 1.05);
  dot(c, 318, 404, 27, CORAL, 10); dot(c, 309, 395, 7, WHITE);
  bulbs(c, [[430, 480], [486, 504], [548, 510], [610, 498], [668, 470], [724, 496]]);
  star(c, 768, 456, 0.75);
  // his shears, and what's come off
  at(c, 890, 560, 0.32, () => {
    for (const s of [-1, 1]) { shape(c, GREY, poly(s * 6, 0, s * 46, -210, s * 12, -220, s * -14, -10)); limb(c, CORAL, 20, (p) => { p.moveTo(s * -6, 0); p.quadraticCurveTo(s * -60, 40, s * -44, 96); }); }
    dot(c, 0, -6, 15, YELLOW, 9);
  });
  drift(c, 664, 676, 650);
  for (const [x, y, t] of [[770, 690, 0.4], [250, 688, -0.5], [838, 712, -0.2], [176, 706, 0.6]] as const) shape(c, LEAF, oval(x, y, 24, 12, t), 7);
}

/** It didn't fit, and it's not happy about it. Unless you got his name right. */
function letterbox(c: C, how: Ending) {
  c.fillStyle = CORAL; c.fillRect(0, 0, 1080, 760);
  for (const [x, y] of [[80, 240], [150, 300], [70, 420], [140, 540], [950, 250], [1010, 330], [930, 460], [1000, 560]] as const) line(c, "#d9523d", 10, box(x - 48, y - 20, 96, 40, 6)); // bricks, a few at a time
  shape(c, WHITE, box(216, 186, 648, 600, 14)); shape(c, BLUE, box(258, 200, 564, 600, 8));
  for (const x of [300, 580]) shape(c, "#3a59c9", box(x, 236, 200, 96, 8), 9);
  shape(c, YELLOW, box(300, 362, 480, 70, 16)); // the flap it's holding open
  const up = how === "right" ? -110 : 80;
  at(c, 540, 506, -0.05, () => {
    for (const s of [-1, 1]) limb(c, TAN, 20, (p) => { p.moveTo(s * 196, 24); p.quadraticCurveTo(s * 262, up, s * 286, up * 0.6); });
    shape(c, TAN, box(-204, -116, 408, 246, 16));
    shape(c, "#f6d5a4", box(-204, -116, 408, 52, 14), 9);
    shape(c, CORAL, box(-30, -116, 60, 52, 0), 8);
    face(c, 0, 6, how, 62, 66, 1.15);
    at(c, 142, 84, 0.1, () => { shape(c, WHITE, box(-46, -26, 92, 54, 5), 7); line(c, INK, 6, (p) => { p.moveTo(-28, -6); p.lineTo(28, -6); p.moveTo(-28, 12); p.lineTo(8, 12); }); });
    hat(c, -120, -112, -0.12, 0.72);
  });
  // the pen, on its string
  line(c, INK, 7, (p) => { p.moveTo(846, 300); p.quadraticCurveTo(960, 420, 906, 520); });
  at(c, 896, 570, 0.3, () => { shape(c, YELLOW, box(-17, -64, 34, 110, 8)); shape(c, TAN, poly(-17, 46, 17, 46, 0, 84), 9); });
  drift(c, 676, 690, 668);
}

/** He'll have one if you're having one. */
function teapot(c: C, how: Ending) {
  sky(c, "#ffc83d", [606, 620, 610]);
  line(c, TEA, 24, (p) => { p.moveTo(190, 384); p.quadraticCurveTo(136, 440, 138, 600); });
  limb(c, CORAL, 34, (p) => { p.moveTo(690, 420); p.bezierCurveTo(840, 360, 850, 580, 690, 570); });
  shape(c, CORAL, (p) => { p.moveTo(350, 600); p.quadraticCurveTo(250, 550, 236, 440); p.lineTo(176, 400); p.lineTo(206, 350); p.lineTo(300, 392); p.quadraticCurveTo(310, 440, 380, 460); p.closePath(); });
  shape(c, CORAL, oval(510, 500, 220, 176));
  c.save(); c.beginPath(); c.ellipse(510, 500, 214, 170, 0, 0, 7); c.clip();
  shape(c, WHITE, box(240, 588, 540, 34, 0), 8);
  for (let x = 292; x < 760; x += 62) dot(c, x, 646, 15, YELLOW, 7);
  c.restore();
  face(c, 510, 446, how, 60, 72, 1.25);
  // a bobble hat for a lid
  shape(c, BLUE, (p) => { p.moveTo(360, 354); p.quadraticCurveTo(380, 224, 510, 220); p.quadraticCurveTo(640, 224, 660, 354); p.closePath(); });
  for (const x of [430, 510, 590]) line(c, INK, 7, (p) => { p.moveTo(510 + (x - 510) * 0.6, 250); p.lineTo(x, 330); });
  shape(c, "#3a59c9", box(342, 326, 336, 50, 24)); dot(c, 510, 214, 32, WHITE, 11);
  drift(c, 672, 686, 660);
  // the cup, and the biscuits he's brought round
  limb(c, WHITE, 13, (p) => { p.moveTo(212, 612); p.quadraticCurveTo(272, 610, 250, 656); p.quadraticCurveTo(238, 676, 200, 672); });
  shape(c, WHITE, (p) => { p.moveTo(54, 584); p.lineTo(222, 584); p.quadraticCurveTo(220, 706, 138, 708); p.quadraticCurveTo(56, 706, 54, 584); p.closePath(); });
  shape(c, TEA, oval(138, 586, 82, 17), 9);
  for (const [x, y] of [[846, 640], [942, 658]] as const) { dot(c, x, y, 58, TAN, 11); for (const [dx, dy] of [[-22, -18], [14, -26], [26, 14], [-10, 20], [-34, 12]] as const) dot(c, x + dx, y + dy, 8, "#6b3a26"); }
}

/** Been there since August. He's caught a bauble. */
function gnome(c: C, how: Ending) {
  sky(c, "#7ed3c0", [560, 580, 566]);
  for (const [x, s] of [[900, 0.8], [1010, 1]] as const) at(c, x, 570, 0, () => { shape(c, BROWN, box(-16, -20, 32, 60, 4)); for (const [y, w] of [[0, 96], [-70, 76], [-134, 52]] as const) shape(c, GREEN, poly(-w, y, w, y, 0, y - 110)); shape(c, WHITE, poly(-22, -200, 22, -200, 0, -244), 9); }, s);
  drift(c, 620, 606, 610);
  shape(c, ICE, oval(748, 662, 236, 52)); shape(c, BLUE, oval(748, 662, 100, 25), 10);
  // rod and catch
  limb(c, BROWN, 13, (p) => { p.moveTo(486, 556); p.quadraticCurveTo(600, 330, 748, 292); });
  line(c, INK, 6, (p) => { p.moveTo(748, 292); p.lineTo(748, 470); });
  shape(c, YELLOW, box(732, 460, 32, 30, 6), 9); dot(c, 748, 538, 54, CORAL, 11); line(c, WHITE, 11, (p) => p.arc(748, 538, 32, 3.4, 4.5));
  sweat(c, [[700, 616, 0], [798, 620, 0]]);
  // him
  for (const x of [276, 420]) shape(c, INK, box(x - 58, 634, 116, 54, 26));
  shape(c, BLUE, (p) => { p.moveTo(214, 654); p.quadraticCurveTo(210, 440, 348, 430); p.quadraticCurveTo(486, 440, 482, 654); p.closePath(); });
  shape(c, INK, box(218, 586, 262, 30, 0), 0); shape(c, YELLOW, box(322, 576, 52, 50, 6), 9);
  shape(c, "#ffc79c", oval(348, 414, 116, 96));
  shape(c, WHITE, (p) => { p.moveTo(230, 420); p.quadraticCurveTo(238, 600, 348, 626); p.quadraticCurveTo(458, 600, 466, 420); p.quadraticCurveTo(430, 476, 348, 462); p.quadraticCurveTo(266, 476, 230, 420); p.closePath(); });
  face(c, 348, 396, how, 46, 112, 1);
  shape(c, ORANGE, oval(348, 446, 32, 26), 10);
  shape(c, CORAL, (p) => { p.moveTo(218, 372); p.quadraticCurveTo(268, 226, 398, 200); p.quadraticCurveTo(388, 260, 478, 372); p.quadraticCurveTo(348, 326, 218, 372); p.closePath(); });
  dot(c, 402, 206, 22, WHITE, 10); dot(c, 484, 560, 32, "#ffc79c", 11);
  drift(c, 690, 718, 712);
}

/** Small, green, and hasn't missed a session. */
function sprout(c: C, how: Ending) {
  sky(c, "#ffb02e", [620, 640, 612]);
  for (const s of [-1, 1]) at(c, 540, 0, 0, () => { // two enormous arms
    c.scale(s, 1);
    shape(c, LEAF, (p) => { p.moveTo(120, 560); p.quadraticCurveTo(190, 610, 300, 590); p.quadraticCurveTo(410, 560, 384, 440); p.lineTo(392, 372); p.lineTo(306, 364); p.lineTo(300, 440); p.quadraticCurveTo(260, 380, 200, 430); p.quadraticCurveTo(170, 470, 120, 470); p.closePath(); });
    shape(c, LEAF, box(286, 292, 126, 98, 40));
    for (const y of [322, 352]) line(c, INK, 9, (p) => { p.moveTo(294, y); p.lineTo(332, y); });
    line(c, INK, 9, (p) => p.arc(240, 500, 48, 3.7, 5.6));
    shape(c, WHITE, box(294, 394, 106, 34, 10), 10); line(c, CORAL, 10, (p) => { p.moveTo(306, 411); p.lineTo(388, 411); });
  });
  for (const x of [480, 604]) shape(c, LEAF, box(x - 26, 640, 52, 70, 10));
  dot(c, 540, 480, 186, GREEN, 12);
  for (const s of [-1, 1]) at(c, 540, 0, 0, () => { // its outer leaves, open like a coat
    c.scale(s, 1);
    shape(c, LEAF, (p) => { p.moveTo(0, 292); p.quadraticCurveTo(190, 330, 186, 500); p.quadraticCurveTo(170, 640, 66, 666); p.quadraticCurveTo(150, 460, 0, 292); p.closePath(); }, 10);
    line(c, INK, 7, (p) => { p.moveTo(100, 366); p.quadraticCurveTo(160, 450, 128, 566); });
  });
  face(c, 540, 456, how, 50, 76, 1.2);
  shape(c, WHITE, (p) => { p.moveTo(374, 398); p.quadraticCurveTo(540, 336, 706, 398); p.lineTo(690, 354); p.quadraticCurveTo(540, 296, 390, 354); p.closePath(); });
  holly(c, 540, 290, 1.15);
  for (const [x, y, t] of [[96, 330, -0.6], [984, 330, 0.6], [70, 410, -1], [1010, 410, 1]] as const) at(c, x, y, t, () => line(c, INK, 12, (p) => { p.moveTo(0, 0); p.lineTo(0, -44); }));
  drift(c, 684, 694, 672);
}

/** Personal best. It's all water, but still. */
function snowlift(c: C, how: Ending) {
  sky(c, "#4a6fe3", [600, 620, 600]);
  const y = how === "wrong" ? 330 : 284, lean = how === "wrong" ? 0.09 : 0; // it slips a bit, if you've got it wrong
  at(c, 540, y, lean, () => {
    limb(c, GREY, 18, (p) => { p.moveTo(-300, 0); p.lineTo(300, 0); });
    for (const x of [-318, 318]) { dot(c, x, 0, 84, "#f4f8ff", 12); for (const a of [0.5, 3.6]) line(c, GREY, 11, (p) => p.arc(x, 0, 54, a, a + 0.9)); }
    for (const x of [-214, 214]) shape(c, CORAL, box(x - 15, -44, 30, 88, 9), 10);
  });
  for (const s of [-1, 1]) { const top = y + s * lean * 150; limb(c, BROWN, 12, (p) => { p.moveTo(540 + s * 90, 530); p.quadraticCurveTo(540 + s * 200, 480, 540 + s * 150, top); p.moveTo(540 + s * 152, top + 8); p.lineTo(540 + s * 116, top - 24); }); }
  shape(c, "#f4f8ff", oval(540, 604, 176, 128)); shape(c, "#f4f8ff", oval(540, 432, 118, 104));
  shape(c, YELLOW, (p) => { p.moveTo(456, 520); p.quadraticCurveTo(540, 580, 624, 520); p.lineTo(650, 700); p.lineTo(430, 700); p.closePath(); });
  letters(c, "BRRR", 540, 646, 56);
  shape(c, CORAL, (p) => { p.moveTo(428, 392); p.quadraticCurveTo(540, 338, 652, 392); p.lineTo(636, 354); p.quadraticCurveTo(540, 306, 444, 354); p.closePath(); }, 10);
  face(c, 540, 418, how, 46, 82, 1);
  shape(c, ORANGE, poly(530, 436, 628, 460, 530, 472), 10);
  sweat(c, [[396, 400, -0.5], [686, 400, 0.5], [372, 470, -0.7], [708, 470, 0.7]]);
  drift(c, 676, 690, 664);
}

/** He heard a snap, and carried on. */
function ginger(c: C, how: Ending) {
  sky(c, "#ff8fa8", [610, 630, 604]);
  const G = "#d08a48", icing = (path: Path) => line(c, WHITE, 13, path);
  const cane: Path = (p) => { p.moveTo(820, 660); p.lineTo(820, 336); p.quadraticCurveTo(820, 240, 906, 240); p.quadraticCurveTo(984, 244, 980, 320); };
  limb(c, WHITE, 42, cane);
  c.save(); c.beginPath(); cane(c); c.setLineDash([34, 34]); c.lineCap = "butt"; c.lineWidth = 42; c.strokeStyle = CORAL; c.stroke(); c.restore();
  // Him: inked first, then filled, so it's all one biscuit.
  for (const [wide, colour] of [[24, INK], [0, G]] as const) {
    line(c, colour, 104 + wide, (p) => { p.moveTo(480, 530); p.lineTo(650, 510); p.lineTo(780, 462); p.moveTo(480, 530); p.lineTo(330, 550); p.lineTo(240, 480); p.moveTo(480, 570); p.lineTo(420, 690); p.moveTo(480, 570); p.lineTo(556, 690); });
    dot(c, 480, 360, 130 + wide / 2, colour);
  }
  icing((p) => { p.moveTo(206, 512); p.lineTo(232, 500); p.lineTo(236, 470); p.lineTo(266, 456); });
  for (const [i, y] of [520, 584].entries()) dot(c, 480, y, 17, i ? GREEN : CORAL, 8);
  face(c, 480, 346, how, 50, 72, 1.2);
  icing((p) => { p.moveTo(386, 296); p.quadraticCurveTo(410, 262, 440, 280); p.quadraticCurveTo(480, 240, 520, 280); p.quadraticCurveTo(550, 262, 574, 296); });
  // where it went, and what they've done about it
  for (const t of [0.7, -0.8]) at(c, 336, 548, t, () => { shape(c, "#ffe3c2", box(-66, -20, 132, 40, 20), 9); shape(c, "#f2b98a", box(-20, -20, 40, 40, 0), 6); });
  for (const y of [440, 484]) limb(c, G, 20, (p) => { p.moveTo(786, y); p.lineTo(842, y); });
  drift(c, 694, 706, 688);
  for (const [x, y, r] of [[206, 704, 10], [256, 714, 7], [170, 720, 7]] as const) dot(c, x, y, r, G, 7);
}

/** Legs, mostly. */
function sleigh(c: C, how: Ending) {
  sky(c, "#8f7bff", [600, 620, 600]);
  gift(c, 752, 380, 128, 96, GREEN, YELLOW, 0.06); gift(c, 640, 500, 130, 130, YELLOW, CORAL, -0.05); gift(c, 868, 500, 140, 104, SKY, WHITE, 0.04); gift(c, 752, 504, 118, 108, PINK, BLUE);
  shape(c, CORAL, (p) => { p.moveTo(520, 366); p.quadraticCurveTo(500, 330, 466, 350); p.lineTo(510, 540); p.quadraticCurveTo(520, 594, 580, 594); p.lineTo(870, 594); p.quadraticCurveTo(990, 584, 1000, 440); p.quadraticCurveTo(964, 396, 936, 442); p.quadraticCurveTo(920, 476, 860, 476); p.lineTo(590, 476); p.quadraticCurveTo(540, 466, 520, 366); p.closePath(); });
  line(c, YELLOW, 11, (p) => { p.moveTo(562, 540); p.quadraticCurveTo(740, 560, 920, 516); });
  limb(c, YELLOW, 13, (p) => { p.moveTo(620, 602); p.lineTo(620, 652); p.moveTo(850, 602); p.lineTo(850, 652); p.moveTo(540, 656); p.lineTo(940, 656); p.quadraticCurveTo(1022, 654, 1020, 586); });
  // the penguin, leaning into it
  at(c, 300, 664, 0.24, () => {
    for (const [x, y] of [[-70, 8], [44, 18]] as const) shape(c, ORANGE, oval(x, y, 58, 23));
    shape(c, "#2d3561", oval(0, -166, 142, 190));
    shape(c, WHITE, (p) => { p.moveTo(30, 6); p.quadraticCurveTo(-90, -20, -70, -160); p.quadraticCurveTo(-90, -300, -10, -300); p.quadraticCurveTo(34, -300, 36, -270); p.quadraticCurveTo(44, -300, 84, -296); p.quadraticCurveTo(136, -260, 128, -150); p.quadraticCurveTo(120, -10, 30, 6); p.closePath(); }, 9);
    face(c, 34, -236, how, 44, null, 1.05);
    shape(c, ORANGE, how === "right" ? poly(6, -200, 96, -192, 14, -160) : poly(6, -200, 92, -184, 10, -172), 10);
    if (how === "right") line(c, INK, 6, (p) => { p.moveTo(16, -181); p.lineTo(72, -184); });
    shape(c, YELLOW, (p) => { p.moveTo(-128, -270); p.quadraticCurveTo(0, -322, 128, -274); p.lineTo(108, -314); p.quadraticCurveTo(0, -366, -104, -308); p.closePath(); }, 10);
    limb(c, "#2d3561", 36, (p) => { p.moveTo(70, -130); p.quadraticCurveTo(150, -120, 196, -196); });
  });
  for (const y of [420, 500, 580]) line(c, WHITE, 13, (p) => { p.moveTo(34, y); p.lineTo(120 - (y - 420) * 0.2, y); });
  sweat(c, [[226, 262, -0.6], [186, 330, -0.9]]);
  drift(c, 690, 702, 690);
}

/** She's happy to pick this up in the New Year. */
function wreath(c: C, how: Ending) {
  c.fillStyle = PURPLE; c.fillRect(0, 0, 1080, 760);
  for (const x of [130, 560]) line(c, "#6537ba", 14, box(x, 226, 390, 560, 14));
  const n = 18, spot = (i: number, r = 158): [number, number] => [400 + Math.cos((i / n) * Math.PI * 2) * r, 440 + Math.sin((i / n) * Math.PI * 2) * r];
  for (let i = 0; i < n; i++) dot(c, ...spot(i), 63, INK);
  dot(c, 400, 440, 124, WHITE, 11);
  for (let i = 0; i < n; i++) dot(c, ...spot(i), 52, i % 2 ? GREEN : LEAF);
  for (let i = 0; i < n; i++) line(c, INK, 7, (p) => p.arc(...spot(i, 168), 22, i, i + 1.7));
  bulbs(c, [2, 7, 11, 14, 16].map((i) => spot(i, 176)));
  face(c, 400, 420, how, 44, 60, 1);
  glasses(c, 400, 420, 46, 38);
  for (const s of [-1, 1]) { shape(c, CORAL, poly(400, 630, 400 + s * 40, 716, 400 + s * 84, 700, 400 + s * 60, 612)); shape(c, CORAL, (p) => { p.moveTo(400, 622); p.quadraticCurveTo(400 + s * 60, 542, 400 + s * 122, 582); p.quadraticCurveTo(400 + s * 130, 652, 400, 622); p.closePath(); }); }
  dot(c, 400, 622, 27, CORAL, 11);
  at(c, 830, 430, 0.07, () => { // January, ringed
    shape(c, WHITE, box(-134, -140, 268, 310, 14)); shape(c, CORAL, box(-134, -140, 268, 88, 14));
    letters(c, "JAN", 0, -74, 62, WHITE);
    for (let i = 0; i < 12; i++) shape(c, GREY, box(-104 + (i % 4) * 56, -26 + Math.floor(i / 4) * 60, 40, 38, 6), 0);
    for (const x of [-64, 64]) shape(c, YELLOW, box(x - 10, -166, 20, 48, 8), 9);
    line(c, RED, 13, (p) => p.ellipse(28, 53, 54, 46, -0.2, 0.2, 6.9));
  });
  drift(c, 700, 716, 690);
}

/** Up on last year. She'd like to thank the trees. */
function chart(c: C, how: Ending) {
  c.fillStyle = "#5b8def"; c.fillRect(0, 0, 1080, 760);
  shape(c, "#f4f8ff", box(100, 206, 880, 600, 18));
  for (const y of [300, 390, 480, 570]) line(c, GREY, 7, (p) => { p.moveTo(196, y); p.lineTo(944, y); });
  line(c, INK, 13, (p) => { p.moveTo(180, 240); p.lineTo(180, 700); });
  const tree = (x: number, tall: number, w: number, fill: string) => { shape(c, BROWN, box(x - 17, 620, 34, 70, 3)); for (let i = 0; i < 3; i++) { const y = 640 - i * tall * 0.26, half = w * (1 - i * 0.22); shape(c, fill, poly(x - half, y, x + half, y, x, y - tall * 0.48)); } };
  tree(270, 150, 62, LEAF); tree(414, 220, 70, LEAF); tree(570, 300, 82, LEAF);
  bulbs(c, [[246, 622], [292, 590], [390, 616], [436, 566], [540, 612], [598, 540], [560, 470]]);
  const tall = how === "wrong" ? 370 : 400; // a small dip
  tree(806, tall, 150, GREEN); star(c, 806, 640 - tall, 0.95);
  face(c, 806, 540, how, 42, 60, 1);
  glasses(c, 806, 540, 44, 36);
  // the line everybody's meant to look at
  line(c, RED, 13, (p) => { p.moveTo(230, 430); p.lineTo(400, 372); p.lineTo(520, 316); p.lineTo(676, 246); p.moveTo(622, 240); p.lineTo(680, 244); p.lineTo(656, 298); });
  drift(c, 684, 690, 680);
}

/** She did send this before. */
function owl(c: C, how: Ending) {
  sky(c, NIGHT, [650, 660, 650]);
  dot(c, 966, 286, 62, YELLOW, 11);
  limb(c, BROWN, 36, (p) => { p.moveTo(-30, 650); p.quadraticCurveTo(300, 620, 620, 640); });
  for (const s of [-1, 1]) shape(c, "#8a6bd8", poly(360 + s * 146, 330, 360 + s * 126, 206, 360 + s * 30, 270));
  shape(c, "#8a6bd8", oval(360, 446, 168, 190));
  shape(c, LILAC, oval(360, 520, 112, 110), 9);
  for (const [x, y] of [[300, 560], [420, 560], [280, 516], [440, 516]] as const) line(c, INK, 7, (p) => p.arc(x, y, 16, 0.3, 2.8));
  for (const s of [-1, 1]) dot(c, 360 + s * 60, 366, 60, LILAC, 10);
  face(c, 360, 366, how, 50, null, 1.2);
  shape(c, ORANGE, poly(336, 400, 384, 400, 360, 444), 10);
  shape(c, CORAL, poly(346, 468, 374, 468, 388, 564, 360, 594, 332, 564), 10); shape(c, CORAL, poly(334, 450, 386, 450, 376, 478, 344, 478), 9);
  for (const x of [310, 410]) for (const d of [-16, 0, 16]) shape(c, ORANGE, oval(x + d, 638, 10, 19), 7);
  shape(c, "#7355c4", (p) => { p.moveTo(202, 410); p.quadraticCurveTo(150, 530, 230, 606); p.quadraticCurveTo(266, 510, 230, 410); p.closePath(); });
  // the list. It goes on.
  shape(c, WHITE, (p) => { p.moveTo(604, 330); p.lineTo(860, 316); p.lineTo(872, 580); p.quadraticCurveTo(876, 690, 1010, 676); p.lineTo(1010, 760); p.lineTo(700, 760); p.quadraticCurveTo(610, 720, 612, 600); p.closePath(); });
  shape(c, "#e6ecfa", box(586, 294, 292, 52, 26));
  for (const [i, y] of [396, 450, 504, 558, 612].entries()) { shape(c, i < 3 ? LEAF : WHITE, box(644, y - 18, 34, 34, 6), 7); if (i < 3) line(c, INK, 7, (p) => { p.moveTo(652, y); p.lineTo(660, y + 8); p.lineTo(676, y - 16); }); line(c, INK, 9, (p) => { p.moveTo(704, y); p.lineTo(i % 2 ? 790 : 828, y - 3); }); }
  shape(c, "#7355c4", (p) => { p.moveTo(506, 410); p.quadraticCurveTo(600, 400, 640, 340); p.quadraticCurveTo(676, 384, 626, 450); p.quadraticCurveTo(576, 510, 508, 530); p.closePath(); });
  drift(c, 700, 706, 700);
}

/** Item one: whose idea was the ice. */
function bear(c: C, how: Ending) {
  sky(c, "#3aa9d6", [600, 610, 600]);
  for (const s of [-1, 1]) { dot(c, 480 + s * 104, 262, 42, WHITE, 12); dot(c, 480 + s * 104, 264, 19, PINK); }
  shape(c, WHITE, (p) => { p.moveTo(270, 700); p.quadraticCurveTo(250, 510, 380, 466); p.lineTo(580, 466); p.quadraticCurveTo(710, 510, 690, 700); p.closePath(); });
  shape(c, WHITE, oval(480, 360, 158, 136));
  shape(c, ICE, oval(480, 424, 80, 58), 9);
  face(c, 480, 340, how, 56, 100, 1.05);
  shape(c, INK, oval(480, 398, 27, 18), 0);
  shape(c, CORAL, poly(462, 520, 498, 520, 514, 620, 446, 620), 10); shape(c, CORAL, poly(446, 498, 514, 498, 502, 532, 458, 532), 9);
  shape(c, ICE, poly(120, 606, 960, 606, 1000, 644, 80, 644)); shape(c, "#a9d8f5", box(110, 644, 860, 90, 4)); // the desk
  for (const s of [-1, 1]) shape(c, WHITE, oval(480 + s * 176, 598, 66, 32, s * 0.15));
  limb(c, YELLOW, 11, (p) => { p.moveTo(842, 542); p.quadraticCurveTo(886, 560, 842, 590); }); shape(c, YELLOW, box(748, 516, 92, 96, 12));
  for (const x of [774, 814]) line(c, WHITE, 10, (p) => { p.moveTo(x, 494); p.quadraticCurveTo(x - 16, 474, x, 456); p.quadraticCurveTo(x + 16, 438, x, 420); });
  at(c, 206, 606, -0.03, () => { shape(c, BLUE, poly(-100, 0, -82, -88, 82, -88, 100, 0)); letters(c, "A.O.B.", 0, -26, 48, WHITE); });
  shape(c, WHITE, (p) => { for (const [x, y] of [[850, 232], [1100, 232], [1100, 280], [1060, 370], [1030, 286], [1000, 336], [966, 286], [930, 384], [896, 286], [872, 324]] as const) p.lineTo(x, y); p.closePath(); }, 10); // icicles
  holly(c, 480, 236, 1.1);
  drift(c, 706, 716, 706);
}

export const DRAW: Record<PersonId, Draw[]> = { neighbour: [FIRST.neighbour, hedge, letterbox, teapot, gnome], gym: [FIRST.gym, sprout, snowlift, ginger, sleigh], boss: [FIRST.boss, wreath, chart, owl, bear] };
