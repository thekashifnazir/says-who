import { TITLE } from "../shared/title";
import type { CardView } from "../shared/game";
import { guestTitle, type AnyCard } from "../shared/guestfronts";
import { underIt } from "../shared/asked";
import { pauseNote } from "../shared/met";
import { FRONTS } from "../shared/fronts";
import { FIRST, INK } from "./cardart";
import { homeOf } from "./types";

export const WIDE = 1080, TALL = 1350;
const SERIF = '"Source Serif 4 Variable", "Source Serif 4", Georgia, serif', DISPLAY = '"Bagel Fat One", sans-serif', PLAIN = '"Bricolage Grotesque Variable", system-ui, sans-serif';
const RED = "#c22d17", BLUE = "#2742a6";
/** Where the writing goes: below the picture, above the name of the game. */
export const ROOM = { left: 84, right: 996, top: 742, bottom: 1240 };

export type Word = { text: string; x: number; y: number; wide: number; size: number; part: "message" | "signature" | "note" | "pause" | "asked" | "under"; crossed: boolean };
/** How wide some words are, in pixels, at a size and thickness. */
export type Measure = (text: string, size: number, thick: number) => number;
export const THICK = { message: 500, signature: 700, note: 700, pause: 500, asked: 700, under: 500 } as const;

const curly = (s: string) => s.replace(/(^|[\s(])'/g, "$1‘").replace(/'/g, "’").replace(/(^|[\s(])"/g, "$1“").replace(/"/g, "”");

/** The message comes with its own "Love from Keith" on the end. That part's written bigger. */
type Written = Pick<CardView, "message" | "name" | "called" | "how" | "pause" | "asked" | "first"> & Partial<Pick<AnyCard, "person">>;
export function parts(card: Written): { message: string; signature: string; note: string; pause: string; asked: string; under: string } {
  const text = curly(card.message.replace(/\s+/g, " ").trim());
  const signed = /(?:^|[.!?)…]\s+)((?:love|regards|yours)\b[^.!?]*\bfrom\s.*)$/i.exec(text);
  const message = signed ? text.slice(0, text.length - signed[1]!.length).trim() : text;
  const wrong = card.how === "wrong" && !!card.called;
  return {
    message,
    signature: card.first ? `Love from ${curly(card.first)}. No, ${curly(wrong ? card.called! : card.name)}. Apparently.` : signed?.[1] ?? (wrong ? `Love from ${card.called}, apparently` : `Love from ${card.name}`),
    note: wrong ? `It’s ${card.name}.` : "",
    pause: pauseNote(card.pause),
    asked: card.asked ? `“${card.asked}”` : "", // exactly as it was on their screen
    under: card.asked ? underIt(homeOf(card.person ?? "neighbour"), card.asked) : "",
  };
}

type Token = { text: string; crossed: boolean };
function tokens(text: string, crossOut: string, last = true): Token[] {
  const low = text.toLowerCase(), out = crossOut.toLowerCase(), at = out ? (last ? low.lastIndexOf(out) : low.indexOf(out, low.indexOf("from ") + 5)) : -1;
  const split = (s: string, crossed: boolean) => s.split(/(?<=\s)/).filter((w) => w.trim()).map((w) => ({ text: w.trim(), crossed }));
  if (at < 0) return split(text, false);
  const end = at + crossOut.length, tail = /^\S*/.exec(text.slice(end))![0];
  return [...split(text.slice(0, at), false), ...split(text.slice(at, end), true), ...(tail ? [{ text: tail, crossed: false }] : []), ...split(text.slice(end + tail.length), false)];
}
/** A comma sticks to the word before it. */
const sticks = (t: Token) => /^[,.!?;:)…]/.test(t.text);

