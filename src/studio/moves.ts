/**
 * What they do with themselves: waiting outside a shut door, and standing at an open one. No three.js in here.
 * It's all numbers written into one Move that's used again every frame, so nothing's thrown away while it runs.
 */
import type { Mood, PersonId, Who } from "../../shared/game";
import type { Manner } from "./body";

const ZERO = {
  /** The whole body, on top of how they're standing already. */ x: 0, y: 0, z: 0, yaw: 0, roll: 0, pitch: 0,
  /** The head. */ hx: 0, hy: 0, hz: 0,
  /** Where they're looking, and how much that matters more than looking at you. */ gx: 0, gy: 0, gaze: 0,
  /** Where each hand goes, and how much. */ lx: 0, ly: 0, lz: 0, lk: 0, rx: 0, ry: 0, rz: 0, rk: 0,
  /** Eyes wider. */ wide: 0, /** Face squashed on the glass. */ press: 0, /** What they're holding gets tipped or turned. */ tip: 0, /** A great big fist, up against the glass. */ fist: 0,
  /** Eyes at the letterbox, 0 to 1. */ peep: 0, /** Goes up by one every time a knuckle lands. */ raps: 0, /** Which of the three it was: 1, 2 or 3. */ rap: 0, /** How quickly the body follows. */ rate: 0,
};
export type Move = typeof ZERO;
export const newMove = (): Move => ({ ...ZERO });
const FIELDS = Object.keys(ZERO) as (keyof Move)[];
function clear(m: Move) { for (const k of FIELDS) if (k !== "raps" && k !== "rap") m[k] = 0; }
function dim(m: Move, k: number) { for (const f of FIELDS) if (f !== "raps" && f !== "rap" && f !== "rate") m[f] *= k; }

const { sin, abs, max, min, PI } = Math;
const smooth = (x: number) => { const k = min(1, max(0, x)); return k * k * (3 - 2 * k); };
/** Up at `a`, down again by `b`, taking `i` and `o` seconds over it. */
const hold = (u: number, a: number, b: number, i = 0.25, o = 0.3) => smooth((u - a) / i) * (1 - smooth((u - b + o) / o));
const left = (m: Move, k: number, x: number, y: number, z: number) => { m.lk = k; m.lx = x; m.ly = y; m.lz = z; };
const right = (m: Move, k: number, x: number, y: number, z: number) => { m.rk = k; m.rx = x; m.ry = y; m.rz = z; };
const look = (m: Move, k: number, x: number, y: number) => { m.gaze = k; m.gx = x; m.gy = y; };
type Act = { /** Seconds. */ long: number; do: (u: number, m: Move, room: number) => void };

