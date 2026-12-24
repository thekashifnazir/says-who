/** Microphone to AssemblyAI and back as words. The sound never touches our server. */
const MODEL = "assemblyai-stt-3-7-realtime";

type Message = {
  type?: string; turn_order?: number; transcript?: string; end_of_turn?: boolean; speaker_label?: string | null;
  words?: { text: string; speaker?: string }[];
};
const named = (label?: string | null) => (label && label !== "PENDING" && label !== "UNKNOWN" ? label : null);

/** People interrupt. Finished words carry their own speaker, so give each person their own words. */
export function whoSaid(m: Message): string {
  const whole = named(m.speaker_label);
  if (!m.end_of_turn || !m.words?.some((w) => named(w.speaker))) return (whole ? `Speaker ${whole}: ` : "") + m.transcript;
  const lines: { who: string | null; words: string[] }[] = [];
  for (const w of m.words) {
    const last = lines.at(-1);
    const who = named(w.speaker) ?? last?.who ?? null; // an unsure word stays with whoever was talking
    if (last && (last.who === who || last.who === null)) { last.who = who; last.words.push(w.text); }
    else lines.push({ who, words: [w.text] });
  }
  return lines.map((l) => (l.who ? `Speaker ${l.who}: ` : "") + l.words.join(" ")).join("\n");
}

export type Listening = { stop: () => Promise<string> };

export async function listen(getPass: () => Promise<string>, onText: (text: string) => void, onLost: () => void): Promise<Listening> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const audio = new AudioContext();
  const release = () => {
    stream.getTracks().forEach((t) => t.stop());
    if (audio.state !== "closed") void audio.close();
  };
  try {
    await audio.audioWorklet.addModule("/mic-worklet.js");
    // Start keeping sound now. People don't wait for a connection before they speak.
    const waiting: ArrayBuffer[] = [];
    let send = (sound: ArrayBuffer) => { waiting.push(sound); if (waiting.length > 80) waiting.shift(); };
    const mic = new AudioWorkletNode(audio, "mic");
    mic.port.onmessage = (e: MessageEvent<ArrayBuffer>) => send(e.data);
    const mute = audio.createGain();
    mute.gain.value = 0;
    audio.createMediaStreamSource(stream).connect(mic).connect(mute).connect(audio.destination);
    await audio.resume();

    const query = new URLSearchParams({
      sample_rate: "16000", speech_model: MODEL, speaker_labels: "true", max_speakers: "3",
      language_codes: JSON.stringify(["en"]), token: await getPass(),
    });
    const socket = new WebSocket(`wss://streaming.assemblyai.com/v3/ws?${query}`);
    socket.binaryType = "arraybuffer";
    const turns = new Map<number, string>();
    let stopping = false;
    let ended: () => void = () => {};
    const finished = new Promise<void>((resolve) => (ended = resolve));
    const text = () => [...turns.entries()].sort((x, y) => x[0] - y[0]).map(([, t]) => t).join("\n");

    await new Promise<void>((resolve, reject) => {
      socket.onopen = () => resolve();
      socket.onerror = () => reject(new Error("The microphone service didn't answer."));
      socket.onclose = () => reject(new Error("The microphone service hung up."));
    });
    socket.onmessage = (event) => {
      if (typeof event.data !== "string") return;
      const m = JSON.parse(event.data) as Message;
      if (m.type === "Turn" && typeof m.turn_order === "number" && m.transcript) {
        turns.set(m.turn_order, whoSaid(m));
        onText(text());
      }
      if (m.type === "Termination") ended();
    };
    socket.onclose = () => {
      ended();
      release();
      if (!stopping) onLost();
    };

    send = (sound) => { if (socket.readyState === WebSocket.OPEN && !stopping) socket.send(sound); };
    for (const sound of waiting.splice(0)) send(sound);

    return {
      stop: async () => {
        // A short tail so the last word isn't clipped.
        await new Promise((r) => setTimeout(r, 350));
        stopping = true;
        release();
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: "Terminate" }));
          await Promise.race([finished, new Promise((r) => setTimeout(r, 4000))]);
          socket.close();
        }
        return text();
      },
    };
  } catch (error) {
    release();
    throw error;
  }
}
