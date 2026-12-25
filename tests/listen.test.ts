import { expect, it } from "vitest";
import { elevenlabs, whoSaid } from "../src/ears";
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
