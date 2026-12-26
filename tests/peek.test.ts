import { expect, it } from "vitest";
import { due } from "../src/peek";

const calm = { since: 9000, quiet: 5000, typed: 1e9, eyebrows: 0, mentioned: false, chatted: false, shy: false };
it("comes once, after his hello, or straight away if he brings it up", () => {
  expect(due(false, { ...calm, since: 1500 })).toBe(false);
  expect(due(false, { ...calm, since: 1500, mentioned: true })).toBe(true);
  expect(due(false, calm)).toBe(true);
  expect(due(true, { ...calm, eyebrows: 2, mentioned: true })).toBe(false); // it lives in the menu now
});
it("waits for a gap", () => {
  expect(due(false, { ...calm, typed: 800 })).toBe(false);
  expect(due(false, { ...calm, quiet: 200 })).toBe(false);
});
it("leaves somebody new alone till they've said something, unless they need it", () => {
  expect(due(false, { ...calm, shy: true })).toBe(false);
  expect(due(false, { ...calm, shy: true, mentioned: true })).toBe(true);
  expect(due(false, { ...calm, eyebrows: 1 })).toBe(true);
  expect(due(false, { ...calm, eyebrows: 1, chatted: true })).toBe(false);
});
