import { useEffect, useRef, useSyncExternalStore } from "react";
import type { CardView, Ending, GameView } from "../shared/game";
import { TITLE } from "../shared/title";
import { inked, paint, TALL, WIDE } from "./card";
import { INK } from "./cardart";
import { hub, woken } from "./mumble";
import { lens } from "./studio/lens";
import { COLOURS } from "./theme";
import { begun, fitToShow } from "./falls";

/**
 * A clip of how it ended, made on the player's own phone while it happens: "Have you two met?", his face if it falls, the name, the gunge or the
 * cheer, what your partner says, then the card. Nothing's sent anywhere. The microphone has its own AudioContext (listen.ts), and only the
 * game's own noises go through hub(), so the player's voice can't be in it.
 *
 * It's a bonus, so the ending always comes first. If the pictures slow down at all, it's thrown away and there's no button.
 */
export const W = 720, H = 1280;
const FPS = 30, BITS = 3_200_000, CARD = 2600, FALL = 1700, CARD_AFTER = 1700; // milliseconds of card at the end, of his face falling, and of card if it did, so it's about as long either way
const LONGEST = 20_000; // of filming. Nobody's sharing more than that
const SMOOTH = 45, KEEPS = 0.85; // it has to be running well before we start, and stay that way

/** iPhones and WhatsApp want H.264 in an MP4. A computer can have the other sort, but a phone couldn't send it on. */
export function format(can: (type: string) => boolean, phone: boolean): string | null {
  const mp4 = ['video/mp4;codecs="avc1.42E01F,mp4a.40.2"', 'video/mp4;codecs="avc1.4D401F,mp4a.40.2"', 'video/mp4;codecs="avc1.64001F,mp4a.40.2"'];
  return [...mp4, ...(phone ? [] : ['video/webm;codecs="vp9,opus"', 'video/webm;codecs="vp8,opus"'])].find(can) ?? null;
}
/** Is this a quick enough phone, running well enough, to do both? */
export const quickEnough = (fps: number, cores = 8, memory = 8) => fps >= SMOOTH && cores >= 4 && memory >= 4;

/** What's written over the picture: who's talking, and what you said. */
export type Words = { by: "him" | "partner"; text: string; said?: string } | null;

/* ---------- Drawing ---------- */

type C = CanvasRenderingContext2D;
const DISPLAY = '"Bagel Fat One", sans-serif', PLAIN = '"Bricolage Grotesque Variable", system-ui, sans-serif';
/** Splits a line to fit. */
export function wrap(text: string, wide: number, measure: (t: string) => number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const longer = lines.length ? `${lines.at(-1)} ${word}` : word;
    if (lines.length && measure(longer) <= wide) lines[lines.length - 1] = longer; else lines.push(word);
  }
  return lines;
}
function title(c: C, y: number) {
  c.textAlign = "center"; c.lineJoin = "round"; c.font = `400 62px ${DISPLAY}`; c.strokeStyle = INK; c.lineWidth = 16; c.fillStyle = "#ffe04a";
  c.strokeText(TITLE, W / 2, y); c.fillText(TITLE, W / 2, y);
}
/** Up by the title, because every app covers the bottom of a video with its own buttons. */
function address(c: C, y: number) {
  const host = location.host;
  let size = 30;
  do c.font = `700 ${size--}px ${PLAIN}`; while (c.measureText(host).width > W - 120);
  const wide = c.measureText(host).width + 36;
  c.fillStyle = INK; c.beginPath(); c.roundRect((W - wide) / 2, y - 32, wide, 46, 23); c.fill();
  c.fillStyle = "#fff"; c.fillText(host, W / 2, y);
}
/** Everything that goes over the picture, drawn once for each line, not once for each frame. */
function letter(c: C, words: Words) {
  c.clearRect(0, 0, W, H);
  title(c, 92); address(c, 150);
  if (!words?.text) return caption(c, words?.said);
  const partner = words.by === "partner", text = words.text.replaceAll("...", "…").replaceAll("'", "’");
  let size = 50, lines: string[] = [];
  do { c.font = `700 ${size}px ${PLAIN}`; lines = wrap(text, W - 150, (t) => c.measureText(t).width); size -= 3; } while (lines.length > 4 && size > 26);
  const step = (size + 3) * 1.2, tall = lines.length * step + 44 + (partner ? 34 : 0), wide = Math.max(partner ? 250 : 0, ...lines.map((l) => c.measureText(l).width)) + 64, x = (W - wide) / 2, y = 200;
  c.fillStyle = partner ? "#ffe04a" : "#fff"; c.strokeStyle = INK; c.lineWidth = 8;
  c.beginPath(); c.roundRect(x, y, wide, tall, 34); c.fill(); c.stroke();
  c.fillStyle = INK;
  lines.forEach((l, i) => c.fillText(l, W / 2, y + 22 + (partner ? 34 : 0) + step * (i + 0.78)));
  if (partner) { c.font = `700 25px ${PLAIN}`; c.fillText("Your partner", W / 2, y + 36); }
  caption(c, words.said);
}
/** What you said, across the bottom. */
function caption(c: C, said?: string) {
  if (said) {
    c.strokeStyle = INK; c.lineWidth = 8;
    let big = 60;
    do c.font = `400 ${big--}px ${DISPLAY}`; while (c.measureText(said).width > W - 110);
    const w = c.measureText(said).width + 60;
    c.fillStyle = "#2742a6"; c.beginPath(); c.roundRect((W - w) / 2, 1000, w, 100, 30); c.fill(); c.stroke();
    c.fillStyle = "#fff"; c.fillText(said, W / 2, 1069);
  }
}
/** The middle of the doorstep, whatever shape the screen is. */
export function crop(w: number, h: number): [x: number, y: number, w: number, h: number] {
  const wide = Math.min(w, (h * W) / H), tall = Math.min(h, (w * H) / W);
  return [(w - wide) / 2, (h - tall) / 2, wide, tall];
}

