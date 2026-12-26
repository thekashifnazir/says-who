import { expect, it } from "vitest";
import { due, FRESH, showing, type Shown } from "../src/peek";

const calm = { since: 9000, quiet: 5000, typed: 1e9, eyebrows: 0, mentioned: false, chatted: false };
it("comes once, after his hello, or straight away if he brings it up", () => {
  expect(due(FRESH, { ...calm, since: 1500 })).toBeNull();
  expect(due(FRESH, { ...calm, since: 1500, mentioned: true })).toBe("news");
  expect(due(FRESH, calm)).toBe("news");
  expect(due(showing(FRESH, "news", 0), calm)).toBeNull();
});
it("waits for a gap", () => {
  expect(due(FRESH, { ...calm, typed: 800 })).toBeNull();
  expect(due(FRESH, { ...calm, quiet: 200 })).toBeNull();
});
it("comes back for each new eyebrow, twice at most, and never once you've chatted about it", () => {
  let shown: Shown = showing(FRESH, "news", 0);
  expect(due(shown, { ...calm, eyebrows: 1, chatted: true })).toBeNull();
  expect(due(shown, { ...calm, eyebrows: 1 })).toBe("calm");
  shown = showing(shown, "calm", 1);
  expect(due(shown, { ...calm, eyebrows: 1 })).toBeNull();
  expect(due(shown, { ...calm, eyebrows: 2 })).toBe("calm");
  shown = showing(shown, "calm", 2);
  expect(due({ ...shown, at: 0 }, { ...calm, eyebrows: 2 })).toBeNull();
});
