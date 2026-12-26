/** Short doorstep noises, made on the spot. They follow the same sound switch as the voice, and only ever play after a tap. */
import { read } from "../keys";

let ctx: AudioContext | null = null;
let hiss: AudioBuffer | null = null;
function out() {
  if (read("sound") === "off" || typeof AudioContext === "undefined" || !navigator.userActivation?.hasBeenActive) return null;
  ctx ??= new AudioContext();
  void ctx.resume();
  if (!hiss) { hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  return ctx;
}
function note(c: AudioContext, f: number, at: number, long: number, loud: number, type: OscillatorType = "triangle", to = f) {
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + long + 0.05);
}
function noise(c: AudioContext, at: number, long: number, loud: number, from: number, to: number) {
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + at;
  s.buffer = hiss; f.type = "bandpass"; f.Q.value = 0.8; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + long * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  s.connect(f).connect(g).connect(c.destination); s.start(t, Math.random()); s.stop(t + long + 0.05);
}
export const sfx = {
  /** One rap on the wood. The door plays it three times. `k` is how loud, up to 1. */
  knock(k = 1) { const c = out(); if (!c) return; note(c, 210, 0, 0.09, 0.34 * k, "sine", 95); note(c, 480, 0, 0.04, 0.1 * k, "square", 260); noise(c, 0, 0.05, 0.16 * k, 1400, 500); },
  /** The latch, then the hinge. */
  open() { const c = out(); if (!c) return; note(c, 900, 0, 0.04, 0.08, "square", 500); note(c, 300, 0.05, 0.08, 0.16, "sine", 130); noise(c, 0.1, 0.5, 0.1, 300, 1100); note(c, 310, 0.16, 0.36, 0.022, "sawtooth", 470); note(c, 100, 0.62, 0.16, 0.2, "sine", 55); },
  /** Boots on snow. `near` is 0 at the gate to 1 on the step. */
  step(near: number) { const c = out(); if (!c) return; const k = 0.012 + near * near * 0.11; noise(c, 0, 0.13, k, 900 + near * 500, 420); note(c, 95, 0, 0.09, k * 1.3, "sine", 52); },
  gate() { const c = out(); if (!c) return; note(c, 520, 0, 0.45, 0.014, "sawtooth", 760); note(c, 740, 0.4, 0.3, 0.01, "sawtooth", 560); },
  right() { const c = out(); if (!c) return; for (const [i, f] of [392, 494, 587, 784].entries()) note(c, f, i * 0.09, 1.1 - i * 0.12, 0.11); note(c, 196, 0, 1.1, 0.12, "sine"); note(c, 988, 0.42, 0.8, 0.07); for (let i = 0; i < 10; i++) noise(c, 0.25 + i * 0.1 + Math.random() * 0.05, 0.09, 0.035, 1500, 1900); },
  /** Four sinking notes on something like a trombone. */
  wrong() { const c = out(); if (!c) return; for (const [at, f, to, long] of [[0, 233, 226, 0.3], [0.34, 220, 213, 0.3], [0.68, 208, 201, 0.3], [1.02, 196, 150, 1]] as const) { note(c, f, at, long, 0.07, "sawtooth", to); note(c, f / 2, at, long, 0.09, "triangle", to / 2); } },
  /** Dun. Dunnn. And something low underneath while they work it out. */
  caught() { const c = out(); if (!c) return; for (const [at, f, long] of [[0, 147, 0.4], [0.95, 139, 1.3]] as const) { note(c, f, at, long, 0.12, "sawtooth", f * 0.97); note(c, f / 2, at, long, 0.2, "triangle", f * 0.48); note(c, f * 1.19, at, long, 0.05, "sawtooth", f * 1.16); } note(c, 58, 0, 2.2, 0.12, "sine", 44); noise(c, 1.5, 0.2, 0.09, 700, 2200); },
  /** The front door, in your face. The letterbox carries on after it. */
  slam() { const c = out(); if (!c) return; note(c, 130, 0, 0.5, 0.5, "sine", 34); note(c, 70, 0, 0.7, 0.35, "triangle", 30); noise(c, 0, 0.28, 0.5, 900, 120); for (const [at, k] of [[0.13, 0.07], [0.22, 0.05], [0.29, 0.03]] as const) note(c, 1250, at, 0.07, k, "square", 900); },
  stomp(far: number) { const c = out(); if (!c) return; note(c, 90, 0, 0.12, 0.16 * (1 - far), "sine", 40); noise(c, 0, 0.1, 0.06 * (1 - far), 700, 300); },
  /** A breath let go. */
  phew() { const c = out(); if (!c) return; noise(c, 0.4, 0.55, 0.06, 1500, 600); },
  splat() { const c = out(); if (!c) return; noise(c, 0, 0.42, 0.24, 1700, 190); note(c, 120, 0, 0.24, 0.28, "sine", 42); for (const [at, f] of [[0.28, 210], [0.42, 300], [0.54, 240], [1.5, 260], [2.3, 190]] as const) note(c, f, at, 0.1, 0.1, "sine", f * 2.2); },
};
