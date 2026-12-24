/** Microphone to AssemblyAI and back as words. The sound never touches our server. */
const MODEL = "assemblyai-stt-3-7-realtime";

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
    const query = new URLSearchParams({ sample_rate: "16000", speech_model: MODEL, speaker_labels: "true", token: await getPass() });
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
      const m = JSON.parse(event.data) as { type?: string; turn_order?: number; transcript?: string; speaker_label?: string | null };
      if (m.type === "Turn" && typeof m.turn_order === "number" && m.transcript) {
        const who = m.speaker_label && m.speaker_label !== "UNKNOWN" ? `Speaker ${m.speaker_label}: ` : "";
        turns.set(m.turn_order, who + m.transcript);
        onText(text());
      }
      if (m.type === "Termination") ended();
    };
    socket.onclose = () => {
      ended();
      release();
      if (!stopping) onLost();
    };

    const source = audio.createMediaStreamSource(stream);
    const mic = new AudioWorkletNode(audio, "mic");
    mic.port.onmessage = (e: MessageEvent<ArrayBuffer>) => {
      if (socket.readyState === WebSocket.OPEN && !stopping) socket.send(e.data);
    };
    const mute = audio.createGain();
    mute.gain.value = 0;
    source.connect(mic).connect(mute).connect(audio.destination);
    await audio.resume();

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
