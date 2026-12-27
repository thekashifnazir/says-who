/**
 * Your voice to words, by AssemblyAI, or ElevenLabs if that won't start. The sound never touches our server.
 *
 * One line's opened the first time you talk and kept for the whole round, because AssemblyAI only lets
 * the site open a few new ones a minute. Nothing's sent down it while the button's up: they don't need
 * it, and it's your microphone. It's closed when the round's over, if you'd rather type, or if you leave the page.
 */
import { pic } from "./pic";
import { assemblyai, elevenlabs, type Ear, type Heard } from "./ears";
import { hush } from "./mumble";
import { whyNot, type Trouble } from "./ready";

export { NAMES_TO_LISTEN_FOR } from "./ears";
export type Pass = { via: "assemblyai" | "elevenlabs"; token: string };
export type GetPass = (backup: boolean) => Promise<Pass>;
export type Listening = { /** They've let go. Gives back everything they said. */ stop: () => Promise<string> };

type Mic = { on: (hear: (sound: ArrayBuffer) => void) => void; off: () => void; close: () => void; working: () => boolean };
type Line = { socket: WebSocket; ear: Ear; born: number; onHeard: (what: Heard) => void; onGone: () => void };

const TAIL = 180; // the last word's still in the air when they let go
const GIVE_UP = 1500; // waiting for the last words
const OLD = 300_000; // a line lasts five and a half minutes, so don't start a turn on one that might run out
const IDLE = 25_000; // nobody's talked for a while, so let go of the microphone. The line stays

let mic: Promise<Mic> | null = null;
let trouble: Trouble | null = null;
/** Why the microphone didn't open, the last time it was tried. */
export const micTrouble = () => trouble;
let line: Promise<Line> | null = null;
let busy = false;
/** Is the button down? They keep quiet while it is. */
export const isListening = () => busy;
const LOUD = 700; // out of 32768. A quiet room's about 100, and a quiet voice is over 1500
let sounded = 0;
/** When they first made a sound, this go or the last one. 0 if they haven't. */
export const firstSound = () => sounded;
function loud(sound: ArrayBuffer) { const pcm = new Int16Array(sound); let sum = 0; for (let i = 0; i < pcm.length; i += 4) sum += pcm[i]! ** 2; return Math.sqrt(sum / (pcm.length / 4)) > LOUD; }
const watchers = new Set<() => void>();
/** For the music, which stops dead while the microphone's on. */
export const whenListening = (w: () => void) => { watchers.add(w); return () => { watchers.delete(w); }; };
const setBusy = (now: boolean) => { busy = now; if (now) sounded = 0; for (const w of watchers) w(); };
let leaving = false; // the page was hidden halfway through a go, so close up after it
let idle: ReturnType<typeof setTimeout> | undefined;

const within = <T,>(ms: number, what: Promise<T>, message: string) =>
  Promise.race([what, new Promise<never>((_, no) => setTimeout(() => no(new Error(message)), ms))]);

/** Opened once and kept for the whole chat, so the first word's never lost. It's switched off unless the button's held down. */
async function openMic(): Promise<Mic> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const tracks = stream.getAudioTracks(), audio = new AudioContext();
  const close = () => { for (const t of tracks) t.stop(); if (audio.state !== "closed") void audio.close(); };
  const live = (on: boolean) => { for (const t of tracks) t.enabled = on; };
  live(false);
  try {
    await audio.audioWorklet.addModule(pic("/mic-worklet.js"));
    const chunks = new AudioWorkletNode(audio, "mic"), silent = new GainNode(audio, { gain: 0 });
    audio.createMediaStreamSource(stream).connect(chunks).connect(silent).connect(audio.destination);
    await within(4000, audio.resume(), "The microphone wouldn't start.");
    return {
      on: (hear) => { void audio.resume(); live(true); chunks.port.onmessage = (e: MessageEvent<ArrayBuffer>) => hear(e.data); },
      off: () => { live(false); chunks.port.onmessage = null; },
      close,
      working: () => audio.state !== "closed" && tracks.every((t) => t.readyState === "live"),
    };
  } catch (error) { close(); throw error; }
}

/** Opens one service. It only counts once it says it has started: a service that's out of credit can still pick up. */
async function connect(pass: Pass): Promise<Line> {
  const ear = pass.via === "assemblyai" ? assemblyai(pass.token) : elevenlabs(pass.token);
  const socket = new WebSocket(ear.url);
  socket.binaryType = "arraybuffer";
  const made: Line = { socket, ear, born: Date.now(), onHeard: () => {}, onGone: () => {} };
  try {
    await within(6000, new Promise<void>((resolve, reject) => {
      socket.onerror = () => reject(new Error("The microphone service didn't answer."));
      socket.onclose = () => { reject(new Error("The microphone service hung up.")); made.onGone(); };
      socket.onmessage = (event) => {
        if (typeof event.data !== "string") return;
        const what = ear.hear(JSON.parse(event.data));
        if (what === "started") resolve();
        else if (what === "refused") socket.close();
        else if (what) made.onHeard(what);
      };
    }), "The microphone service took too long.");
    return made;
  } catch (error) { socket.close(); throw error; }
}

async function openLine(getPass: GetPass): Promise<Line> {
  const pass = await getPass(false);
  try { return await connect(pass); } catch (error) {
    if (pass.via === "elevenlabs") throw error;
    return await connect(await getPass(true));
  }
}

