/** The line to Roxy: your sound goes out, her voice comes back, and both sides' words are written down. */
import type { Turn, Who } from "../shared/jury";
import { NeedsTap } from "./listen";
import { isMuted, watch } from "./voice";

export type Roxy = {
  /** For anyone who'd rather type. She still answers out loud. */
  type: (text: string) => void;
  turns: () => Turn[];
  hangUp: () => void;
};
type Watch = { onTurns: (turns: Turn[]) => void; onTalking: (who: Who | null) => void; onLost: () => void };

const base64 = (sound: ArrayBuffer) => { let s = ""; const b = new Uint8Array(sound); for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
const unpack = (text: string) => { const s = atob(text), pcm = new Int16Array(s.length >> 1); for (let i = 0; i < pcm.length; i++) pcm[i] = s.charCodeAt(2 * i) | (s.charCodeAt(2 * i + 1) << 8); return pcm; };
const RATE = 16_000;
/** Notes to her own voice, like [laughs], are for the voice. Nobody needs to read them. */
const plain = (text: string) => text.replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();

/** `audio` has to be made inside a tap, or phones won't let her speak. */
export async function callRoxy(audio: AudioContext, mic: boolean, getLine: () => Promise<string>, sides: Record<"question" | "claim" | "theirs", string>, on: Watch, left: AbortSignal): Promise<Roxy> {
  const turns: Turn[] = [];
  let stream: MediaStream | null = null, line: WebSocket | null = null, over = false;
  const loud = audio.createGain(), level = () => { loud.gain.value = isMuted() ? 0 : 1; };
  level();
  loud.connect(audio.destination);
  const unwatch = watch(level);
  const playing = new Set<AudioBufferSourceNode>();
  let free = 0; // when the last bit of her runs out
  const quiet = () => { for (const s of playing) { s.onended = null; s.stop(); } playing.clear(); free = 0; on.onTalking(null); };
  const hangUp = () => {
    if (over) return;
    over = true;
    quiet();
    unwatch();
    stream?.getTracks().forEach((t) => t.stop());
    line?.close();
    if (audio.state !== "closed") void audio.close();
  };
  left.addEventListener("abort", hangUp, { once: true });
  const add = (who: Who, words: string) => { const text = plain(words); if (/[\p{L}\p{N}]/u.test(text)) { // silence comes back as "..."
    turns.push({ who, text }); on.onTurns([...turns]); } };
  const speak = (sound: Int16Array) => {
    if (over || !sound.length) return;
    const buffer = audio.createBuffer(1, sound.length, RATE), out = buffer.getChannelData(0);
    for (let i = 0; i < sound.length; i++) out[i] = sound[i]! / 0x8000;
    const s = new AudioBufferSourceNode(audio, { buffer });
    s.connect(loud);
    free = Math.max(free, audio.currentTime + 0.04);
    s.start(free);
    free += buffer.duration;
    if (!playing.size) on.onTalking("roxy");
    playing.add(s);
    s.onended = () => { playing.delete(s); if (!playing.size) on.onTalking(null); };
  };
  const send = (what: object) => { if (line?.readyState === WebSocket.OPEN) line.send(JSON.stringify(what)); };

  try {
    let ready = false;
    if (mic) {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      await audio.audioWorklet.addModule("/mic-worklet.js");
      const ears = new AudioWorkletNode(audio, "mic"), mute = audio.createGain();
      mute.gain.value = 0;
      ears.port.onmessage = (e: MessageEvent<ArrayBuffer>) => { if (ready) send({ user_audio_chunk: base64(e.data) }); };
      ears.connect(mute).connect(audio.destination);
      audio.createMediaStreamSource(stream).connect(ears);
    }
    await Promise.race([audio.resume(), new Promise<never>((_, no) => setTimeout(() => no(new NeedsTap()), 4000))]);
    const url = await getLine();
    if (left.aborted) throw new Error("Left before it started.");
    line = new WebSocket(url);
    await new Promise<void>((resolve, reject) => {
      const slow = setTimeout(() => reject(new Error("Roxy took too long.")), 8000);
      line!.onopen = () => send({ type: "conversation_initiation_client_data", dynamic_variables: sides });
      line!.onerror = () => reject(new Error("Roxy didn't answer."));
      line!.onclose = () => { reject(new Error("Roxy hung up.")); if (ready && !over) on.onLost(); };
      line!.onmessage = (event) => {
        if (typeof event.data !== "string") return;
        const m = JSON.parse(event.data) as Message;
        switch (m.type) {
          case "conversation_initiation_metadata": clearTimeout(slow); ready = true; resolve(); break;
          case "ping": setTimeout(() => send({ type: "pong", event_id: m.ping_event.event_id }), m.ping_event.ping_ms ?? 0); break;
          case "audio": speak(unpack(m.audio_event.audio_base_64)); break;
          case "interruption": quiet(); break;
          case "user_transcript": if (mic) add("you", m.user_transcription_event.user_transcript); break;
          case "agent_response": add("roxy", m.agent_response_event.agent_response); break;
          case "agent_response_correction": { // you cut her off, so only what she got out counts
            const { original_agent_response: was, corrected_agent_response: now } = m.agent_response_correction_event;
            const i = turns.findLastIndex((t) => t.who === "roxy" && t.text === plain(was)), rest = plain(now);
            if (i >= 0) { if (rest) turns[i] = { who: "roxy", text: rest }; else turns.splice(i, 1); on.onTurns([...turns]); }
          }
        }
      };
    });
  } catch (error) {
    hangUp();
    throw error;
  }
  return {
    turns: () => turns,
    hangUp,
    type: (text) => { quiet(); add("you", text); send({ type: "user_message", text }); },
  };
}

type Message =
  | { type: "conversation_initiation_metadata" }
  | { type: "ping"; ping_event: { event_id: number; ping_ms?: number } }
  | { type: "audio"; audio_event: { audio_base_64: string } }
  | { type: "interruption" }
  | { type: "user_transcript"; user_transcription_event: { user_transcript: string } }
  | { type: "agent_response"; agent_response_event: { agent_response: string } }
  | { type: "agent_response_correction"; agent_response_correction_event: { original_agent_response: string; corrected_agent_response: string } };
