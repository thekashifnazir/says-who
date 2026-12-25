/** Short studio noises, made on the spot. They follow the same sound switch as the voice, and only ever play after a tap. */
import { readSetting } from "../keys";

let ctx: AudioContext | null = null;
let hiss: AudioBuffer | null = null;
function out() {
  if (readSetting("sound") === "off" || typeof AudioContext === "undefined") return null;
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
  lock() { const c = out(); if (!c) return; note(c, 190, 0, 0.16, 0.2, "square", 120); note(c, 82, 0.05, 0.9, 0.22, "sine", 55); },
  raise(rung: number) { const c = out(); if (!c) return; const f = 220 * 1.26 ** rung; note(c, f, 0, 0.18, 0.16, "square", f * 1.5); note(c, f * 1.5, 0.12, 0.5, 0.14); note(c, 70, 0.02, 0.5, 0.2, "sine", 48); },
  right() { const c = out(); if (!c) return; note(c, 784, 0, 0.35, 0.13); note(c, 1175, 0.13, 0.6, 0.13); for (let i = 0; i < 16; i++) noise(c, 0.1 + i * 0.09 + Math.random() * 0.05, 0.09, 0.05, 1500, 1900); },
  wrong() { const c = out(); if (!c) return; note(c, 196, 0, 0.3, 0.1, "sawtooth", 185); note(c, 147, 0.32, 0.7, 0.1, "sawtooth", 98); },
  splat() { const c = out(); if (!c) return; noise(c, 0, 0.42, 0.2, 1700, 190); note(c, 120, 0, 0.24, 0.24, "sine", 42); for (const [at, f] of [[0.28, 210], [0.42, 300], [0.54, 240]] as const) note(c, f, at, 0.1, 0.12, "sine", f * 2.2); },
  proof() { const c = out(); if (!c) return; noise(c, 0, 0.5, 0.12, 400, 2600); note(c, 110, 0.34, 0.5, 0.2, "sine", 62); noise(c, 0.36, 0.9, 0.04, 6500, 5200); },
};