async function readyMic(): Promise<Mic> {
  const had = await mic?.catch(() => null);
  if (had?.working()) return had;
  had?.close();
  const next = openMic();
  mic = next;
  next.then(() => { trouble = null; }, (error) => { trouble = whyNot(error); if (mic === next) mic = null; });
  return await next;
}

const hangUp = (old: Promise<Line> | null) => { old?.then((l) => { l.onGone = () => {}; if (l.ear.bye && l.socket.readyState === WebSocket.OPEN) l.socket.send(l.ear.bye); l.socket.close(); }, () => {}); };
function newLine(getPass: GetPass): Promise<Line> {
  hangUp(line);
  const next = openLine(getPass);
  line = next;
  next.catch(() => { if (line === next) line = null; });
  return next;
}
async function readyLine(getPass: GetPass): Promise<Line> {
  const now = line, had = await now?.catch(() => null);
  if (line !== now) return await readyLine(getPass); // somebody else has just opened a new one
  return had && had.socket.readyState === WebSocket.OPEN && Date.now() - had.born < OLD ? had : await newLine(getPass);
}

const dropMic = () => { mic?.then((m) => m.close(), () => {}); mic = null; };
const rest = () => { clearTimeout(idle); idle = setTimeout(dropMic, IDLE); };

/** Gets the microphone ready, so holding the button works straight away. Call it from the tap that starts the game. The line waits till they talk, since plenty of people type. It never throws: if it didn't work, listen() says why. */
export async function warm(): Promise<void> {
  if (busy) return;
  rest();
  await readyMic().catch(() => {});
}
/** Did they let us have it? A browser that won't say what it's been told can still be asked this. */
export const worked = async () => Boolean((await mic?.catch(() => null))?.working());

/** Lets go of the microphone and the connection. Call it when the talking's over. */
export function cool() {
  clearTimeout(idle);
  leaving = false;
  dropMic();
  hangUp(line);
  line = null;
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (!document.hidden) leaving = false; else if (busy) leaving = true; else cool(); });

let took: number | null = null;
/** How long the last words took to come back once they'd let go, in milliseconds. Told once, and null if they typed. */
export const tookToHear = () => { const ms = took; took = null; return ms; };

/** One go at talking: from pressing the button to letting go. `left` is for leaving the page: it lets go of everything. */
export async function listen(getPass: GetPass, onText: (text: string) => void, onLost: () => void, left: AbortSignal): Promise<Listening> {
  if (busy) throw new Error("Already listening.");
  setBusy(true);
  clearTimeout(idle);
  hush(); // or it hears them instead of you
  let over = false;
  let heard = 0;
  let using: Mic | null = null;
  const finish = () => { if (over) return; over = true; setBusy(false); using?.off(); left.removeEventListener("abort", leave); };
  let gone: (error: Error) => void = () => {};
  const quit = new Promise<never>((_, no) => (gone = no));
  quit.catch(() => {});
  let on: Line | null = null;
  /** Ends the go at their end too, so none of it turns up in the next one. */
  let ended = false;
  const end = () => { if (heard && !ended && on?.socket.readyState === WebSocket.OPEN) { ended = true; on.socket.send(on.ear.finish()); } };
  const leave = () => { if (!over) end(); finish(); if (leaving) cool(); else rest(); gone(new Error("Left before it started.")); };
  if (left.aborted) leave(); else left.addEventListener("abort", leave, { once: true });
  try {
    using = await Promise.race([quit, readyMic()]);
    // Start keeping sound now. People don't wait for a connection before they speak.
    const waiting: ArrayBuffer[] = [];
    let send = (sound: ArrayBuffer) => { waiting.push(sound); };
    using.on((sound) => { heard++; if (!sounded && loud(sound)) sounded = performance.now() - 100; send(sound); });
    const mine = (on = await Promise.race([quit, readyLine(getPass)]));
    mine.ear.fresh();
    let last: () => void = () => {};
    const final = new Promise<void>((resolve) => (last = resolve));
    mine.onHeard = (what) => { if (what === "final") last(); else if (!over) onText(mine.ear.text()); };
    let stopping = false;
    mine.onGone = () => { last(); if (!stopping && !over) { finish(); onLost(); } };
    send = (sound) => { if (mine.socket.readyState === WebSocket.OPEN) mine.socket.send(mine.ear.pack(sound)); };
    for (const sound of waiting.splice(0)) send(sound);

    let result: Promise<string> | null = null;
    return {
      stop: () => (result ??= (async () => {
        if (over) return mine.ear.text();
        const letGo = Date.now();
        took = null;
        await new Promise((r) => setTimeout(r, TAIL));
        stopping = true;
        using?.off();
        let silent = false;
        end();
        if (heard > 3 && mine.socket.readyState === WebSocket.OPEN) { // any less is a slip of the thumb
          silent = await Promise.race([final.then(() => false), new Promise<boolean>((r) => setTimeout(() => r(true), GIVE_UP))]);
        }
        const text = heard > 3 ? mine.ear.text() : "";
        if (text && !silent) took = Date.now() - letGo;
        mine.onHeard = () => {};
        mine.onGone = () => {};
        const left = over;
        finish();
        if (left) return text;
        if (leaving) cool(); else rest();
        // It never answered, so don't trust it with another go.
        if (silent && line && (await line.catch(() => null)) === mine) { hangUp(line); line = null; }
        return text;
      })()),
    };
  } catch (error) {
    finish();
    if (!left.aborted) rest();
    throw error;
  }
}