/* ---------------- the door's shut: he's a blur behind the glass, so everything's big ---------------- */
const RAPS = [0.3, 0.52, 0.74];
/** `room` is how far to the side he has to go to be out of sight. Less than nothing for z is away from the glass. */
export const WAITING = {
  /** Right up to the glass, nose flat, eyes everywhere. */
  peer: { long: 3.3, do(u, m) {
    const on = hold(u, 0.12, 3.2, 0.22, 0.35);
    m.z = -1.3 + on * 1.75; m.press = hold(u, 0.26, 3.1, 0.1, 0.2); m.wide = on * 0.85; m.hz = on * sin(u * 2.4) * 0.13; m.x = on * sin(u * 2.4) * 0.16; m.rate = 14;
    look(m, on, sin(u * 3.7) > 0 ? 0.95 : -0.95, sin(u * 2.1) * 0.5); right(m, on, 1.0, 3.05, 0.6);
  } },
  /** Three raps, then an ear to the door. */
  knock: { long: 2.3, do(u, m) {
    const up = hold(u, 0, 1.15, 0.18, 0.25), ear = hold(u, 1.1, 2.25, 0.2, 0.25); let hit = 0;
    for (const r of RAPS) hit = max(hit, 1 - abs(u - r) * 9);
    m.z = -0.45 + up * 0.3 + ear * 0.7; m.fist = up; right(m, up, 0.92, 3.5 - hit * 0.12, 0.35 + hit * 0.72); m.x = up * -0.24; m.y = hit * 0.1; m.hy = ear * 1.15; m.hz = ear * 0.22; m.wide = ear * 0.3; look(m, ear, -0.9, 0.3); m.rate = 13;
  } },
  /** Coo-ee. */
  wave: { long: 2.7, do(u, m) {
    const on = hold(u, 0, 2.6); m.z = -1.9; m.x = -0.25 * on + sin(u * 5.5) * 0.16 * on; m.y = abs(sin(u * 8)) * 0.16 * on; m.roll = sin(u * 5.5) * 0.05 * on; m.hz = -m.roll * 2; right(m, on, 1.25 + sin(u * 11) * 0.42, 3.45, 0.45); m.rate = 15;
  } },
  /** It isn't his parcel. That doesn't stop him giving it a shake, and then looking round to see who saw. */
  shake: { long: 3.4, do(u, m) {
    const on = hold(u, 0, 2.1), sly = hold(u, 2, 3.4, 0.15); m.z = -1.1; m.x = on * 0.38;
    left(m, on, -0.72, 2.45 + sin(u * 27) * 0.17 * hold(u, 0.4, 1.9), 0.6); m.hy = -0.45 * on + sly * (u < 2.65 ? -0.95 : 0.95); m.hz = on * 0.24; m.wide = sly * 0.6; look(m, max(on, sly), on > sly ? -0.9 : u < 2.65 ? -1 : 1, 0); m.rate = 13;
  } },
  /** Up and down, off one side of the glass and back on at the other. */
  pace: { long: 5.4, do(u, m, room) {
    const a = (u / 5.4) * PI * 2, on = hold(u, 0, 5.4, 0.3, 0.3); m.z = -2.5 * hold(u, 0, 5.4, 0.7, 0.7); m.x = sin(a) * room; m.yaw = 1.2 * on * max(-1, min(1, Math.cos(a) * 3)); m.y = abs(sin(u * 9.5)) * 0.15; m.roll = sin(u * 9.5) * 0.06; m.hx = 0.12; m.rate = 12;
  } },
  /** Down he goes. The next you see of him is through the letterbox. */
  letterbox: { long: 4.6, do(u, m) {
    const down = smooth(u / 0.45) * (1 - smooth((u - 4) / 0.35)); m.z = -0.55; m.y = -2.6 * down + hold(u, 4.2, 4.6, 0.15, 0.2) * 0.2; m.pitch = 0.25 * hold(u, 0, 0.6, 0.2, 0.3); m.peep = hold(u, 0.65, 3.95, 0.16, 0.12); look(m, m.peep, u < 1.9 ? -0.9 : u < 2.8 ? 0.95 : 0, 0); m.rate = 13;
  } },
  /** Gives up, has a look at the evening, thinks better of it and trots back. */
  wander: { long: 6, do(u, m, room) {
    const off = smooth(u / 2.3) * (1 - smooth((u - 4.1) / 1.5)), away = hold(u, 0.05, 2.9, 0.35, 0.4), back = hold(u, 4, 5.7, 0.2, 0.2); m.z = -8.5 * off; m.x = off * min(1.1, room * 0.45);
    m.yaw = away * 2.75 + hold(u, 2.9, 4, 0.3, 0.3) * -0.9; m.y = abs(sin(u * (back > 0 ? 13 : 8))) * (back > 0 ? 0.24 : 0.12); m.roll = sin(u * (back > 0 ? 13 : 8)) * 0.07; right(m, back, 1.25, 3.3 + sin(u * 13) * 0.2, 0.5); m.rate = 12;
  } },
  /** It's December. */
  stamp: { long: 2.5, do(u, m) {
    const on = hold(u, 0, 2.5); m.z = -1.2; m.y = abs(sin(u * 11)) * 0.32 * on; m.x = sin(u * 5.5) * 0.22 * on; m.roll = sin(u * 11) * 0.08 * on; m.hz = -m.roll; m.hx = 0.1 * on; left(m, on, -0.5, 1.9, 0.95); right(m, on, 0.5, 1.95 + sin(u * 22) * 0.1, 0.95); m.rate = 18;
  } },
  /** What time do you call this? */
  watch: { long: 2.7, do(u, m) {
    const on = hold(u, 0, 1.6), tut = hold(u, 1.6, 2.7, 0.15); m.z = -0.6; right(m, on, 0.3, 2.5, 0.95); m.hx = on * 0.3; look(m, on, 0.2, -0.95); m.hy = tut * sin((u - 1.6) * 13) * 0.4; m.rate = 14;
  } },
  /** Doesn't do anything. Gets closer, though. */
  loom: { long: 5, do(u, m) { const on = hold(u, 0.4, 5, 2.6, 0.7); m.z = -2 + on * 2.35; m.hx = on * 0.08; m.wide = on * 0.2; m.rate = 6; } },
} satisfies Record<string, Act>;
type Wait = keyof typeof WAITING;
const QUEUE: Record<PersonId, Wait[]> = {
  neighbour: ["peer", "wave", "shake", "pace", "letterbox", "wander", "stamp", "watch"],
  gym: ["peer", "wave", "pace", "letterbox", "wander", "stamp"],
  boss: ["loom", "peer", "knock", "watch", "letterbox"],
};
/** It's a door: these two knock first, and again after everything else they do. She thinks once is enough. */
const KNOCKERS: Who[] = ["neighbour", "gym", "guest"];
const BRISK = 4; // seconds. Anything longer between knocks gets hurried along
/** You can't miss these, so one of them's always first. */
const BOLD: Wait[] = ["peer", "wave", "knock"];
/** A new order: never the last one again, and never the same thing twice running. */
export function shuffle(all: readonly Wait[], was: readonly Wait[], first: boolean): Wait[] {
  const next = [...all];
  do for (let i = next.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [next[i], next[j]] = [next[j]!, next[i]!]; }
  while (next[0] === was.at(-1) || (first && !BOLD.includes(next[0]!)) || next.some((a, i) => a === next[i + 1]) || next.every((a, i) => a === was[i]));
  return next;
}