/* ---------- Filming ---------- */

type Film = { code: string; page: string; type: string; rec: MediaRecorder; bits: Blob[]; c: C; over: C; tap: MediaStreamAudioDestinationNode | null; hub: AudioNode | null; from: number; drew: number; counting: number; count: number; fps: number; timer: number; stuck: number; card: boolean; fell: boolean; dropped: boolean };
let film: Film | null = null;
const made = new Map<string, File>(), watchers = new Set<() => void>();
const tellThem = () => { for (const w of watchers) w(); };

function sheet(): C { const el = document.createElement("canvas"); el.width = W; el.height = H; return el.getContext("2d", { alpha: true })!; }
/** Everything off and put away. What's been filmed is only kept if it finished properly. */
function wrapUp(keep: boolean) {
  const now = film;
  if (!now) return;
  film = null; lens.frame = null;
  clearInterval(now.timer); clearTimeout(now.stuck);
  now.dropped = !keep;
  try { if (now.rec.state !== "inactive") now.rec.stop(); } catch { /* it had stopped */ }
  if (now.tap && now.hub) now.hub.disconnect(now.tap);
  for (const t of now.rec.stream.getTracks()) t.stop();
}
export const cut = () => wrapUp(false);
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden) cut(); });

function start(code: string, page: string): Film | null {
  cut();
  const { hardwareConcurrency: cores, deviceMemory: memory } = navigator as Navigator & { deviceMemory?: number };
  if (typeof MediaRecorder === "undefined" || !("captureStream" in HTMLCanvasElement.prototype) || matchMedia("(prefers-reduced-motion: reduce)").matches || !quickEnough(lens.fps, cores, memory)) return null;
  const type = format((t) => MediaRecorder.isTypeSupported(t), matchMedia("(pointer: coarse)").matches);
  if (!type) return null;
  try {
    const c = sheet(), over = sheet(), stream = c.canvas.captureStream(FPS), audio = woken(), tap = audio?.createMediaStreamDestination() ?? null, from = audio && hub(audio);
    if (tap && from) { from.connect(tap); stream.addTrack(tap.stream.getAudioTracks()[0]!); }
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: BITS, audioBitsPerSecond: 128_000 });
    const now: Film = { code, page, type, rec, bits: [], c, over, tap, hub: from, from: performance.now(), drew: 0, counting: 0, count: 0, fps: lens.fps, timer: 0, stuck: 0, card: false, fell: false, dropped: false };
    rec.ondataavailable = (e) => { if (e.data.size) now.bits.push(e.data); };
    rec.onerror = () => { if (film === now) cut(); };
    rec.onstop = () => {
      if (now.dropped || !now.bits.length) return;
      const plain = type.split(";")[0]!;
      made.clear(); made.set(code, new File(now.bits, `have-you-two-met.${plain === "video/mp4" ? "mp4" : "webm"}`, { type: plain }));
      tellThem();
    };
    film = now;
    lens.frame = (picture) => shoot(now, picture);
    now.stuck = window.setTimeout(() => { if (film === now) cut(); }, LONGEST * 4); // they've wandered off
    rec.start(1000);
    return now;
  } catch { cut(); return null; } // no clip, then. There's still the card
}

