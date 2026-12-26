import { expect, it } from "vitest";
import { beaten, secs, took, judge } from "../src/best";
import { dareText } from "../src/Share";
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

it("counts a dare the same way at both ends", () => {
  expect([took(80), took(80, 150), took(undefined, 120), took(200)]).toEqual([40, 70, 120, 1]);
  expect(secs(1)).toBe("1 second");
  expect([beaten(34, 40), beaten(40, 40), beaten(52, 40), beaten(null, 40), beaten(34, null)]).toEqual(["That beats 40!", "So did they. Rematch.", "40 seconds was the time to beat.", "40 seconds is still the time to beat.", ""]);
  expect(dareText({ code: "A", the: "your dentist", took: 40 })).toBe("I forgot my dentist’s name, and got it out of them in 40 seconds. I’m sending them round to you. Beat that:");
  expect(dareText({ code: "A", the: "the postie", took: null })).toContain("See if you can");
});