/* ---------------- the door's open ---------------- */
const steps = (u: number, f: number) => abs(sin(u * f));
export const FIDGETS = {
  /* your neighbour: can't keep still, wants to know everything */
  glance: { long: 2.3, do(u, m) { // sees your partner, then really sees your partner
    const a = max(hold(u, 0, 0.95, 0.2, 0.2), hold(u, 1.25, 2.25, 0.12, 0.25)); m.hy = a * 0.95; m.yaw = a * 0.3; m.x = -0.2 * a; m.wide = u > 1.25 ? a * 0.45 : 0; look(m, a, 1, 0.1); m.rate = 13;
  } },
  gossip: { long: 3.3, do(u, m) { // checks the coast's clear, then leans in
    const on = hold(u, 0.7, 3.2, 0.3, 0.35), sly = hold(u, 0, 0.8, 0.1, 0.2); look(m, sly, u < 0.38 ? -1 : 1, 0); m.hy = sly * (u < 0.38 ? -0.4 : 0.4) + on * 0.12; m.z = on * 0.95; m.y = -0.12 * on; m.pitch = on * 0.12; m.hz = on * -0.17; m.x = -0.12 * on; right(m, on, 1.02, 2.0, 0.85); m.rate = 12;
  } },
  juggle: { long: 2.3, do(u, m) { // nearly drops it
    const slip = hold(u, 0.1, 0.62, 0.14, 0.14), save = hold(u, 0.5, 2.1, 0.12, 0.5); left(m, max(slip, save), -0.55 + sin(u * 10) * 0.16 * save, 0.72 - slip * 0.45 + save * 0.5, 1.02); m.y = -0.16 * slip; m.x = sin(u * 10) * 0.09 * save; m.hx = (slip + save * 0.4) * 0.2; m.hy = -0.2 * max(slip, save); m.wide = max(slip, save) * 0.45; look(m, max(slip, save), -0.5, -0.9); m.rate = 16;
  } },
  sip: { long: 2.7, do(u, m) {
    const on = hold(u, 0, 1.9, 0.35, 0.3); right(m, on, 0.24, 1.86, 1.12); m.tip = hold(u, 0.4, 1.7, 0.3, 0.3); m.hx = -0.16 * m.tip; m.y = hold(u, 2, 2.7, 0.15, 0.3) * 0.06; m.rate = 11;
  } },
  nosy: { long: 2.9, do(u, m) { // what have you got in there?
    const a = hold(u, 0, 1.4, 0.3, 0.25), b = hold(u, 1.35, 2.9, 0.3, 0.3); m.x = a * -0.3 + b * 0.28; m.y = max(a, b) * 0.08; m.hz = a * 0.2 - b * 0.2; m.z = max(a, b) * 0.4; look(m, max(a, b), a > b ? -0.8 : 0.8, 0.45); m.wide = max(a, b) * 0.2; m.rate = 10;
  } },
  jig: { long: 2.4, do(u, m) { // ever so pleased with himself
    const on = hold(u, 0, 2.4), s = sin(u * 8.5) * on; m.x = s * 0.17; m.y = steps(u, 8.5) * 0.09 * on; m.roll = s * -0.035; m.hz = s * 0.14; m.hx = -0.08 * on; left(m, on, -0.62, 0.9 + s * 0.2, 1.02); right(m, on, 1.0, 1.5 - s * 0.24, 0.9); m.rate = 18;
  } },
  inspect: { long: 3.4, do(u, m) { // has a good look at you from both sides
    const on = hold(u, 0, 3.3, 0.3, 0.4), s = sin(u * 2.6 - 0.5); m.z = on * 0.65; m.x = on * s * -0.28; m.hz = on * s * 0.2; m.hy = on * s * 0.3; m.y = -0.06 * on; look(m, on, s * -0.4, 0); m.rate = 10;
  } },
  /* the gym regular: any excuse */
  hello: { long: 2, do(u, m) { // your partner gets a wave of the shaker
    const on = hold(u, 0, 1.9, 0.22, 0.3); m.hy = on * 0.66; m.yaw = on * 0.25; m.x = -0.2 * on; m.y = steps(u, 9) * 0.07 * on; look(m, on, 1, 0.1); right(m, on, 1.18, 2.3 + sin(u * 12) * 0.12, 0.6); m.rate = 15;
  } },
  stretch: { long: 3.4, do(u, m) {
    const a = hold(u, 0, 1.75, 0.35, 0.3), b = hold(u, 1.65, 3.4, 0.35, 0.3); m.roll = (a - b) * 0.12; m.x = (a - b) * 0.3; m.hz = (a - b) * 0.12; right(m, a, 1.08, 2.95, 0.2); if (b > a) left(m, b, -1.08, 2.85, 0.2); m.rate = 9;
  } },
  neck: { long: 2.7, do(u, m) { const on = hold(u, 0, 2.7), a = u * 4.7; m.hz = on * sin(a) * 0.32; m.hx = on * Math.cos(a) * 0.16; look(m, on * 0.6, 0, 0.6); m.rate = 13; } },
  mix: { long: 2.1, do(u, m) { // all of him gets shaken, not just the shaker
    const on = hold(u, 0, 2.1, 0.2, 0.25), s = sin(u * 32) * on; right(m, on, 0.98, 1.85 + s * 0.22, 0.95); m.x = s * 0.02; m.y = steps(u, 16) * 0.05 * on; m.hz = s * 0.03; m.hy = 0.25 * on; look(m, on, 0.8, -0.4); m.rate = 26;
  } },
  jog: { long: 2.8, do(u, m) {
    const on = hold(u, 0, 2.8), s = sin(u * 11) * on; m.y = steps(u, 11) * 0.11 * on; m.x = s * 0.06; m.hz = s * 0.05; left(m, on, -0.68, 1.05 + s * 0.38, 1.0); right(m, on, 0.98, 1.3 - s * 0.38, 0.95); m.rate = 22;
  } },
  flex: { long: 3, do(u, m) { // look at that. Go on, look at it
    const on = hold(u, 0, 2.9, 0.25, 0.35), pump = steps(u, 5) * on; left(m, on, -1.12, 2.2 + pump * 0.16, 0.55); m.hy = on * (u < 1.7 ? -0.6 : 0.05); m.hz = on * 0.1; m.y = pump * 0.05; m.x = on * 0.1; look(m, u < 1.7 ? on : 0, -1, -0.1); m.rate = 13;
  } },
  square: { long: 3, do(u, m) { // stops bouncing. Cracks his neck, one side then the other
    const on = hold(u, 0, 3, 0.35, 0.4); m.z = on * 0.65; m.hz = hold(u, 0.6, 1.2, 0.1, 0.2) * 0.34 - hold(u, 1.4, 2, 0.1, 0.2) * 0.34; m.hx = on * 0.08; left(m, on, -0.5, 1.15, 1.1); right(m, on, 0.62, 1.2, 1.1); m.rate = 13;
  } },
  chop: { long: 2.6, do(u, m) { // a great deal of explaining, with both hands
    const on = hold(u, 0, 2.6), s = max(0, sin(u * 9)); left(m, on, -0.95, 1.35 - s * 0.3, 0.95); right(m, on, 1.12, 1.6 - s * 0.32, 0.9); m.z = on * 0.35; m.y = steps(u, 4.5) * 0.06 * on; m.hx = on * s * 0.09; m.x = on * sin(u * 2.4) * 0.15; m.rate = 16;
  } },
  /* the boss: hardly moves, and it's worse */
  turn: { long: 5, do(u, m) { // slowly to your partner. The eyes come back first
    const on = hold(u, 0, 4.9, 1.3, 1); m.hy = on * 0.72; m.yaw = on * 0.1; look(m, hold(u, 0, 4.9, 0.4, 0.3), u < 2.7 ? 1 : -1, 0); m.rate = 6;
  } },
  lean: { long: 5.4, do(u, m) { const on = hold(u, 0, 5.4, 2.4, 1.2); m.z = on * 0.95; m.y = -0.05 * on; m.pitch = on * 0.05; m.hx = on * 0.07; look(m, on, 0, 0); m.rate = 6; } },
  tilt: { long: 4, do(u, m) { const on = hold(u, 0, 4, 1.4, 0.25); m.hz = on * 0.24; look(m, on, 0, 0); m.rate = 7; } },
  price: { long: 4, do(u, m) { // it's still got the sticker on. Nobody saw that
    const up = hold(u, 0, 3.8, 0.7, 0.7), seen = hold(u, 0, 2, 0.4, 0.15); left(m, up, -0.6, 1.3, 0.92); m.hx = seen * 0.16; m.hy = seen * -0.28; look(m, up, seen > 0.4 ? -0.6 : 0, seen > 0.4 ? -0.95 : 0); m.tip = hold(u, 1.9, 4, 0.3, 0.5); m.rate = 8;
  } },
  tap: { long: 3, do(u, m) { const on = hold(u, 0, 2.9, 0.5, 0.5); right(m, on, 0.3, 1.22, 1.0 + max(0, sin(u * 9)) * 0.12); look(m, on, 0, 0); m.hx = on * 0.05; m.rate = 9; } },
  preen: { long: 3.8, do(u, m) { const on = hold(u, 0, 3.7, 0.9, 0.8); right(m, on, 0.88, 2.75, 0.72); m.hx = on * -0.15; m.hy = on * -0.16; look(m, on, 0.15, -0.35); m.rate = 7; } },
} satisfies Record<string, Act>;
type Fidget = keyof typeof FIDGETS;
export type Ways = {
  idle: Fidget[]; talk: Fidget[]; proud: Fidget; suspicious: Fidget; /** For when your partner's close. */ behind: Fidget;
  /** Seconds between fidgets, and between steps to the side: least, and how much more. */ gap: [number, number]; step: [number, number];
  /** How long one step takes, how high, and how far they'll go. */ pace: number; hop: number; far: number;
  /** How much they wave their hands about while they talk, and sway while they don't. */ loud: number; sway: number;
};
export const WAYS: Record<PersonId, Ways> = {
  neighbour: { idle: ["glance", "gossip", "juggle", "sip", "nosy", "glance"], talk: ["gossip", "nosy", "gossip", "glance"], proud: "jig", suspicious: "inspect", behind: "glance", gap: [0.5, 1.3], step: [1.1, 1.5], pace: 0.42, hop: 0.07, far: 1, loud: 1.5, sway: 1.3 },
  gym: { idle: ["stretch", "neck", "mix", "jog", "hello", "flex"], talk: ["chop", "jog", "chop", "mix"], proud: "flex", suspicious: "square", behind: "hello", gap: [0.4, 1.1], step: [1.4, 1.6], pace: 0.5, hop: 0.1, far: 0.85, loud: 1.3, sway: 1.2 },
  boss: { idle: ["turn", "lean", "price", "tap", "tilt"], talk: ["lean", "tilt"], proud: "preen", suspicious: "lean", behind: "turn", gap: [1.4, 1.8], step: [6, 4], pace: 2.4, hop: 0, far: 0.7, loud: 0.45, sway: 0.4 },
};

