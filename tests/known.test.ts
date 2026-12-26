import { expect, it } from "vitest";
import { STREETS, SITUATIONS } from "../eval/situations";
import { clashes, noteFor, onFile, safe, tell, type Fact } from "../shared/gossip";
import { isKnown, isPrivate, slipsFrom, slipsIn } from "../shared/known";
import type { Who } from "../shared/game";
import { grim } from "../shared/smalltalk";
import { knows } from "../src/Knows";

const kept = (said: string) => slipsIn(said).map((s) => `${s.kind} ${s.what}`);

it("keeps our own word for an excuse, a pet, a taste or a trip", () => {
  for (const [said, want] of [
    ["It's for a raffle. What name shall I put?", "excuse raffle"], ["I need your name for the tombola.", "excuse raffle"], ["I'm doing a quiz night, who shall I put down?", "excuse quiz"], ["What shall I call you on the guest list? It's for the seating plan.", "excuse guest list"],
    ["I've got a little black kitten.", "has cat"], ["My dog ate the wreath.", "has dog"], ["We've got two chickens!", "has chickens"],
    ["I can’t stand Brussels sprouts", "hates sprouts"], ["I'm terrified of spiders.", "hates spiders"], ["I really love karaoke, me.", "loves karaoke"], ["I play chess.", "loves chess"],
    ["We're off to Leeds at the weekend.", "trip Leeds"], ["I've just got back from the lakes.", "trip the Lake District"], ["I'm popping down to London.", "trip London"],
  ] as const) expect(kept(said), said).toEqual([want]);
});

it("drops the whole line if any of it's private, sad, or about somebody else", () => {
  for (const said of [
    "I've got a cat called Rex and I'm Dave.", "I've got a cat. I live in Leeds.", "I've got a dog at 12 Acacia Avenue.", "I've got a dog, ring me on 07700 900123.", "I've got a cat at flat six.",
    "My cat's ill.", "I've got a dog because the doctor said to.", "I love cheese but I'm on a diet.", "I hate mornings, I'm so depressed.", "I've got a cat for my anxiety.", "I can't stand coffee since the chemo.",
    "I'm off to Leeds to see my mum.", "My husband hates sprouts and I love cheese.", "I've got a dog, my daughter chose it.", "I'm off to Paris for my son's wedding.",
    "I love singing at church.", "I love cooking for Ramadan.", "I hate Mondays and I hate the Tories.", "I've got a cat and I'm gay.",
    "I like dancing with you, fancy a kiss?", "I'm off to London, I can't afford the rent.", "I've got a caravan, I'm in debt.",
    "I'm so lonely. I've got a cat.", "My dog died.", "I've got a cat and I miss her.", "My best mate's got a dog and I love cheese.", "I love cheese, he can't stand it.",
    "I love karaoke with Kevin.", "I'm pregnant and I hate coffee.", "I hate parties, I'm sober now.",
  ]) { expect(kept(said), said).toEqual([]); expect(isPrivate(said), said).toBe(true); }
});

it("doesn't take you at your word when you didn't mean it", () => {
  for (const said of ["I haven't got a cat.", "I wish I had a dog.", "If I'm off to Leeds, who feeds you?", "I'd love a mince pie.", "Have you got a cat?", "Do you like sprouts?", "I've got a hot dog.", "I love your cat.", "What are you doing for the quiz?", "I'm going home to Leeds.", "What's your name?"]) expect(kept(said), said).toEqual([]);
});

it("nothing you typed can get through, only words off our lists", () => {
  const odd = "I've got a zebra called Blinky, I love blancmange, I'm off to Narnia and it's for the wibble, what name?";
  expect(kept(odd)).toEqual([]);
  expect(slipsFrom(["I've got a cat.", "I've got a dog.", "I'm off to Leeds.", "It's for a raffle, what name?", "The name's for a quiz.", "I love cheese."]).map((s) => s.what)).toEqual(["Leeds", "cat", "quiz"]); // two things about you, and the last excuse
  expect(slipsFrom(["I love sprouts.", "I hate sprouts."])).toEqual([{ kind: "hates", what: "sprouts" }]); // you're allowed to change your mind
});

