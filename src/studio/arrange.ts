/** Hangs the page's own words and buttons in the room. The same sums whether the room is 3D or a still picture. */
import { headline, lens, panel, pin, plate, sizeOf, type Beat, type Plan, type Pt, type Quad, type Shot, type Side, type V3 } from "./layout";

export type Slots = Partial<Record<"headline" | "plateA" | "plateB" | "page" | "bubble" | "sayA" | "sayB", HTMLElement | null>> & { names?: Map<string, HTMLElement> };
type Now = { W: number; H: number; p: Plan; mode: "home" | "talk"; beat: Beat; shot: Shot; host: { at: V3; size: number }; page: V3[] | null; yap: Side | null; names?: Map<string, V3> };

const HEAD_TOP: Record<Side, number> = { a: 4.05, b: 4.5 };
const show = (el: HTMLElement, on: boolean) => { const v = on ? "visible" : "hidden"; if (el.style.visibility !== v) el.style.visibility = v; };
const fit = (el: HTMLElement, w: number, h: number) => { const id = `${w}x${h}`; if (el.dataset.fit !== id) { el.dataset.fit = id; el.style.width = `${w}px`; el.style.height = `${h}px`; } };

export function arrange(slots: Slots, n: Now) {
  const { W, H, p, beat } = n, see = lens(n.shot, W, H), home = lens(p.shots.ask, W, H);
  const carry = (el: HTMLElement | null | undefined, corners: V3[], [w, h]: [number, number], on: boolean) => {
    if (!el) return;
    show(el, on);
    if (!on) return;
    fit(el, w, h);
    el.style.transform = pin(w, h, corners.map(see) as Quad);
  };
  const rest = (corners: V3[]) => sizeOf(corners.map(home) as Quad);
  if (slots.headline) { const c = headline(p); carry(slots.headline, c, rest(c), true); slots.headline.style.opacity = beat === "ask" ? "1" : "0"; }
  for (const [el, side] of [[slots.plateA, "a"], [slots.plateB, "b"]] as const) { const c = plate(p, side); carry(el, c, rest(c), true); }
  if (slots.page) carry(slots.page, n.page ?? [], sizeOf(panel(p.page.at, p.page.w, p.page.h).map(lens(p.shots.proof, W, H)) as Quad), n.page !== null);

  const hang = (el: HTMLElement, [x, y]: Pt, side: "below" | "left" | "right" | "above", at = 0.5, roof = 8) => {
    const w = el.offsetWidth, h = el.offsetHeight;
    const left = side === "left" ? x - w : side === "right" ? x : x - w * at, top = side === "below" ? y : side === "above" ? y - h : y - h / 2;
    const safe = Math.min(W - w - 14, Math.max(14, left));
    el.dataset.say = side;
    el.style.setProperty("--tail", `${Math.min(w - 36, Math.max(26, x - safe))}px`);
    el.style.transform = `translate(${safe.toFixed(1)}px,${Math.max(roof, top).toFixed(1)}px)`;
  };
  if (slots.bubble) {
    const { at: g, size: k } = n.host, side = p.cloud[beat].say;
    hang(slots.bubble, see(side === "below" ? [g[0], g[1] - 1.2 * k, g[2]] : [g[0] + (side === "left" ? -1.6 : 1.6) * k, g[1], g[2]]), side);
    show(slots.bubble, true);
  }
  // What people shout stays under the headline on the home page, and under the name of the game everywhere else.
  const roof = n.mode === "home" ? Math.max(...headline(p).slice(2).map((c) => see(c)[1])) + 4 : 62;
  for (const [el, side] of [[slots.sayA, "a"], [slots.sayB, "b"]] as const) {
    if (!el) continue;
    const { at, size } = p.pods[side];
    hang(el, see([at[0], (HEAD_TOP[side] + 0.1) * size, 0]), "above", side === "a" ? 0.4 : 0.6, roof);
    const on = String(n.mode === "talk" || (beat === "ask" && n.yap === side));
    if (el.dataset.on !== on) el.dataset.on = on;
  }
  if (slots.names && n.names) for (const [id, v] of n.names) { const el = slots.names.get(id); if (el) { const [x, y] = see(v); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,0)`; show(el, true); } }
}

/** With no 3D, the room is a picture and the proof goes up where the headline was, with the host peeping out below. */
export function arrangeStill(slots: Slots, W: number, H: number, p: Plan, mode: "home" | "talk", beat: Beat) {
  const { at, text } = p.screen, shown = beat === "proof", h = 2.35, w = Math.min(text.w, p.tall ? 4.4 : 6.2);
  const spot: V3 = [at[0], at[1] + text.y - (p.tall ? 0.25 : 0.3), at[2] + 0.3];
  const flat: Plan = { ...p, page: { at: spot, w, h, yaw: 0 }, shots: { ...p.shots, proof: p.shots.ask }, cloud: { ...p.cloud, proof: p.cloud.ask } };
  arrange(slots, { W, H, p: flat, mode, beat: shown ? "proof" : "ask", shot: p.shots.ask, host: { at: p.cloud.ask.at, size: p.cloud.ask.size }, yap: null, page: shown ? panel(spot, w, h) : null });
}
