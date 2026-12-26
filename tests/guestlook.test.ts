import { afterAll, beforeAll, expect, test, vi } from "vitest";
import * as T from "three";
import { FACES, HAIRS, HATS, HEADS, HOLDS, PETS, kind, TOPS, type GuestLook } from "../shared/guest";
import { drawGuest, portrait, type Mood } from "../src/guestart";
import { loves, other, PLAIN, TOP } from "../src/guestpaint";
import type { Now } from "../src/studio/body";
import { Person } from "../src/studio/cast";
import { Restless } from "../src/studio/moves";

/** One of everything, on everybody. */
const lists = { head: HEADS, hair: HAIRS, hat: HATS, face: FACES, top: TOPS, holds: HOLDS, pet: PETS } as const;
const all: GuestLook[] = HEADS.flatMap((head, i) => (Object.entries(lists) as [keyof typeof lists, readonly string[]][]).flatMap(([k, list]) => list.map((v, j) => ({ ...PLAIN, love: "ferrets", skin: ((i + j) % 6) as 0, hairColour: (j % 6) as 0, topColour: (j % 8) as 0, head, [k]: v }) as GuestLook)));

/** A canvas that only checks what it's given. */
const pen = () => { const said: string[] = [], numbers: number[] = []; return { said, numbers, c: new Proxy({} as Record<string, unknown>, { get: (o, k) => (k in o ? o[k as string] : (...a: unknown[]) => { if (k === "fillText") said.push(String(a[0])); for (const n of a) if (typeof n === "number") numbers.push(n); return { width: 10 }; }), set: (o, k, v) => { o[k as string] = v; return true; } }) as unknown as CanvasRenderingContext2D }; };
beforeAll(() => { vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => pen().c }), fonts: { load: async () => {} } }); });
afterAll(() => { vi.unstubAllGlobals(); });

test("what they love is short, plain and in capitals, whatever's sent", () => {
  const of = (love?: string) => loves({ ...PLAIN, love });
  expect(of("ferrets")).toBe("FERRETS"); expect(of("steam trains")).toBe("STEAM TRAINS"); expect(of()).toBe("");
  expect(of("competitive Morris dancing")).toBe("DANCING"); expect(of("<b>bees</b>!")).toBe("BBEESB");
  expect(of("a".repeat(80)).length).toBeLessThanOrEqual(13);
});
test("their hat never matches their jumper", () => { for (const topColour of [0, 1, 2, 3, 4, 5, 6, 7] as const) for (const hairColour of [0, 1, 2, 3, 4, 5] as const) expect(other({ ...PLAIN, topColour, hairColour })).not.toBe(TOP[topColour]); });

test("nobody can be mistaken for a real faith or people, and only a hat ever changes", () => {
  let changed = 0, seen = 0;
  for (const hair of HAIRS) for (const hat of HATS) for (const face of FACES) for (const top of TOPS) for (const head of HEADS) for (const skin of [0, 1, 2, 3, 4, 5] as const) {
    const look: GuestLook = { ...PLAIN, hair, hat, face, top, head, skin }, now = kind(look), beard = face === "beard" || face === "stubble", why = `${hair} ${hat} ${face}`; seen++;
    if (now.hat === "trilby") { expect(beard, why).toBe(false); expect(["long", "wisps", "curly"], why).not.toContain(hair); }
    if (now.hat === "headband") { expect(beard, why).toBe(false); expect(hair, why).not.toBe("long"); }
    if (now.hat === "beret") expect(["beard", "stubble", "moustache"], why).not.toContain(face);
    if (beard && ["long", "wisps", "bun"].includes(hair)) expect(hair === "long" ? ["bobble", "chef"] : ["crown", "bobble", "chef"], why).toContain(now.hat);
    expect({ ...now, hat }, why).toEqual(look); expect(kind(now)).toEqual(now); expect(now.hat, why).toBe(kind({ ...look, skin: 0 }).hat);
    if (now.hat !== hat) changed++;
  }
  expect(changed / seen).toBeLessThan(0.2); // there's still plenty of variety
});

test("everybody can be drawn, in every mood, with what they love on them", () => {
  for (const look of all) for (const mood of ["warm", "happy", "fishy", "hurt", "awkward"] as Mood[]) {
    const { c, said, numbers } = pen(); drawGuest(c, look, { mood, she: mood === "happy" }); portrait(c, look, 96, { mood });
    expect(numbers.every(Number.isFinite), JSON.stringify(look)).toBe(true); expect(said).toContain("FERRETS");
  }
});

const now = (more: Partial<Now> = {}): Now => ({ mood: "warm", suspicion: 0, talking: false, listening: false, ending: null, since: 0, closed: false, still: false, pointer: [0, 0], partner: 0, reading: false, made: 9, room: { left: 0.3, right: 0.1, up: 0.1, lean: 1, across: 2 }, relief: 99, gone: -1, ...more });
/** Every corner that can be seen, not just the boxes round them. */
const v = new T.Vector3();
const sizes = (p: Person) => { const box = new T.Box3(); p.group.updateMatrixWorld(true); p.group.traverseVisible((o) => { if (o instanceof T.Mesh) { const at = o.geometry.attributes.position as T.BufferAttribute; for (let i = 0; i < at.count; i += 3) box.expandByPoint(v.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld)); } }); return box; };
test("everybody can be built, stands on the step and fits in the doorway", () => {
  for (const look of all) {
    const p = new Person("guest", { look }); for (let i = 0; i < 30; i++) p.update(i / 60, 1 / 60, now({ talking: i > 15 }));
    const { min, max } = sizes(p), why = JSON.stringify(look);
    expect([...min.toArray(), ...max.toArray()].every(Number.isFinite), why).toBe(true); expect(max.x, why).toBeLessThan(1.75); expect(min.x, why).toBeGreaterThan(-1.75); expect(max.y, why).toBeLessThan(4.9);
  }
}, 30_000);
test("nothing they're holding pokes through the shut door", () => {
  const reach = (p: Person) => { let far = -9; for (let i = 0; i < 700; i++) { p.update(i / 60, 1 / 60, now({ closed: true })); if (i % 9 === 0) far = Math.max(far, sizes(p).max.z); } return far; };
  for (const pet of PETS) for (const holds of HOLDS) expect(reach(new Person("guest", { look: { ...PLAIN, pet, holds } })), `${pet} and ${holds}`).toBeLessThan(1.55); // where the glass is
}, 60_000);

test("nobody knocks till they've been finished", () => {
  for (const kind of ["bustle", "bounce", "calm"] as const) {
    const r = new Restless("guest", { kind, busy: false, sips: false });
    for (const made of [0, 1, 2, 3, 4, 5]) for (let i = 0; i < 400; i++) expect(r.step(1 / 60, now({ closed: true, made })).raps).toBe(0);
    for (let i = 0; i < 200; i++) r.step(1 / 60, now({ closed: true, made: 6 }));
    expect(r.move.raps).toBe(3);
  }
});
test("while they're being made there's nobody, then a shape, then a face", () => {
  const tall = (made: number) => { const p = new Person("guest", { made }); for (let i = 0; i < 120; i++) p.update(i / 60, 1 / 60, now({ closed: true, made })); return sizes(p).max.y; };
  expect(tall(0)).toBeLessThan(0.7); expect(tall(1)).toBeGreaterThan(3);
});
