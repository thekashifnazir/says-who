import { expect, it } from "vitest";
import { assemblyai, elevenlabs, floor, whoSaid } from "../src/ears";
import { bubbles } from "../src/listen";
const w = (text: string, speaker?: string) => ({ text, speaker });

it("gives interrupters their own words", () => {
  const words = [w("It's", "A"), w("the", "A"), w("bell.", "A"), w("No,", "B"), w("the", "B"), w("tower.", "B"), w("Yeah.", "PENDING"), w("Bell!", "A")];
  expect(whoSaid({ transcript: "x", end_of_turn: true, speaker_label: "A", words })).toBe("Speaker A: It's the bell.\nSpeaker B: No, the tower. Yeah.\nSpeaker A: Bell!");
});
it("never shows PENDING as a name", () => {
  expect(whoSaid({ transcript: "Hello?", end_of_turn: true, speaker_label: "PENDING" })).toBe("Hello?");
  expect(whoSaid({ transcript: "Yeah no it is", end_of_turn: true, words: [w("Yeah", "PENDING"), w("no", "B"), w("it", "B"), w("is", "B")] })).toBe("Speaker B: Yeah no it is");
});

it("gives each voice its own colour, and joins up what one person says", () => {
  expect(bubbles("Speaker B: It's the bell.\nSpeaker B: Always was.\nSpeaker A: The tower!\nNo it")).toEqual([
    { side: "a", text: "It's the bell. Always was." }, { side: "b", text: "The tower!" }, { side: "other", text: "No it" },
  ]);
});

it("reads ElevenLabs' messages into the same lines, and keeps up when it changes its mind", () => {
  const ear = elevenlabs("t");
  const e = (text: string, speaker_id: string | null = null) => ({ text, speaker_id, type: "word" });
  expect(ear.hear({ message_type: "session_started" })).toBe("started");
  ear.hear({ message_type: "partial_transcript", text: "It's the", words: [e("It's"), e(" "), e("the")] });
  expect(ear.text()).toBe("It's the");
  ear.hear({ message_type: "committed_transcript", segment_index: 0, text: "It's the bell." });
  expect(ear.text()).toBe("It's the bell.");
  ear.hear({ message_type: "diarized_transcript", segment_index: 0, text: "It's the bell. No!", words: [e("It's", "speaker_0"), e("the", "speaker_0"), e("bell.", "speaker_0"), e("No!", "speaker_1")] });
  ear.hear({ message_type: "partial_transcript", text: "Yes", words: [e("Yes", "speaker_2")] });
  expect(ear.text()).toBe("Speaker A: It's the bell.\nSpeaker B: No!\nSpeaker C: Yes");
  ear.hear({ message_type: "speakers_merged", from_speaker_id: "speaker_2", to_speaker_id: "speaker_0" });
  expect(ear.text()).toContain("Speaker A: Yes");
  expect(ear.hear({ message_type: "quota_exceeded" })).toBe("refused");
  ear.goodbye();
  ear.hear({ message_type: "committed_transcript", segment_index: 1, text: "Yes" });
  expect(ear.hear({ message_type: "diarized_transcript", segment_index: 1, text: "Yes", words: [e("Yes", "speaker_2")] })).toBe("ended");
});

it("voices are named in the order they spoke, whatever the service calls them", async () => {
  const { inOrder } = await import("../convex/voice");
  expect(inOrder("Speaker B: Never.\nSpeaker A: It does.\nSpeaker B: Doesn’t.")).toBe("First person: Never.\nSecond person: It does.\nFirst person: Doesn’t.");
  expect(inOrder("no names here")).toBe("no names here");
});

it("times who hogged the floor, and says nothing when it can't tell", () => {
  const t = (speaker: string, start: number, end: number) => ({ text: "x", speaker, start, end });
  expect(floor([t("B", 0, 3000), t("A", 3000, 4000)])).toEqual([75, 25]); // B spoke first, so B is the first voice
  expect(floor([t("A", 0, 3000)])).toBeNull();
  expect(floor([t("A", 0, 1000), t("B", 1000, 2000), t("C", 2000, 3000)])).toBeNull();
  expect(floor([w("It's", "A"), w("No", "B")])).toBeNull(); // no times
  const ear = assemblyai("t");
  ear.hear({ type: "Turn", turn_order: 0, transcript: "Never.", end_of_turn: true, words: [t("B", 0, 900)] });
  ear.hear({ type: "Turn", turn_order: 1, transcript: "Always.", end_of_turn: true, words: [t("A", 1000, 1900)] });
  expect(floor(ear.words())).toEqual([50, 50]);
});
