import { afterEach, describe, expect, it, vi } from "vitest";
import { assemblyai, elevenlabs, NAMES_TO_LISTEN_FOR, type Ear } from "../src/ears";

const talk = (ear: Ear, chunks = 10) => { for (let i = 0; i < chunks; i++) ear.pack(new ArrayBuffer(4)); };

it("AssemblyAI: words as they come, and the end only once they've let go", () => {
  const ear = assemblyai("t");
  const turn = (turn_order: number, transcript: string, end_of_turn = false) => ear.hear({ type: "Turn", turn_order, transcript, end_of_turn, speaker_label: "A" });
  expect(ear.hear({ type: "Begin" })).toBe("started");
  ear.fresh();
  expect(turn(0, "This is")).toBe("text");
  expect(turn(0, "This is, er,", true)).toBe("text"); // a very long pause. They're still holding the button
  expect(turn(1, "Kei")).toBe("text");
  expect(JSON.parse(ear.finish())).toEqual({ type: "ForceEndpoint" });
  expect(turn(1, "Keith.", true)).toBe("final");
  expect(ear.text()).toBe("This is, er, Keith.");
  expect(ear.hear({ type: "Error", error: "no credit" })).toBe("refused");
});

it("AssemblyAI: an empty ending still counts, and the next go starts clean", () => {
  const ear = assemblyai("t");
  ear.fresh();
  ear.hear({ type: "Turn", turn_order: 0, transcript: "Morning!", end_of_turn: true });
  ear.finish();
  expect(ear.hear({ type: "Turn", turn_order: 1, transcript: "", end_of_turn: true })).toBe("final");
  expect(ear.text()).toBe("Morning!");
  ear.fresh();
  expect(ear.text()).toBe("");
  expect(ear.hear({ type: "Turn", turn_order: 2, transcript: "", end_of_turn: true })).toBeNull(); // late, and nothing to do with this go
});

it("ElevenLabs: the same, and it's not believed until it's heard something", () => {
  const ear = elevenlabs("t");
  expect(ear.hear({ message_type: "session_started" })).toBe("started");
  ear.fresh();
  talk(ear, 3);
  expect(ear.hear({ message_type: "partial_transcript", text: "Yes." })).toBeNull();
  expect(ear.text()).toBe("");
  talk(ear);
  expect(ear.hear({ message_type: "partial_transcript", text: "This is" })).toBe("text");
  expect(ear.text()).toBe("This is");
  expect(JSON.parse(ear.finish())).toMatchObject({ commit: true });
  expect(ear.hear({ message_type: "committed_transcript", text: "This is Keith." })).toBe("final");
  expect(ear.text()).toBe("This is Keith.");
  expect(ear.hear({ message_type: "quota_exceeded" })).toBe("refused");
});

it("never says who's speaking: there's only one of you", () => {
  for (const ear of [assemblyai("t"), elevenlabs("t")]) expect(ear.url).not.toMatch(/speaker|diarize/);
});

it("listens out for a hundred ordinary names, the same for everybody", () => {
  expect(new Set(NAMES_TO_LISTEN_FOR).size).toBe(NAMES_TO_LISTEN_FOR.length);
  expect(NAMES_TO_LISTEN_FOR.length).toBeLessThanOrEqual(100); // AssemblyAI turns away more
  expect(JSON.parse(new URL(assemblyai("t").url).searchParams.get("keyterms_prompt")!)).toEqual(NAMES_TO_LISTEN_FOR);
});

/* ---------- A round, against a pretend server ---------- */

type Sent = string | ArrayBuffer;
/** Stands in for both services. AssemblyAI's rules are from their docs: a few new lines a minute, and "Too many concurrent sessions" after that. */
class Pretend {
  static OPEN = 1; static all: Pretend[] = []; static full = false; static slow = 0;
  readyState = 0; binaryType = ""; sent: Sent[] = []; via: "assemblyai" | "elevenlabs"; turn = 0; got = 0;
  onmessage: (e: { data: string }) => void = () => {}; onclose: () => void = () => {}; onerror: () => void = () => {};
  constructor(public url: string) {
    this.via = url.includes("assemblyai") ? "assemblyai" : "elevenlabs";
    Pretend.all.push(this);
    setTimeout(() => {
      this.readyState = 1;
      if (this.via === "elevenlabs") return this.say({ message_type: "session_started" });
      if (!Pretend.full) return this.say({ type: "Begin" });
      this.say({ type: "Error", error_code: 1008, error: "Unauthorized Connection: Too many concurrent sessions" });
      this.close();
    }, 5);
  }
  say(m: object) { this.onmessage({ data: JSON.stringify(m) }); }
  send(what: Sent) {
    if (this.readyState !== 1) throw new Error("It's shut");
    this.sent.push(what);
    const m = typeof what === "string" ? (JSON.parse(what) as { type?: string; commit?: boolean }) : null;
    if (!m || m.commit === false) { this.got++; return; }
    if (m.type === "Terminate") return;
    const words = `go ${++this.turn}, ${this.got} bits`; // what it heard since last time
    this.got = 0;
    setTimeout(() => this.say(this.via === "assemblyai" ? { type: "Turn", turn_order: this.turn, transcript: words, end_of_turn: true } : { message_type: "committed_transcript", text: words }), 5 + Pretend.slow);
  }
  close() { if (this.readyState !== 3) { this.readyState = 3; this.onclose(); } }
}
let makeSound: ((sound: ArrayBuffer) => void) | null, micOn = false, micsOpened = 0, passes: boolean[], hide: () => void, hidden = false;
const node = { connect: (n: unknown) => n };