/** One picture, straight after it's drawn. Half of them's plenty. */
function shoot(now: Film, picture: HTMLCanvasElement) {
  if (now.card || now.rec.state !== "recording") return;
  const at = performance.now();
  now.count++;
  if (!now.counting) { now.counting = at; now.count = 0; }
  else if (at - now.counting > 1000) {
    if ((now.count * 1000) / (at - now.counting) < now.fps * KEEPS) return cut(); // it's holding up the ending, and the ending matters more
    now.counting = at; now.count = 0;
  }
  if (at - now.drew < 1000 / FPS - 6) return;
  now.drew = at;
  now.c.drawImage(picture, ...crop(picture.width, picture.height), 0, 0, W, H);
  now.c.drawImage(now.over.canvas, 0, 0);
}
const say = (now: Film, words: Words) => letter(now.over, words);
const roll = (now: Film) => { if (now.rec.state === "paused") { now.counting = 0; now.rec.resume(); } };

/** The card slides up at the end. The doorstep's gone small by now, so this keeps its own time. */
async function showCard(now: Film, card: CardView) {
  now.card = true;
  await inked();
  if (film !== now) return;
  const small = document.createElement("canvas"), size = 0.62, began = performance.now();
  paint(small, card, size);
  letter(now.over, null);
  const step = () => {
    if (film !== now) return;
    const t = performance.now() - began, up = Math.min(1, t / 380), ease = 1 - (1 - up) ** 3, w = WIDE * size, h = TALL * size, { c } = now;
    c.fillStyle = now.page; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, 690 + (1 - ease) * 900); c.rotate(-0.03 * ease); c.drawImage(small, -w / 2, -h / 2, w, h); c.restore();
    c.drawImage(now.over.canvas, 0, 0);
    if (t > (now.fell ? CARD_AFTER : CARD)) wrapUp(true);
  };
  now.timer = window.setInterval(step, 1000 / FPS);
  step();
}

/** From "Have you two met?" till they've finished asking. Then it waits, however long you stand there. */
export function useFilmAsking(game: GameView, asking: boolean) {
  const { code, person, phase, role, mode } = game, here = phase === "introduce" && role === "you" && mode === "solo", text = game.aside?.text;
  useEffect(() => {
    if (!here || !asking || !text) return;
    const now = start(code, COLOURS[person].page.panel);
    if (now) say(now, { by: "partner", text });
    return () => { if (film === now && now?.rec.state === "recording") now.rec.pause(); };
  }, [here, asking]); // eslint-disable-line react-hooks/exhaustive-deps
  // "Not yet!" and it's back to the chat, so that one's no good. If they'd said the name, the ending's picked it up by now.
  useEffect(() => { if (!here) return; return () => { const was = film; setTimeout(() => { if (was && film === was && was.rec.state === "paused") cut(); }, 1500); }; }, [here]);
}

/** And then the best bit: his face, as he hears the wrong name. Then it waits again, unless they've saved it already. */
export function useFilmFall(game: GameView) {
  const { code, fell, role } = game, cold = fell === "cold" && role === "you";
  useEffect(() => {
    const now = film;
    if (!cold || now?.code !== code || now.fell) return;
    now.fell = true;
    const name = fitToShow(begun.get(code) ?? "");
    say(now, { by: "him", text: "", said: name ? `“This is… ${name}…”` : "“This is…”" }); roll(now);
    const t = setTimeout(() => { if (film === now && now.rec.state === "recording") now.rec.pause(); }, FALL);
    return () => clearTimeout(t); // the ending's started, and carries on filming
  }, [cold]); // eslint-disable-line react-hooks/exhaustive-deps
}

type Told = { live: boolean; how: Ending; his: string; turn: "his" | "theirs"; shown: boolean; card: CardView | null | undefined; called: string | null; /** They changed it when his face fell. */ changed?: boolean };
/** The ending, and then the card. Gives back the clip, once there is one. */
export function useFilmEnding(game: GameView & { quit?: unknown }, { live, how, his, turn, shown, card, called, changed }: Told): File | null {
  const { code, person, role, mode, quit } = game, mine = live && role === "you" && mode === "solo" && !quit, theirs = game.aside?.line === 1 ? game.aside.text : "", now = useRef<Film | null>(null), here = useRef(false);
  useEffect(() => {
    if (!mine) return;
    here.current = true;
    now.current = film?.code === code ? film : start(code, COLOURS[person].page.panel); // rumbled, so nobody asked
    if (now.current) roll(now.current);
    return () => { here.current = false; const was = now.current; setTimeout(() => { if (!here.current && was && film === was) cut(); }, 50); }; // gone for good, and not only React checking
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const on = now.current;
    if (!on || film !== on || shown) return;
    const said = how === "caught" ? undefined : changed ? `“…I mean ${called}!”` : `“This is… ${called ?? "er…"}”`;
    say(on, turn === "theirs" && theirs ? { by: "partner", text: theirs, said } : { by: "him", text: his, said });
  }, [turn, theirs, shown]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (now.current && film === now.current && shown && card && !now.current.card) void showCard(now.current, card).catch(cut); }, [shown, card]);
  return useSyncExternalStore((w) => { watchers.add(w); return () => { watchers.delete(w); }; }, () => made.get(code) ?? null, () => null);
}
