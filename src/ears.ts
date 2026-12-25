/** The services that can listen. Each one turns its own messages into the same lines: "Speaker A: ...". */
export type Heard = "started" | "text" | "ended" | "refused" | null;
export type Ear = {
  url: string;
  pack: (sound: ArrayBuffer) => ArrayBuffer | string;
  goodbye: () => string;
  hear: (message: unknown) => Heard;
  text: () => string;
  /** Every word that has a speaker and a time, in milliseconds. */
  words: () => Word[];
};

export type Word = { text: string; speaker?: string | null; start?: number; end?: number };
const named = (label?: string | null) => (label && label !== "PENDING" && label !== "UNKNOWN" ? label : null);

/** Whose voice filled the air, as two shares of 100, in the order they first spoke. Null if we can't be sure who's who. */
export function floor(words: Word[]): [number, number] | null {
  const spoke = new Map<string, number>();
  for (const w of words) {
    const who = named(w.speaker);
    if (who && w.start !== undefined && w.end !== undefined && w.end > w.start) spoke.set(who, (spoke.get(who) ?? 0) + w.end - w.start);
  }
  const [a = 0, b = 0, ...others] = spoke.values();
  if (a < 400 || b < 400 || others.reduce((x, y) => x + y, 0) > (a + b) * 0.1) return null;
  const share = Math.round((a / (a + b)) * 100);
  return [share, 100 - share];
}

/** People interrupt. Every word carries its own speaker, so give each person their own words. */
export function linesBySpeaker(words: Word[]): string {
  const lines: { who: string | null; words: string[] }[] = [];
  for (const w of words) {
    const last = lines.at(-1);
    const who = named(w.speaker) ?? last?.who ?? null; // an unsure word stays with whoever was talking
    if (last && (last.who === who || last.who === null)) { last.who = who; last.words.push(w.text); }
    else lines.push({ who, words: [w.text] });
  }
  return lines.map((l) => (l.who ? `Speaker ${l.who}: ` : "") + l.words.join(" ")).join("\n");
}

type Turn = { type?: string; turn_order?: number; transcript?: string; end_of_turn?: boolean; speaker_label?: string | null; words?: Word[] };
export function whoSaid(m: Turn): string {
  const whole = named(m.speaker_label);
  if (!m.end_of_turn || !m.words?.some((w) => named(w.speaker))) return (whole ? `Speaker ${whole}: ` : "") + m.transcript;
  return linesBySpeaker(m.words);
}

/** On their European servers, where they say they don't train on it. */
export function assemblyai(token: string): Ear {
  const turns = new Map<number, string>(), timed = new Map<number, Word[]>();
  const query = new URLSearchParams({
    sample_rate: "16000", speech_model: "assemblyai-stt-3-7-realtime", speaker_labels: "true", max_speakers: "3",
    language_codes: JSON.stringify(["en"]),
    // People arguing barely pause. A turn ends after a quarter of a second, so each line gets its speaker while they're still at it.
    min_turn_silence: "160", max_turn_silence: "250", token,
  });
  return {
    url: `wss://streaming.eu.assemblyai.com/v3/ws?${query}`,
    pack: (sound) => sound,
    goodbye: () => JSON.stringify({ type: "Terminate" }),
    hear: (message) => {
      const m = message as Turn;
      if (m.type === "Begin") return "started";
      if (m.type === "Termination") return "ended";
      if (m.type !== "Turn" || typeof m.turn_order !== "number" || !m.transcript) return null;
      turns.set(m.turn_order, whoSaid(m));
      if (m.end_of_turn && m.words) timed.set(m.turn_order, m.words);
      return "text";
    },
    text: () => [...turns.entries()].sort((x, y) => x[0] - y[0]).map(([, t]) => t).join("\n"),
    words: () => [...timed.entries()].sort((x, y) => x[0] - y[0]).flatMap(([, w]) => w),
  };
}

