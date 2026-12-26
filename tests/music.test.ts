import { expect, it } from "vitest";
import { placeAfter } from "../src/music";

it("picks a tune up where it left off, wherever that is in the loop", () => {
  expect(placeAfter("door", 0.5, 10)).toBeCloseTo(10.5);
  expect(placeAfter("door", 0.5, 25.71429 + 3)).toBeCloseTo(3.5);
  expect(placeAfter("card", 17, 17.14796 * 2 + 1)).toBeCloseTo(0.5 + (17 + 1 - 0.5) % 17.14796);
});
