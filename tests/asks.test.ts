import { expect, it } from "vitest";
import { askFor, ideas } from "../src/ideas.ts";
import { BLUNT, propsIn } from "../shared/tricks.ts";

// Whatever we tell somebody to ask has to work. It's the first thing a new player does.
it("every question we offer is one that earns something", () => {
  for (const person of ["neighbour", "gym", "boss", "guest"] as const) for (const prop of ["label", "mug", "tag", "call", "others", "order", "phone", "card", "form"] as const) {
    const ask = askFor(person, prop)!;
    expect(propsIn(ask), `${person} ${prop}: ${ask}`).toContain(prop);
    expect(BLUNT.test(ask), ask).toBe(false);
  }
});
it("there's a whole question ready from the first second", () => {
  for (const person of ["neighbour", "gym", "boss"] as const) expect(ideas({ person, lines: [], suspicion: 0, clues: [] } as never)[0]!.ask).toMatch(/\?$/);
});
