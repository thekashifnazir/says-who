import { expect, it } from "vitest";
import { judge } from "../src/best";
import { neat } from "../src/Notes";

it("only calls it your quickest when it's beaten something, and says the same when you look again", () => {
  const first = judge(null, "A", 30), slower = judge(first.best, "B", 20), quicker = judge(slower.best, "C", 41);
  expect([first.says, slower.says, quicker.says]).toEqual(["", "Your best is 30.", "Your quickest yet!"]);
  expect(judge(first.best, "A", 30).says).toBe("");
  expect(judge(quicker.best, "C", 41)).toEqual(quicker);
  expect(quicker.best.spare).toBe(41);
});
it("shows the longest start of the name, and leaves the rest alone", () => {
  expect(neat(["Starts with K", "5 letters", "Starts with Ke"])).toEqual(["5 letters", "Starts with Ke"]);
  expect(neat(["Starts with K", "Ends with H"])).toEqual(["Starts with K", "Ends with H"]);
});
