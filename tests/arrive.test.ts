import { expect, it } from "vitest";
import { gave, TIPS, turn } from "../src/arrive";

it("lets things in one at a time, first come first, and out whenever they like", () => {
  expect(turn([], ["know", "hint"], 5000, 3500)).toEqual({ here: ["know"], wait: null });
  expect(turn(["know"], ["know", "hint"], 1000, 3500)).toEqual({ here: ["know"], wait: 2500 });
  expect(turn(["know"], ["know", "hint"], 3500, 3500)).toEqual({ here: ["know", "hint"], wait: null });
  expect(turn(["know", "hint"], ["know"], 10, 3500)).toEqual({ here: ["know"], wait: null });
  // Whatever's wanted, there are never two new ones in the same few seconds.
  const all = ["brows", "know", "tip", "hint"] as const; let here: string[] = [], last = 0; const came: number[] = [];
  for (let t = 0; t < 20000; t += 100) { const next = turn(here, all, t - last, 3500).here; if (next.length > here.length) { expect(next.length).toBe(here.length + 1); came.push(t); last = t; } here = next; }
  expect(came).toHaveLength(4);
  came.slice(1).forEach((t, i) => expect(t - came[i]!).toBeGreaterThanOrEqual(3500));
});

it("finds the words that gave it away", () => {
  const lit = (text: string, clue: string) => { const at = gave(text, clue); return at && text.slice(...at); };
  expect(lit("Just my initial, a big K. It saves on ink.", "Starts with K")).toBe("a big K");
  expect(lit("My name ends in an h, if that helps. H for hedge.", "Ends with H")).toBe("H");
  expect(lit("My name. It's five letters.", "5 letters")).toBe("five letters");
  expect(lit("It rhymes with teeth, near enough.", "Sounds a bit like teeth")).toBe("teeth");
  expect(lit("It just says Keith on it.", "Keith")).toBe("Keith");
  expect(lit("It starts Des... oh, is that the kettle?", "Starts with Des")).toBe("Des");
  expect(lit("I couldn't tell you.", "Starts with K")).toBeNull(); // and then nothing lights up
  expect(lit("Kettle's on. A big K, that's me.", "Starts with K")).toBe("big K");
});

it("keeps every tip short", () => {
  for (const tip of Object.values(TIPS)) expect(tip.split(" ").length).toBeLessThanOrEqual(8);
});
