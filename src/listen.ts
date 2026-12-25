/** Sound to words, by AssemblyAI, or ElevenLabs if that won't start. The sound never touches our server. */
import { assemblyai, elevenlabs, floor, type Ear } from "./ears";

export type Pass = { via: "assemblyai" | "elevenlabs"; token: string };

export type Said = { side: "a" | "b" | "other"; text: string };
/** Turns the running words into speech bubbles. The first voice we hear gets the first colour. */
export function bubbles(text: string): Said[] {
  const voices: string[] = [];
  const out: Said[] = [];
  for (const line of text.split("\n")) {
    const [, voice, words] = /^Speaker (\w+): (.*)$/.exec(line) ?? [null, null, line];
    if (!words?.trim()) continue;
    if (voice && !voices.includes(voice)) voices.push(voice);
    const n = voice ? voices.indexOf(voice) : -1; // not sure whose yet
    const side = n === 0 ? "a" : n === 1 ? "b" : "other";
    const last = out.at(-1);
    if (last && last.side === side && side !== "other") last.text += ` ${words}`;
    else out.push({ side, text: words });
  }
  return out;
}

/** Sound is blocked until somebody taps. Not a fault, so nobody should see an error. */
export class NeedsTap extends Error {}

let woken: AudioContext | null = null;
/** Call this inside a tap. Phones only allow sound that a tap asked for, and by the time we've connected it's too late. */
export function wake() {
  if (!woken || woken.state === "closed") woken = new AudioContext();
  void woken.resume();
}

export type Clip = { url: string; quiet: () => boolean; watch: (changed: () => void) => () => void; over: () => void };
export type Listening = { stop: () => Promise<string>; /** Who did most of the talking. */ floor: () => [number, number] | null };

/** Opens one service. It only counts once it says it has started: a service that's out of credit can still pick up. */
async function connect(pass: Pass, onText: (text: string) => void): Promise<{ line: WebSocket; ear: Ear; finished: Promise<void> }> {
  const ear = pass.via === "assemblyai" ? assemblyai(pass.token) : elevenlabs(pass.token);
  const line = new WebSocket(ear.url);
  line.binaryType = "arraybuffer";
  let ended: () => void = () => {};
  const finished = new Promise<void>((resolve) => (ended = resolve));
  try {
    await new Promise<void>((resolve, reject) => {
      setTimeout(() => reject(new Error("The microphone service took too long.")), 6000);
      line.onerror = () => reject(new Error("The microphone service didn't answer."));
      line.onclose = () => { ended(); reject(new Error("The microphone service hung up.")); };
      line.onmessage = (event) => {
        if (typeof event.data !== "string") return;
        const what = ear.hear(JSON.parse(event.data));
        if (what === "started") resolve();
        if (what === "text") onText(ear.text());
        if (what === "ended") ended();
        if (what === "refused") line.close();
      };
    });
  } catch (error) {
    line.close();
    throw error;
  }
  return { line, ear, finished };
}

export async function listen(getPass: (backup: boolean) => Promise<Pass>, onText: (text: string) => void, onLost: () => void, left: AbortSignal, clip?: Clip): Promise<Listening> {
  // Real people come in through the microphone. A recorded argument is played out loud and heard the same way.
  const stream = clip ? null : await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const audio = clip && woken && woken.state !== "closed" ? woken : new AudioContext();
  if (clip) woken = null;
  let unwatch = () => {};
  let socket: WebSocket | undefined;
  const waiting: ArrayBuffer[] = [];
  const release = () => {
    waiting.length = 0;
    unwatch();
    stream?.getTracks().forEach((t) => t.stop());
    if (audio.state !== "closed") void audio.close();
  };
  // They've gone to another page. Let go of the microphone now, whatever we were waiting for.
  const quit = new Promise<never>((_, reject) => {
    const go = () => { release(); socket?.close(); reject(new Error("Left before it started.")); };
    if (left.aborted) go(); else left.addEventListener("abort", go, { once: true });
  });
  quit.catch(() => {});
  try {
    await Promise.race([quit, audio.audioWorklet.addModule("/mic-worklet.js")]);
    // Start keeping sound now. People don't wait for a connection before they speak.
    let send = (sound: ArrayBuffer) => { waiting.push(sound); if (waiting.length > 160) waiting.shift(); };
    const mic = new AudioWorkletNode(audio, "mic");
    mic.port.onmessage = (e: MessageEvent<ArrayBuffer>) => send(e.data);
    const mute = audio.createGain();
    mute.gain.value = 0;
    mic.connect(mute).connect(audio.destination);
    const tape = clip ? new AudioBufferSourceNode(audio, { buffer: await audio.decodeAudioData(await (await fetch(clip.url)).arrayBuffer()) }) : null;
    if (tape) {
      tape.connect(mic);
      const loud = new GainNode(audio), level = () => { loud.gain.value = clip!.quiet() ? 0 : 0.9; };
      level();
      unwatch = clip!.watch(level);
      tape.connect(loud).connect(audio.destination);
      tape.onended = clip!.over;
    } else audio.createMediaStreamSource(stream!).connect(mic);
    await Promise.race([quit, audio.resume(), ...(clip ? [new Promise<never>((_, no) => setTimeout(() => no(new NeedsTap()), 5000))] : [])]);

    const open = async (): Promise<Awaited<ReturnType<typeof connect>>> => {
      const pass = await getPass(false);
      try {
        return await connect(pass, onText);
      } catch (error) {
        if (pass.via === "elevenlabs" || left.aborted) throw error;
        return await connect(await getPass(true), onText); // what they've said so far is still waiting
      }
    };
    const opening = open();
    opening.then((o) => { if (left.aborted) o.line.close(); }, () => {});
    const { line, ear, finished } = await Promise.race([quit, opening]);
    socket = line;
    let stopping = false;
    const hungUp = line.onclose;
    line.onclose = (e) => {
      hungUp?.call(line, e);
      release();
      if (!stopping) onLost();
    };
    if (line.readyState !== WebSocket.OPEN) throw new Error("The microphone service hung up.");

    send = (sound) => { if (line.readyState === WebSocket.OPEN && !stopping) line.send(ear.pack(sound)); };
    for (const sound of waiting.splice(0)) send(sound);
    tape?.start(audio.currentTime + 0.25); // nothing to miss, so it waits until somebody is listening

    return {
      floor: () => floor(ear.words()),
      stop: async () => {
        // A short tail so the last word isn't clipped.
        await new Promise((r) => setTimeout(r, 350));
        stopping = true;
        release();
        if (line.readyState === WebSocket.OPEN) {
          line.send(ear.goodbye());
          await Promise.race([finished, new Promise((r) => setTimeout(r, 4000))]);
          line.close();
        }
        return ear.text();
      },
    };
  } catch (error) {
    release();
    socket?.close();
    throw error;
  }
}
