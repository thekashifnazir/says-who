import { expect, it } from "vitest";
import { REAL, realFor } from "../shared/real.ts";
import { gives, factOf } from "../shared/clues.ts";
import { answer, says, type Asked } from "../shared/brain.ts";
import { PEOPLE } from "../shared/people.ts";

const all = (["neighbour", "gym", "boss"] as const).flatMap((person) => PEOPLE[person].names.map((name) => ({ person, name })));
it("every question's understood, and only as itself", () => { for (const r of REAL) expect(realFor(r.ask)?.id, r.ask).toBe(r.id); });
it("ordinary chat isn't one of them", () => { for (const s of ["How's your day been?", "Did you see the news?", "What does it say on your parcel?", "What's your name?", "Tell me about your hedge.", "Is something wrong?"]) expect(realFor(s), s).toBeUndefined(); });
it("each gives its own sort of clue, for every name that has one, and never the name", async () => {
  for (const { person, name } of all) for (const r of REAL) {
    if (!factOf(r.clue, name, person)) continue;
    const got = await answer({ person, name, said: r.ask, suspicion: 0, smalltalk: [], worn: [], clues: [], lines: [{ who: "them", text: "Only me!", mood: "warm" }] } as Asked, async () => { throw new Error("no AI"); }, [1, 1]);
    expect(gives(r.clue, got.text, name, person), `${name} ${r.id}: ${got.text}`).toBe(true);
    expect(says(name, got.text), got.text).toBe(false);
    expect(got.clue, got.text).toBeTruthy();
  }
});