/** Works out where every word goes, as big as it can be. Everything stays inside ROOM. */
export function layout(card: Written, measure: Measure): Word[] {
  const { message, signature, note, pause, asked, under: ours } = parts(card);
  const crossed = note ? curly(card.called!).replace(/\s+/g, " ").trim() : "";
  // The one they started with goes too: "Love from Barry. No, Brian. Apparently."
  const at = card.first ? signature.indexOf(". No, ") + 2 : 0, signed = [...tokens(signature.slice(0, at), at ? curly(card.first!) : "", false), ...tokens(signature.slice(at), crossed)];
  const across = ROOM.right - ROOM.left, down = ROOM.bottom - ROOM.top;
  const block = (list: Token[], part: Word["part"], size: number, leading: number, top: number) => {
    const wide = (t: string) => measure(t, size, THICK[part]), space = wide("n n") - wide("nn");
    const lines: { words: { t: Token; wide: number; gap: number }[]; wide: number }[] = [];
    for (const t of list) {
      const w = wide(t.text), line = lines.at(-1), gap = sticks(t) ? 0 : space;
      if (line && (line.wide + gap + w <= across || sticks(t))) { line.words.push({ t, wide: w, gap }); line.wide += gap + w; }
      else lines.push({ words: [{ t, wide: w, gap: 0 }], wide: w });
    }
    // Don't leave one little word alone on the last line.
    const [before, last] = lines.slice(-2);
    if (last && before && last !== before && last.words.length === 1 && before.words.length > 3 && !sticks(last.words[0]!.t)) {
      const moved = before.words.pop()!;
      if (!sticks(moved.t) && last.wide + space + moved.wide <= across) { before.wide -= moved.gap + moved.wide; last.words[0]!.gap = space; last.words.unshift({ ...moved, gap: 0 }); last.wide += space + moved.wide; }
      else before.words.push(moved);
    }
    const words = lines.flatMap((line, row) => {
      let x = WIDE / 2 - line.wide / 2;
      return line.words.map(({ t, wide: w, gap }): Word => { x += gap; const word = { text: t.text, x, y: top + size * (0.86 + row * leading), wide: w, size, part, crossed: t.crossed }; x += w; return word; });
    });
    return { words, tall: lines.length ? size * (1.1 + (lines.length - 1) * leading) : 0, wide: Math.max(0, ...lines.map((l) => l.wide)) };
  };
  // "Love from Margaret" goes on one line if it can.
  const opening = `${signature.slice(0, signature.toLowerCase().indexOf("from") + 5)}${crossed || /from (\S+)/i.exec(signature)?.[1] || ""},`;
  const all = (scale: number, trim: number) => {
    const big = 92 * scale, fits = across / (measure(opening, big, THICK.signature) * 1.02), sign = fits < 1 && fits > 0.7 ? big * fits : big;
    const cut = (t: Token) => (t.text.length > trim ? { ...t, text: `${t.text.slice(0, trim)}…` } : t);
    let words = tokens(message, "").map(cut);
    if (trim < 99 && words.length > 40) words = [...words.slice(0, 40), { text: "…", crossed: false }];
    const a = block(words, "message", 64 * scale, 1.2, 0);
    const b = block(signed.map(cut).slice(0, trim < 99 ? 14 : 99), "signature", sign, 1.06, a.tall + (a.tall ? 34 * scale : 0));
    const under = a.tall + (a.tall ? 34 * scale : 0) + b.tall + 14 * scale;
    const n = block(note ? [{ text: note, crossed: false }] : [], "note", 66 * scale, 1, under);
    const down = n.tall ? under + n.tall + 6 * scale : under, p = block(pause ? [{ text: pause, crossed: false }] : [], "pause", 46 * scale, 1, down);
    const far = p.tall ? down + p.tall : n.tall ? under + n.tall : under - 14 * scale;
    // What they asked goes last, like a PS.
    const q = block(tokens(asked, ""), "asked", 52 * scale, 1.12, far + 26 * scale), o = block(tokens(ours, ""), "under", 46 * scale, 1.1, far + 26 * scale + q.tall);
    return { words: [a, b, n, p, q, o].flatMap((x) => x.words), tall: q.tall ? far + 26 * scale + q.tall + o.tall : far, wide: Math.max(...[a, b, n, p, q, o].map((x) => x.wide)) };
  };
  let best = all(1.24, 99);
  for (let scale = 1.24; scale >= 0.5; scale -= 0.04) { best = all(scale, 99); if (best.tall <= down && best.wide <= across) break; }
  if (best.tall > down || best.wide > across) best = all(0.5, 24); // somebody's been silly
  const push = ROOM.top + Math.max(0, (down - best.tall) / 2);
  return best.words.map((w) => ({ ...w, y: w.y + push }));
}