/** A guest gets one of these. Nobody waves an arm about that's got an animal under it. */
const MANNERS: Record<Manner["kind"], Ways & { wait: Wait[] }> = {
  bustle: { ...WAYS.neighbour, idle: ["nosy", "gossip", "glance", "juggle", "tilt"], wait: QUEUE.neighbour },
  bounce: { ...WAYS.gym, idle: ["jog", "stretch", "neck", "nosy", "hello"], talk: ["chop", "jog", "chop", "gossip"], proud: "jig", hop: 0.09, loud: 1.4, wait: ["peer", "wave", "stamp", "pace", "letterbox", "wander", "watch"] },
  calm: { idle: ["tilt", "nosy", "turn", "lean", "neck"], talk: ["tilt", "nosy", "lean"], proud: "jig", suspicious: "inspect", behind: "turn", gap: [0.9, 1.6], step: [2.4, 2.4], pace: 0.9, hop: 0.03, far: 0.85, loud: 0.9, sway: 0.8, wait: ["peer", "loom", "wave", "letterbox", "watch", "wander"] },
};
const waysOf = ({ kind, busy, sips }: Manner): Ways => {
  const w = MANNERS[kind];
  return busy ? { ...w, idle: ["nosy", "glance", "tilt", "juggle", "lean", "neck"], talk: ["nosy", "tilt", "glance"], behind: "glance", proud: "jig", suspicious: "inspect" } : sips ? { ...w, idle: [...w.idle, "sip"] } : w;
};

