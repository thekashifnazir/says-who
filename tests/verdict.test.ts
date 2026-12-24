import { expect, it } from "vitest";
import { verdictOn } from "../src/Solo";
const mark = (over: object) => ({ right: true, question: "After water, oil or sand?", answer: "Sand", picked: "Sand", stake: 1 as const, points: 190, wrong: 84, ...over });

it("sums you up by your worst moment, or your best if you had none", () => {
  const swore = mark({ right: false, picked: "Oil", stake: 3, points: -400 });
  expect(verdictOn([mark({}), swore, mark({ right: false, stake: 2, points: -150 })]).line).toBe("Swore blind it was “Oil”. It was “Sand”. −400.");
  expect(verdictOn([mark({}), mark({ wrong: 50 })]).line).toBe("Knew it was “Sand”. 84% of those asked didn’t.");
  expect(verdictOn([mark({ right: false, points: 0 })]).line).toBe("Guessed every one, and got every one wrong.");
});
it("always says what the question was", () => {
  expect(verdictOn([mark({ question: "Does sugar make children hyperactive?", answer: "No", picked: "Yes", right: false, stake: 3, points: -400 })])).toEqual({
    about: "Does sugar make children hyperactive?", line: "Swore blind it was “Yes”. It was “No”. −400.",
  });
});