const font = (part: keyof typeof THICK, size: number) => `${THICK[part]} ${size}px ${SERIF}`;

let drawn: typeof import("./cardmore").DRAW | null = null, guests: typeof import("./guestcard").guestCard | null = null;
/** Fonts have to be here before a canvas can use them, and so do the rest of the pictures. */
export const inked = (person?: AnyCard["person"]) => Promise.all([person === "guest" ? import("./guestcard").then((m) => { guests = m.guestCard; }) : import("./cardmore").then((m) => { drawn = m.DRAW; }), ...[font("message", 60), font("signature", 60), `400 60px ${DISPLAY}`, `600 23px ${PLAIN}`].map((f) => document.fonts.load(f, "Love, ’…"))]).catch(() => {});

/** Which picture, and what it says over the top. If the others won't load, there's always the first. */
function picture(c: CanvasRenderingContext2D, { person, front = 0, how, guest }: AnyCard): string {
  if (guest && guests) { guests(c, guest, front, how); return guestTitle(guest.look.love, front); }
  const whose = person === "guest" ? "neighbour" : person, draw = drawn?.[whose][front];
  (draw ?? FIRST[whose])(c, how);
  return FRONTS[whose][draw ? front : 0]!.title;
}

export function paint(canvas: HTMLCanvasElement, card: AnyCard, size = 1) {
  canvas.width = WIDE * size;
  canvas.height = TALL * size;
  const c = canvas.getContext("2d");
  if (!c) return;
  c.scale(size, size);
  c.fillStyle = "#fff";
  c.fillRect(0, 0, WIDE, TALL);
  const title = picture(c, card);

  c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
  let big = 132;
  do { c.font = `400 ${big}px ${DISPLAY}`; big -= 4; } while (c.measureText(title).width > 940 && big > 40);
  c.strokeStyle = INK; c.lineWidth = 30; c.fillStyle = "#ffe04a";
  c.strokeText(title, WIDE / 2, 154);
  c.fillText(title, WIDE / 2, 154);

  c.textAlign = "left";
  const words = layout(card, (text, s, thick) => { c.font = `${thick} ${s}px ${SERIF}`; return c.measureText(text).width; });
  for (const w of words) {
    c.font = font(w.part, w.size);
    c.fillStyle = w.part === "note" ? RED : (w.part === "signature" && !w.crossed) || w.part === "asked" ? BLUE : INK;
    if (w.part === "note") { c.save(); c.translate(w.x + w.wide / 2, w.y); c.rotate(-0.04); c.fillText(w.text, -w.wide / 2, 0); c.restore(); }
    else c.fillText(w.text, w.x, w.y);
  }
  for (const w of words) if (w.crossed) {
    // Two goes at it, with some feeling. You can still read what you called them.
    const y = w.y - w.size * 0.25, by = w.size * 0.24;
    c.strokeStyle = RED; c.lineWidth = Math.max(5, w.size * 0.065); c.lineCap = "round";
    for (const s of [1, -0.8]) { c.beginPath(); c.moveTo(w.x - 9, y + by * s); c.quadraticCurveTo(w.x + w.wide * 0.45, y + by * 0.35, w.x + w.wide + 9, y - by * s); c.stroke(); }
  }

  c.textAlign = "center";
  c.font = `400 40px ${DISPLAY}`; c.fillStyle = BLUE;
  c.fillText(TITLE, WIDE / 2, 1288);
  // Where to go for one of your own. Pictures get passed on without their links.
  c.font = `600 23px ${PLAIN}`; c.fillStyle = INK;
  c.fillText(location.host, WIDE / 2, 1322);
  c.strokeStyle = INK; c.lineWidth = 24; c.lineJoin = "miter";
  c.strokeRect(0, 0, WIDE, TALL);
}

/** A picture to send. Null if this browser can't make one. */
export async function drawCard(card: AnyCard): Promise<File | null> {
  await inked(card.person);
  const canvas = document.createElement("canvas");
  paint(canvas, card);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png")).catch(() => null);
  return blob && new File([blob], "christmas-card.png", { type: "image/png" });
}