type Now = { closed: boolean; mood: Mood; talking: boolean; listening: boolean; reading: boolean; ending: unknown; partner: number; room: Room; /** You're working out their name. */ naming?: "" | "ask" | "wait" | "stare"; /** Under 6 and they're still being made. */ made?: number };
/** How far they can go either way without leaving the gap the page leaves for them, and how far out of sight is when the door's shut. */
export type Room = { left: number; right: number; up: number; lean: number; across: number };

/** One person's running order. Ask it for the next moment and it fills in `move`. */
export class Restless {
  move = newMove();
  private act: Act | null = null; private u = 0; private k = 1; private wait = 0;
  private knocked = false; private speed = 1; private queue: Wait[] = []; private n = 0; private fresh = true; private shut = false;
  private last: Fidget | "" = ""; private mood: Mood = "warm"; private due = false; private hush = 0; private spoke = false;
  private from = 0; private to = 0; private walked = 9; private rest = 1;
  readonly way: Ways; private waits: Wait[];
  constructor(readonly id: Who, manner: Manner = { kind: "bustle", busy: false, sips: false }) { this.way = id === "guest" ? waysOf(manner) : WAYS[id]; this.waits = id === "guest" ? MANNERS[manner.kind].wait : QUEUE[id]; }

  private begin(act: Act, speed = 1) { this.act = act; this.u = 0; this.k = 1; this.speed = speed; }
  /** Runs what's on, and says if there's nothing on. A thing that's cut short fades instead of stopping dead. */
  private run(dt: number, room: number, cut: boolean): boolean {
    const m = this.move, a = this.act;
    if (!a) return true;
    const before = this.u; this.u += dt * this.speed; this.k = cut ? max(0, this.k - dt * 5) : this.k;
    if (this.u >= a.long || this.k <= 0) { this.act = null; return true; }
    a.do(this.u, m, room);
    if (a === WAITING.knock) for (let i = 0; i < RAPS.length; i++) if (before < RAPS[i]! && this.u >= RAPS[i]!) { m.raps++; m.rap = i + 1; }
    if (this.k < 1) dim(m, this.k);
    return false;
  }

