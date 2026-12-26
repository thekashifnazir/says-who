import * as T from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CARRYING, COATS, CUTS, HATS, outfit, SCARVES, TWISTS } from "../shared/arrival";
import type { Ending, PersonId } from "../shared/game";
import { TONIGHT } from "../shared/tonight";
import type { Now } from "../src/studio/cast";
import { Person } from "../src/studio/cast";
import { coming } from "../src/studio/coming";
import { plan } from "../src/studio/layout";
import { Partner } from "../src/studio/partner";

// Everybody who can be on the step, built and moved for real. Only the drawing's pretend. Three.js grumbles rather than throwing, so any grumble fails.
let grumbles: string[] = [];
const grumble = (...said: unknown[]) => { grumbles.push(said.join(" ")); };
beforeEach(() => {
  grumbles = [];
  vi.stubGlobal("document", { fonts: { load: () => Promise.resolve() }, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) });
  for (const how of ["error", "warn"] as const) vi.spyOn(console, how).mockImplementation(grumble);
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); coming.code = ""; coming.twist = null; coming.stopped = false; });

const ENDINGS: (Ending | null)[] = [null, "right", "wrong", "caught", "silent"];
/** Every number in it's a real one, or it'd vanish. */
function sound(group: T.Object3D, who: string) {
  group.updateMatrixWorld(true);
  group.traverse((o) => { if (!o.matrixWorld.elements.every(Number.isFinite)) grumbles.push(`${who}: something's nowhere`); });
}

it("builds every person for every evening, and gets them through every ending", () => {
  for (const person of ["neighbour", "gym", "boss"] as PersonId[]) {
    const who = new Person(person);
    for (const tonight of [null, ...TONIGHT.filter((t) => t.person === person).map((t) => t.id), null]) {
      who.bring(tonight);
      for (const ending of ENDINGS) for (const still of [false, true]) for (let i = 0; i < 8; i++) {
        const now: Now = { mood: "warm", suspicion: i % 3, talking: i % 2 === 1, listening: false, ending, since: i * 0.6, closed: !ending && i < 2, still, pointer: [0, 0], partner: i / 8, reading: !ending && i === 5, room: { left: 0, right: 0, up: 0, lean: 1, across: 2 }, made: 9, relief: 99, gone: ending === "caught" ? i * 0.6 - 2.45 : -1 };
        who.update(i * 0.6, 0.05, now);
      }
      sound(who.group, `${person} ${tonight}`);
    }
  }
  expect(grumbles).toEqual([]);
});

it("builds every outfit your partner's got, and gets them up the path and through every ending", () => {
  // Codes till every coat, cut, hat, scarf and armful has turned up, and every armful's been out with every hat, cut and scarf.
  const want = new Set([...COATS.flatMap((c) => [`coat ${c}`, `hat in ${c}`, `scarf in ${c}`]), ...[true, false].flatMap((g) => HATS.map((h) => `${g} ${h}`)), ...CARRYING.flatMap((a) => HATS.flatMap((h) => CUTS.flatMap((c) => SCARVES.map((s) => `${a} ${h} ${c} ${s}`))))]), codes: string[] = [];
  for (let i = 0; want.size && i < 20000; i++) {
    const code = `DOOR${i}`, o = outfit(code), has = [`coat ${o.coat}`, `hat in ${o.hatIn}`, `scarf in ${o.scarfIn}`, `${o.steamed} ${o.hat}`, `${o.carrying} ${o.hat} ${o.cut} ${o.scarf}`].filter((x) => want.delete(x));
    if (has.length) codes.push(code);
  }
  expect([...want]).toEqual([]);
  coming.code = codes[0]!;
  const them = new Partner(), phone = plan(390, 844), laptop = plan(1366, 768), kinds = Object.keys(TWISTS) as (keyof typeof TWISTS)[];
  for (const [n, code] of codes.entries()) {
    coming.code = code; coming.twist = null; coming.stopped = false;
    const p = n % 2 ? phone : laptop, move = (t: number, partner: number, ending: Ending | null, still = false) => them.update(t, 0.1, p, { partner, ending, since: ending ? t : 0, open: true, still, rush: ending === "caught" });
    for (let i = 0; i <= 30; i++) { if (i === 12) { const kind = kinds[n % kinds.length]!; coming.twist = { at: 40, seconds: TWISTS[kind].seconds, kind }; coming.fresh = true; } coming.stopped = i % 7 > 4; move(i * 0.4, i / 30, null); }
    for (const ending of ENDINGS) for (const still of [false, true]) for (const t of [0, 0.7, 3]) move(t, 1, ending, still);
    sound(them.group, code);
  }
  expect(grumbles).toEqual([]);
});
