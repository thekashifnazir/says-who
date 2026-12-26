/** Who's coming up the path, and what holds them up. It all comes out of the game's code, so everybody watching sees the same person do the same things. */
import { SECONDS } from "./game.ts";

export const COATS = ["mustard", "red", "sky", "pink", "cream", "mint", "orange", "lilac"] as const;
export const CUTS = ["puffer", "long", "duffel"] as const;
export const HATS = ["bobble", "flaps", "hood", "beret"] as const;
export const SCARVES = ["striped", "long", "snood"] as const;
export const CARRYING = ["bags", "tree", "takeaway", "present", "balloons"] as const;
export type Outfit = {
  coat: (typeof COATS)[number]; cut: (typeof CUTS)[number]; hat: (typeof HATS)[number]; scarf: (typeof SCARVES)[number]; carrying: (typeof CARRYING)[number];
  /** The hat's and the scarf's colours, off the coats' list. Never the coat's own, or each other's. */ hatIn: (typeof COATS)[number]; scarfIn: (typeof COATS)[number];
  /** Now and then, glasses that steam up. */ steamed: boolean;
};

/** The same numbers every time for the same words. */
function dice(seed: string) {
  let n = 2166136261;
  for (const c of seed) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const from = <T>(list: readonly T[], roll: () => number): T => list[Math.floor(roll() * list.length)]!;

export function outfit(code: string): Outfit {
  const roll = dice(`${code} coat`), coat = from(COATS, roll), hatIn = from(COATS.filter((c) => c !== coat), roll), scarfIn = from(COATS.filter((c) => c !== coat && c !== hatIn), roll);
  return { coat, hatIn, scarfIn, cut: from(CUTS, roll), hat: from(HATS, roll), scarf: from(SCARVES, roll), carrying: from(CARRYING, roll), steamed: roll() < 0.15 };
}
/** Too much like last time? Another code, then. */
export const alike = (a: string, b: string) => { const x = outfit(a), y = outfit(b); return x.coat === y.coat || x.hat === y.hat || x.carrying === y.carrying; };

/** Things they do on the way, and how long each takes, in seconds. */
export const DOES = { skid: 1.9, wave: 3.4, drop: 5, dance: 5.5, gnome: 6, gate: 7, stroll: 5, hurry: 4.5, slide: 3 } as const;
export type Doing = keyof typeof DOES;
export type Plan = { /** How far through the wait, 0 to 1. */ at: number; does: Doing };
/** Two or three things, with room in between. One a different sort each time. */
export function plans(code: string): Plan[] {
  const roll = dice(`${code} path`), left: Doing[] = ["skid", "wave", "drop", "dance", "gnome", "stroll", "hurry"], out: Plan[] = [];
  const first: Doing[] = [...left, "gate", "gate"]; // you only go back for the gate if you've just come through it
  const take = (list: Doing[], at: number) => { const does = from(list.filter((d) => !out.some((o) => o.does === d)), roll); out.push({ at, does }); };
  take(first, 0.1 + roll() * 0.08);
  if (roll() < 0.6) take(left, 0.36 + roll() * 0.14);
  take(left, 0.68 + roll() * 0.1);
  return out;
}

/** What moves the clock, once in about two rounds out of three. */
export const TWISTS = {
  dropped: { seconds: 10, does: "drop" }, gnome: { seconds: 8, does: "gnome" }, gate: { seconds: 9, does: "gate" }, dancing: { seconds: 8, does: "dance" },
  running: { seconds: -5, does: "hurry" }, sliding: { seconds: -4, does: "slide" },
} as const satisfies Record<string, { seconds: number; does: Doing }>;
export type TwistKind = keyof typeof TWISTS;
/** `at` is how many seconds in it happened, so it doesn't matter whose clock's wrong. */
export type Twist = { at: number; seconds: number; kind: TwistKind };
export const TWIST_FROM = 33, TWIST_TO = 73, /** Never this close to the end. */ TWIST_CLEAR = 15;

/** What happens this round, if anything: two in three, and one in three of those is bad news. Never something they're doing anyway. */
export function draw(code: string, roll: () => number): { at: number; kind: TwistKind } | null {
  if (roll() >= 2 / 3) return null;
  const at = TWIST_FROM + roll() * (TWIST_TO - TWIST_FROM), bad = roll() < 1 / 3, busy = plans(code).map((p) => p.does);
  const could = (Object.keys(TWISTS) as TwistKind[]).filter((k) => TWISTS[k].seconds < 0 === bad && !busy.includes(TWISTS[k].does) && (k !== "gate" || at < 46));
  return could.length ? { at, kind: from(could, roll) } : null;
}

/** How far up the path they should be, 0 to 1. It only ever goes forward, whatever's happened to the clock. `total` is how long the chat was given. */
export function along(left: number, twist?: Twist | null, total = SECONDS): number {
  if (!twist) return Math.min(1, Math.max(0, 1 - left / total));
  const then = twist.at / total, still = total - twist.at + twist.seconds;
  return Math.min(1, Math.max(then, then + (1 - then) * (1 - left / still)));
}

const DROPPED: Record<Outfit["carrying"], string> = { bags: "the shopping", tree: "the tree", takeaway: "the takeaway", present: "the present", balloons: "the balloons" };
/** The banner by the clock. */
export function news({ kind, seconds }: Twist, code: string): string {
  const what = { dropped: `They’ve dropped ${DROPPED[outfit(code).carrying]}.`, gnome: "They’ve stopped to pat the gnome.", gate: "They’ve gone back to shut the gate.", dancing: "They’ve stopped for a dance.", running: "They’re running!", sliding: "They’re sliding up on the ice!" }[kind];
  return `${what} ${Math.abs(seconds)} ${seconds > 0 ? "more seconds!" : "fewer."}`;
}
