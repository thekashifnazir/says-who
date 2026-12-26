/** The services that can listen. One person talks at a time, and we say when they've finished: they let go of the button. */
export type Heard = "started" | "text" | "final" | "refused" | null;
export type Ear = {
  url: string;
  pack: (sound: ArrayBuffer) => ArrayBuffer | string;
  /** Somebody's about to talk. Forget the last thing they said, and anything still on its way about it. */
  fresh: () => void;
  /** They've let go. The next thing back is "final". */
  finish: () => string;
  /** Said before hanging up, if they like to be told. */
  bye?: string;
  hear: (message: unknown) => Heard;
  text: () => string;
};

/** Ordinary British first names, so "This is Keith" doesn't come back as "This is teeth". It's the same long list for everybody, so it gives nothing away. A hundred is the most we can send. */
export const NAMES_TO_LISTEN_FOR = [
  "Barry", "Beatrice", "Brian", "Bridget", "Bruno", "Callum", "Carl", "Carmen", "Caroline", "Clive", "Colin", "Connor", "Craig", "Danny", "Darren", "Dave", "Dean", "Deborah", "Declan", "Denise",
  "Dennis", "Derek", "Desmond", "Diego", "Dougal", "Dylan", "Fatima", "Femi", "Fiona", "Gareth", "Gary", "Geoff", "Geraldine", "Gillian", "Gordon", "Graham", "Hassan", "Helen", "Ingrid", "Jamal",
  "Janet", "Jason", "Julie", "Karen", "Keith", "Kenneth", "Kevin", "Kofi", "Kwame", "Leila", "Leroy", "Liam", "Linda", "Lorraine", "Malcolm", "Marcus", "Margaret", "Martin", "Mateus", "Maureen",
  "Mehmet", "Monique", "Neil", "Niamh", "Nigel", "Norman", "Omar", "Parveen", "Paul", "Pauline", "Pavel", "Philippa", "Priya", "Rhys", "Roger", "Rosalind", "Ryan", "Sandra", "Sanjay", "Sharon",
  "Simon", "Siobhan", "Soraya", "Stavros", "Steve", "Stuart", "Sunita", "Susan", "Tariq", "Terry", "Thandi", "Tomasz", "Tony", "Tracey", "Trevor", "Tyrone", "Vikram", "Wayne", "Winston", "Yasmin",
];

type Turn = { type?: string; turn_order?: number; transcript?: string; end_of_turn?: boolean };

/** On their European servers, where they say they don't train on it. */
export function assemblyai(token: string): Ear {
  const turns = new Map<number, string>();
  let leaving = false;
  let late = false; // the end of the last go hasn't come back yet
  const query = new URLSearchParams({
    // Manual: a pause for thought doesn't end anything. Letting go of the button does, straight away.
    sample_rate: "16000", speech_model: "assemblyai-stt-3-7-realtime-agent", mode: "manual",
    language_codes: JSON.stringify(["en"]), keyterms_prompt: JSON.stringify(NAMES_TO_LISTEN_FOR), token,
  });
  return {
    url: `wss://streaming.eu.assemblyai.com/v3/ws?${query}`,
    pack: (sound) => sound,
    fresh: () => { turns.clear(); late ||= leaving; leaving = false; },
    finish: () => { leaving = true; return JSON.stringify({ type: "ForceEndpoint" }); },
    bye: JSON.stringify({ type: "Terminate" }),
    hear: (message) => {
      const m = message as Turn;
      if (m.type === "Begin") return "started";
      if (m.type === "Error") return "refused";
      if (m.type !== "Turn" || typeof m.turn_order !== "number") return null;
      if (late) { if (m.end_of_turn) late = false; return null; } // everything up to there is the last go's
      if (m.transcript) turns.set(m.turn_order, m.transcript.trim());
      if (m.end_of_turn && leaving) { leaving = false; return "final"; }
      return m.transcript ? "text" : null;
    },
    text: () => [...turns].sort((x, y) => x[0] - y[0]).map(([, t]) => t).join(" "),
  };
}

type Scribe = { message_type?: string; text?: string };

/** The backup. */
export function elevenlabs(token: string): Ear {
  let done: string[] = [];
  let now = "";
  let leaving = false;
  let late = false;
  let sent = 0;
  const query = new URLSearchParams({ model_id: "scribe_v3_live", audio_format: "pcm_16000", language_code: "en", commit_strategy: "manual", keepalive_interval_ms: "10000", token });
  const chunk = (sound: string, commit: boolean) => JSON.stringify({ message_type: "input_audio_chunk", audio_base_64: sound, commit, sample_rate: 16000 });
  return {
    url: `wss://api.elevenlabs.io/v1/speech-to-text/realtime?${query}`,
    pack: (sound) => { sent++; return chunk(base64(sound), false); },
    fresh: () => { done = []; now = ""; late ||= leaving; leaving = false; sent = 0; },
    finish: () => { leaving = true; return chunk("", true); },
    hear: (message) => {
      const m = message as Scribe;
      switch (m.message_type) {
        case "session_started": return "started";
        case "partial_transcript":
          if (late || sent < 7) return null; // it guesses "Yes" before it's heard anything
          now = m.text?.trim() ?? "";
          return "text";
        case "committed_transcript":
          if (late) { late = false; return null; }
          now = "";
          if (m.text?.trim()) done.push(m.text.trim());
          if (leaving) { leaving = false; return "final"; }
          return "text";
        default:
          return /error|quota|limit|exceeded|unaccepted|overflow/.test(m.message_type ?? "") ? "refused" : null;
      }
    },
    text: () => [...done, now].filter(Boolean).join(" "),
  };
}

function base64(sound: ArrayBuffer): string {
  let s = "";
  for (const b of new Uint8Array(sound)) s += String.fromCharCode(b);
  return btoa(s);
}