  step(dt: number, s: Now): Move {
    const { move: m, way } = this;
    clear(m);
    if (s.closed !== this.shut) { this.shut = s.closed; this.act = null; this.wait = s.closed ? 0.1 : 0.7; this.fresh = s.closed; this.knocked = false; this.from = this.to = 0; this.walked = 9; }
    if (s.ending) { this.act = null; this.from = this.to = 0; this.walked = 9; this.due = false; return m; }
    // Not all here yet. They stand there turning round, have a good look at their new hands, and once they've a voice they wave.
    if (s.closed && (s.made ?? 9) < 6) {
      m.z = s.made! >= 1 ? -0.8 : -1.1; m.rate = 7; this.wait = 0.1; this.fresh = true; this.n = 9;
      if (this.run(dt, 0, false) && s.made! >= 5) this.begin(WAITING.wave); else if (!this.act) { this.beat += dt; m.yaw = sin(this.beat * 1.3) * 0.5; m.x = sin(this.beat * 0.9) * 0.12; m.hx = 0.1 * sin(this.beat * 2.1);
        if (s.made === 3) { const w = sin(this.beat * 5) * 0.12; right(m, 1, 0.72, 2.5 + w, 0.75); left(m, 1, -0.72, 2.5 - w, 0.75); look(m, 1, sin(this.beat * 1.6) > 0 ? 0.8 : -0.8, -0.6); m.x = m.yaw = 0; m.wide = 0.3; } }
      return m;
    }
    if (s.closed) {
      if (this.run(dt, s.room.across, false)) {
        m.z = -0.7; m.rate = 10; this.wait -= dt;
        if (this.wait < 0) {
          if (this.fresh || this.n >= this.queue.length) { this.queue = shuffle(this.waits, this.queue, this.fresh); this.n = 0; this.fresh = false; }
          this.knocked = !this.knocked && KNOCKERS.includes(this.id);
          const next: Act = this.knocked ? WAITING.knock : WAITING[this.queue[this.n++]!];
          this.begin(next, Math.max(1, next.long / BRISK)); this.wait = 0.12 + Math.random() * 0.4;
        }
      }
      return m;
    }

    // "Have you two met?" A look at your partner, and then, ever so slowly, at you. And there they stay for a bit.
    if (s.naming === "ask") this.asked = 0; else if (s.naming === "wait") this.asked += dt; else this.asked = 9;
    if (s.naming === "ask" || this.asked < 3.5) {
      this.turn = s.naming === "ask" ? min(9, this.turn + dt) : 9; this.act = null; this.wait = 0.4; this.from = this.to; this.walked = 9;
      const away = smooth(this.turn / 0.4) * (1 - smooth((this.turn - 0.9) / 1.3));
      m.x = -s.room.left; m.hy = away * 0.62; m.yaw = away * 0.15; m.wide = 0.22; m.y = -0.02; look(m, 1, away * 0.95, 0); m.rate = 7;
      return m;
    }
    this.turn = 0;
    // The last ten seconds: they've both stopped what they were doing, and they're both looking at you.
    if (s.naming === "stare") {
      this.stare = min(1, this.stare + dt * 1.4); this.act = null; this.wait = 1; this.from = this.to; this.walked = 9;
      m.x = this.to; m.z = this.stare * 0.3; m.wide = this.stare * 0.28; m.hx = this.stare * 0.05; look(m, this.stare, 0, 0); m.rate = 5;
      return m;
    }
    this.stare = 0;
    // Something proud or suspicious: wait till it's been said, then act on it.
    if (s.mood !== this.mood || (s.talking && !this.spoke)) { this.due = s.mood === "proud" || s.mood === "suspicious"; this.mood = s.mood; }
    this.spoke = s.talking; this.hush = s.talking ? 0 : this.hush + dt;
    const busy = s.listening || s.reading;
    if (this.due && this.hush > 0.3 && !busy) { this.due = false; this.begin(FIDGETS[s.mood === "proud" ? way.proud : way.suspicious]); }
    const idle = this.run(dt, 0, busy || (s.talking && this.act === FIDGETS.sip)); // no talking with your mouth full
    if (idle && !busy) {
      this.wait -= dt;
      if (this.wait < 0) {
        const big = s.mood === "proud" ? way.proud : s.mood === "suspicious" ? way.suspicious : null, list = s.talking ? way.talk : way.idle;
        let next: Fidget = big && Math.random() < 0.4 ? big : s.partner > 0.75 && Math.random() < (s.naming ? 0.65 : 0.35) ? way.behind : list[Math.floor(Math.random() * list.length)]!;
        if (next === this.last) next = list.find((f) => f !== next)!;
        this.last = next; this.begin(FIDGETS[next]); this.wait = way.gap[0] + Math.random() * way.gap[1];
      }
    }
    // Shifting about: a couple of small steps to somewhere else on the mat.
    this.walked += dt / way.pace;
    if (this.walked >= 1) {
      this.from = this.to; this.rest -= dt;
      if (this.rest < 0 && !s.listening) {
        const { left: l, right: r } = s.room, side = this.to > (r - l) / 2 ? -1 : 1; // off the other way
        this.to = (r - l) / 2 + (side * (l + r) / 2) * way.far * (0.45 + Math.random() * 0.55); this.walked = 0; this.rest = way.step[0] + Math.random() * way.step[1];
      }
    }
    const w = min(1, this.walked), on = w < 1 ? 1 : 0, gone = this.to - this.from;
    m.x += this.from + gone * smooth(w); m.y += abs(sin(w * PI * 2)) * way.hop * on; m.roll -= sin(w * PI) * gone * 0.07 * on;
    if (this.id === "boss") m.hy -= m.x * 0.2; // wherever she goes, she's facing you
    if (this.id === "gym" && s.mood !== "suspicious" && !busy) m.y += abs(sin(this.beat += dt * 5.4)) * 0.045;
    m.rate = max(m.rate, on ? 12 : 8);
    return m;
  }
  private beat = 0; private stare = 0; private asked = 9; private turn = 0;
}
