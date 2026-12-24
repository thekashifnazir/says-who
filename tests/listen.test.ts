import { expect, it } from "vitest";
import { bubbles, whoSaid } from "../src/listen";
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
