import { statSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { placeAfter, tuneFor } from "../src/music";

it("picks a tune up where it left off, wherever that is in the loop", () => {
  expect(placeAfter("door", 0.5, 10)).toBeCloseTo(10.5);
  expect(placeAfter("door", 0.5, 25.71429 + 3)).toBeCloseTo(3.5);
  expect(placeAfter("card", 17, 17.14796 * 2 + 1)).toBeCloseTo(0.5 + (17 + 1 - 0.5) % 17.14796);
});

it("gives everybody their own tune, and the spare one the second time running", () => {
  expect(tuneFor("AAAA", "neighbour")).toBe("neighbour");
  expect(tuneFor("AAAA", "neighbour")).toBe("neighbour"); // the same all through a round
  expect(tuneFor("BBBB", "neighbour")).toBe("spare");
  expect(tuneFor("CCCC", "neighbour")).toBe("neighbour");
  expect(tuneFor("DDDD", "boss")).toBe("boss");
});

it("keeps every tune and noise small", () => {
  for (const f of ["door", "card", "neighbour", "gym", "boss", "spare"]) expect(statSync(`public/music/${f}.mp3`).size, f).toBeLessThan(300_000);
  for (const f of ["win", "more", "splat", "slam", "cricket"]) expect(statSync(`public/noises/${f}.mp3`).size, f).toBeLessThan(60_000);
});

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); vi.resetModules(); });
it("drops under their voice, and stops dead while the microphone's on", async () => {
  vi.resetModules(); vi.useFakeTimers();
  const on = new Map<string, () => void>(), ramps: [number, number][] = [];
  const param = () => { const p = { value: 1, cancelScheduledValues: () => {}, setValueAtTime: () => {}, setTargetAtTime: () => {}, linearRampToValueAtTime: (to: number, at: number) => { p.value = to; ramps.push([to, at]); } }; return p; };
  const gains: ReturnType<typeof param>[] = [], hears = new Set<() => void>(), talks = new Set<() => void>();
  let listening = false, talking = false;
  const audio = { state: "running", currentTime: 10, destination: {}, decodeAudioData: async () => ({}) }, node = { connect: (n: unknown) => n, disconnect: () => {} };
  vi.stubGlobal("window", { requestIdleCallback: (f: () => void) => f() }); vi.stubGlobal("requestIdleCallback", (f: () => void) => f());
  vi.stubGlobal("document", { hidden: false, addEventListener: () => {} }); vi.stubGlobal("addEventListener", (n: string, f: () => void) => on.set(n, f)); vi.stubGlobal("__PICS__", "x");
  vi.stubGlobal("fetch", async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) }));
  vi.stubGlobal("GainNode", class { gain = param(); connect = node.connect; disconnect = node.disconnect; constructor() { gains.push(this.gain); } });
  vi.stubGlobal("AudioBufferSourceNode", class { playbackRate = param(); context = audio; connect = node.connect; start = () => {}; stop = () => {}; });
  vi.doMock("../src/listen", () => ({ isListening: () => listening, whenListening: (w: () => void) => { hears.add(w); return () => {}; } }));
  vi.doMock("../src/mumble", () => ({ isTalking: () => talking, whenTalking: (w: () => void) => { talks.add(w); return () => {}; }, woken: () => audio }));
  vi.doMock("react", () => ({ useEffect: (f: () => void) => f(), useSyncExternalStore: () => null }));
  const { useMusic } = await import("../src/music");
  useMusic("boss");
  await vi.advanceTimersByTimeAsync(50);
  const duck = gains[1]!, tell = (who: Set<() => void>) => { for (const w of who) w(); };
  expect(duck.value).toBe(1);
  talking = true; tell(talks);
  expect(duck.value).toBe(0.25);
  listening = true; talking = false; tell(hears);
  expect(duck.value).toBe(0); // nothing at all, not just quiet
  expect(ramps.at(-1)![1] - audio.currentTime).toBeLessThan(0.051);
  talking = true; tell(talks);
  expect(duck.value).toBe(0);
  listening = talking = false; tell(hears);
  expect(duck.value).toBe(1);
  vi.doUnmock("../src/listen"); vi.doUnmock("../src/mumble"); vi.doUnmock("react");
});