type Scribe = {
  message_type?: string; segment_index?: number; text?: string; from_speaker_id?: string; to_speaker_id?: string;
  words?: { text: string; type?: string; speaker_id?: string | null; start?: number; end?: number }[];
};
const LETTERS = "ABCDEFGH";

/** The backup. It names speakers a moment after the words, and can later decide two of them are one person. */
export function elevenlabs(token: string): Ear {
  const done = new Map<number, { text: string; words: Word[] }>();
  let now: Word[] = [];
  let leaving = false;
  let closing = false; // the last of the words have been written down
  const unnamed = new Set<number>(); // written down, still waiting to hear who said it
  const merged = new Map<string, string>();
  const who = (id?: string | null): string | null => {
    let at = id ?? null;
    while (at && merged.has(at)) at = merged.get(at)!;
    return at && (LETTERS[Number(at.replace("speaker_", ""))] ?? null);
  };
  const words = (m: Scribe): Word[] => (m.words ?? []).filter((w) => w.type !== "spacing" && w.text.trim()).map((w) => ({ text: w.text.trim(), speaker: w.speaker_id, ...(w.start !== undefined && w.end !== undefined ? { start: w.start * 1000, end: w.end * 1000 } : {}) }));
  const show = (list: Word[]) => linesBySpeaker(list.map((w) => ({ text: w.text, speaker: who(w.speaker) })));
  const query = new URLSearchParams({
    model_id: "scribe_v3_live", audio_format: "pcm_16000", diarize: "true", language_code: "en", commit_strategy: "vad", token,
  });
  return {
    url: `wss://api.elevenlabs.io/v1/speech-to-text/realtime?${query}`,
    pack: (sound) => JSON.stringify({ message_type: "input_audio_chunk", audio_base_64: base64(sound), commit: false, sample_rate: 16000 }),
    // Finish off what's been said. The named words that come back are the end.
    goodbye: () => { leaving = true; return JSON.stringify({ message_type: "input_audio_chunk", audio_base_64: "", sample_rate: 16000, commit: true }); },
    hear: (message) => {
      const m = message as Scribe;
      switch (m.message_type) {
        case "session_started": return "started";
        case "partial_transcript":
          now = m.words?.length ? words(m) : m.text?.trim() ? [{ text: m.text.trim() }] : [];
          return "text";
        case "committed_transcript":
          now = [];
          if (leaving) closing = true;
          unnamed.add(m.segment_index ?? done.size);
          if (m.text?.trim()) done.set(m.segment_index ?? done.size, { text: m.text.trim(), words: [{ text: m.text.trim() }] });
          return "text";
        case "diarized_transcript":
          if (m.text?.trim()) done.set(m.segment_index ?? done.size, { text: m.text.trim(), words: words(m) });
          if (m.segment_index === undefined) unnamed.clear(); else unnamed.delete(m.segment_index);
          return closing && unnamed.size === 0 ? "ended" : "text";
        case "speakers_merged":
          if (m.from_speaker_id && m.to_speaker_id && who(m.from_speaker_id) !== who(m.to_speaker_id)) merged.set(m.from_speaker_id, m.to_speaker_id);
          return "text";
        default:
          return /error|quota|limit|exceeded|unaccepted|overflow/.test(m.message_type ?? "") ? "refused" : null;
      }
    },
    text: () => [...[...done.entries()].sort((x, y) => x[0] - y[0]).map(([, d]) => show(d.words) || d.text), show(now)].filter(Boolean).join("\n"),
    words: () => [...done.entries()].sort((x, y) => x[0] - y[0]).flatMap(([, d]) => d.words.map((w) => ({ ...w, speaker: who(w.speaker) }))),
  };
}

function base64(sound: ArrayBuffer): string {
  let s = "";
  for (const b of new Uint8Array(sound)) s += String.fromCharCode(b);
  return btoa(s);
}
