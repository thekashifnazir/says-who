import { expect, it } from "vitest";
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
