import { expect, it } from "vitest";
import { unmarked } from "../src/types";

it("tidies a line for the screen without changing a word of it", () => {
  expect(unmarked("Blind as a bat?Contrary to myth, bats aren't blind.")).toBe("Blind as a bat? Contrary to myth, bats aren't blind.");
  expect(unmarked("• It weighs 13.7 tonnes in the U.S. and at St. Paul's.12")).toBe("It weighs 13.7 tonnes in the U.S. and at St. Paul's.");
});
