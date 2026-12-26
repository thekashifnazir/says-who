import * as T from "three";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { dress, PROP_IDS } from "../src/studio/props";

// A pretend canvas, because there's no page here to draw on.
beforeEach(() => vi.stubGlobal("document", { fonts: { load: () => Promise.resolve() }, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) }));
afterEach(() => vi.unstubAllGlobals());

const holder = () => ({ torso: new T.Group(), head: new T.Group(), left: new T.Group(), right: new T.Group(), sleeve: new T.Group() });

it("has something to bring for every night", () => {
  expect([...PROP_IDS].sort()).toEqual(["agenda", "certificate", "gingerbread", "glove", "library", "newsletter", "parking", "pie", "quiz", "raffle", "smoothie", "snow", "snowman", "sponsor", "trophy"]);
});

it("puts it on, keeps it simple, and takes all of it off again", () => {
  for (const id of PROP_IDS) {
    const on = holder(), worn = dress(on, id), meshes = () => Object.values(on).reduce((n, g) => { g.traverse((o) => { if (o instanceof T.Mesh) n++; }); return n; }, 0);
    expect(meshes(), id).toBeGreaterThan(0);
    expect(meshes(), id).toBeLessThan(50); // it's a phone
    worn.undo();
    expect(meshes(), id).toBe(0);
  }
  for (const none of [null, undefined, "toString", "a night we've never heard of"]) { const on = holder(); expect(dress(on, none)).toMatchObject({ instead: false, up: 0 }); expect(on.left.children).toHaveLength(0); }
});