const f = (from: Who, kind: Fact["kind"], what: string, title?: string): Fact<Who> => ({ from, kind, what, ...(title ? { guest: { title, they: "she" as const } } : {}) });
const same = (a: Fact<Who>, b: Fact<Who>) => a.from === b.from && a.guest?.title === b.guest?.title;

it("notices when your stories don't match", () => {
  const two = [f("gym", "excuse", "quiz"), f("neighbour", "excuse", "raffle")];
  expect(tell("boss", clashes(two, "", same)[0]!, 0, [])).toBe("A man from your gym says it's for a quiz. Your neighbour says a raffle. Which is it?");
  expect(tell("boss", clashes(two.slice(1), "What name do I put on the form? It's for the form.", same)[0]!, 0, [])).toBe("A form? You told your neighbour it was for a raffle. Which is it?");
  expect(tell("neighbour", clashes([f("boss", "loves", "sprouts"), f("guest", "hates", "sprouts", "Your dentist")], "", same)[0]!, 0, [])).toBe("Your partner's boss says you love sprouts. Your dentist says you hate them. Which is it?");
  expect(clashes([f("gym", "excuse", "quiz"), f("gym", "excuse", "raffle")], "", same)).toEqual([]); // he'd not argue with himself
  expect(clashes([f("gym", "excuse", "quiz"), f("neighbour", "excuse", "quiz")], "It's for the quiz, what name?", same)).toEqual([]);
});

it("asks after your business as if it's theirs, short enough to follow", () => {
  expect(tell("gym", { ...f("neighbour", "trip", "Leeds"), old: true }, 0, [])).toBe("How was Leeds? Your neighbour told me.");
  expect(tell("neighbour", { ...f("guest", "has", "chickens", "Your dentist") }, 0, [])).toBe("How are the chickens? Your dentist told me.");
  for (const fact of Object.values(STREETS).flat()) for (const person of ["neighbour", "gym", "boss"] as const) for (let n = 0; n < 6; n++) {
    const said = [tell(person, { ...fact, old: n > 2 }, n, []), onFile(fact, n)];
    for (const l of said) { expect(l.split(" ").length, l).toBeLessThan(25); if (isKnown(fact.kind)) expect(grim(l.replace("No judgement.", "")), l).toBe(false); expect(l).not.toMatch(/undefined|—|\{/); }
  }
});

it("looks again on the way out, and won't say what isn't ours or gives the name away", () => {
  expect(safe(f("gym", "has", "cat"), "Keith")).toBe(true);
  expect(safe(f("gym", "has", "a secret about my bank"), "Keith")).toBe(false);
  expect(safe(f("gym", "trip", "York"), "York")).toBe(false);
});

it("the thirty situations are thirty, and every answer's a note that's there", () => {
  expect(SITUATIONS).toHaveLength(30);
  for (const { street, want } of SITUATIONS) if (want) expect(STREETS[street].filter((x) => x.what === want), want).toHaveLength(1);
  for (const [, facts] of Object.entries(STREETS)) expect(new Set(facts.map(noteFor)).size).toBe(facts.length);
});

it("says how much they know, and only when it's something", () => {
  expect([0, 1, 3].map(knows)).toEqual(["What the street knows about you", "The street knows one thing about you", "The street knows 3 things about you"]);
});

it("never says the same thing twice on one page", () => {
  const said = new Set<string>(), lines = Array.from({ length: 24 }, (_, i) => onFile(f((["neighbour", "gym", "boss", "guest"] as const)[i % 4]!, "trip", "Leeds", "Your dentist"), 1, said)), ends = lines.map((l) => l.split(". ").slice(1).join(". ")).filter(Boolean);
  expect(new Set(ends).size).toBe(ends.length);
  expect(ends.length).toBeGreaterThan(6);
  expect(lines.at(-1)).toBe("You've been off to Leeds."); // when they've nothing left to add, they don't
});