async function round() {
  vi.resetModules();
  Pretend.all = []; Pretend.full = false; Pretend.slow = 0; makeSound = null; passes = []; hidden = false; micsOpened = 0;
  vi.stubGlobal("WebSocket", Pretend);
  vi.stubGlobal("document", { get hidden() { return hidden; }, addEventListener: (_: string, f: () => void) => { hide = f; } });
  vi.stubGlobal("addEventListener", () => {});
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: async () => { micsOpened++; const track = { readyState: "live", set enabled(on: boolean) { micOn = on; }, stop() { this.readyState = "ended"; } }; return { getAudioTracks: () => [track] }; } } });
  vi.stubGlobal("AudioContext", class { state = "running"; destination = node; audioWorklet = { addModule: async () => {} }; resume = async () => {}; close = async () => { this.state = "closed"; }; createMediaStreamSource = () => node; });
  vi.stubGlobal("GainNode", class { connect = node.connect; });
  vi.stubGlobal("AudioWorkletNode", class { connect = node.connect; port = { set onmessage(f: ((e: { data: ArrayBuffer }) => void) | null) { makeSound = f && ((data) => f({ data })); } }; });
  const { listen, cool, isListening, warm } = await import("../src/listen");
  const getPass = async (backup: boolean) => { passes.push(backup); return { via: backup ? "elevenlabs" as const : "assemblyai" as const, token: "t" }; };
  const go = async (bits = 6, left = new AbortController()) => {
    const on = await listen(getPass, () => {}, () => {}, left.signal);
    for (let i = 0; i < bits; i++) makeSound?.(new ArrayBuffer(3200));
    return on;
  };
  return { go, cool, isListening, warm, say: async (bits?: number) => await (await go(bits)).stop(), open: () => Pretend.all.filter((s) => s.readyState === 1) };
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("one line for the whole round", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

  it("opens when they first talk, and every go after that shares it", async () => {
    const r = await round();
    await r.warm();
    expect(Pretend.all).toHaveLength(0); // plenty of people type
    expect(await r.say(6)).toBe("go 1, 6 bits");
    expect(await r.say(8)).toBe("go 2, 8 bits");
    expect(await r.say(5)).toBe("go 3, 5 bits");
    expect(Pretend.all).toHaveLength(1);
    expect(passes).toEqual([false]);
    expect(micsOpened).toBe(1);
  });

  it("sends nothing at all between goes", async () => {
    const r = await round();
    await r.say();
    const [line] = Pretend.all, before = line!.sent.length;
    expect(makeSound).toBeNull();
    expect(micOn).toBe(false);
    expect(r.isListening()).toBe(false);
    await wait(100);
    expect(line!.sent).toHaveLength(before);
    expect(line!.readyState).toBe(1);
  });

  it("goes straight to ElevenLabs if AssemblyAI's full, and keeps what they'd already said", async () => {
    const r = await round();
    Pretend.full = true;
    const going = r.go(0);
    await wait(2);
    for (let i = 0; i < 7; i++) makeSound!(new ArrayBuffer(3200));
    expect(await (await going).stop()).toBe("go 1, 7 bits");
    expect(Pretend.all.map((s) => s.via)).toEqual(["assemblyai", "elevenlabs"]);
    expect(passes).toEqual([false, true]);
    await r.say();
    expect(Pretend.all).toHaveLength(2); // and stays with it
  });

  it("closes at the end, when they'd rather type, and when the page is hidden", async () => {
    const r = await round();
    await r.say();
    r.cool();
    await wait(5);
    expect(r.open()).toEqual([]);
    expect(Pretend.all[0]!.sent.at(-1)).toBe(JSON.stringify({ type: "Terminate" })); // or they'd go on charging for it
    await r.say();
    hidden = true; hide();
    await wait(5);
    expect(r.open()).toEqual([]);
    hidden = false; hide();
    const on = await r.go();
    hidden = true; hide(); // halfway through a go
    expect(await on.stop()).toBe("go 1, 6 bits");
    await wait(5);
    expect(r.open()).toEqual([]);
  });

  it("opens another if the line drops or gets old, but not before", async () => {
    const r = await round();
    await r.say();
    Pretend.all[0]!.close();
    expect(await r.say()).toBe("go 1, 6 bits");
    expect(Pretend.all).toHaveLength(2);
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now + 290_000);
    await r.say();
    expect(Pretend.all).toHaveLength(2);
    vi.spyOn(Date, "now").mockReturnValue(now + 305_000);
    await r.say();
    expect(Pretend.all).toHaveLength(3);
    expect(r.open()).toHaveLength(1);
    vi.restoreAllMocks();
  });

  it("a go that's called off doesn't turn up in the next one", async () => {
    const r = await round(), left = new AbortController();
    Pretend.slow = 60;
    await r.go(9, left);
    left.abort();
    expect(r.isListening()).toBe(false);
    expect(await r.say(4)).toBe("go 2, 4 bits");
    expect(Pretend.all).toHaveLength(1);
  });

  it("a line that never answers isn't used again", async () => {
    const r = await round();
    Pretend.slow = 5000;
    await r.say();
    Pretend.slow = 0;
    expect(await r.say()).toBe("go 1, 6 bits");
    expect(Pretend.all).toHaveLength(2);
    expect(r.open()).toHaveLength(1);
  });
});
