import { expect, it } from "vitest";
import { nextFront, sort } from "../shared/fronts";
import type { GuestSeen } from "../shared/game";
import { GUEST_FRONTS, guestSays, guestTitle, loved, PLAIN_TITLE, stem } from "../shared/guestfronts";
import { guestCard, THING_NAMES, thingFor } from "../src/guestcard";
import { somebody } from "../dev/somebody";

/** What people really say they're into, what "Merry" makes of it, and what's drawn. */
const HOBBIES: [love: string, merry: string, thing: string][] = [
  ["ferrets", "Ferretmas", "ferret"], ["drones", "Dronemas", "drone"], ["bees", "Beemas", "bee"], ["opera", "Operamas", "mic"], ["baking", "Bakemas", "cake"], ["crosswords", "Crosswordmas", "puzzle"], ["model trains", "Trainmas", "train"],
  ["cheese", "Cheesemas", "cheese"], ["tap dancing", "Dancemas", "shoe"], ["knitting", "Knitmas", "yarn"], ["pigeons", "Pigeonmas", "bird"], ["cycling", "Cyclemas", "bike"], ["chess", "Chessmas", "chess"], ["gardening", "Gardenmas", "flower"],
  ["karaoke", "Karaokemas", "mic"], ["astronomy", "Astronomymas", "star"], ["sourdough", "Sourdoughmas", "cake"], ["puppies", "Puppymas", "dog"], ["old movies", "Moviemas", "camera"], ["buses", "Busmas", "car"], ["foxes", "Foxmas", "heart"],
  ["wild swimming", "Swimmas", "boat"], ["fishing", "Fishmas", "fish"], ["darts", "Dartmas", "dart"], ["jigsaws", "Jigsawmas", "jigsaw"], ["horses", "Horsemas", "horse"], ["football", "Footballmas", "ball"], ["yoga", "Yogamas", "heart"],
  ["DIY", "DIYmas", "tool"], ["LEGO", "LEGOmas", "tool"], ["bonsai trees", "Treemas", "tree"], ["pottery", "Potterymas", "brush"], ["running", "Runmas", "shoe"], ["hiking", "Hikemas", "hill"], ["cooking", "Cookmas", "veg"], ["coffee", "Coffeemas", "cup"],
  ["cats", "Catmas", "cat"], ["Morris dancing", "Dancemas", "shoe"], ["tennis", "Tennismas", "racket"], ["stamps", "Stampmas", "book"], ["bagpipes", "Bagpipemas", "note"], ["dominoes", "Dominomas", "dice"], ["cacti", "Cactimas", "flower"], ["pies", "Piemas", "cake"],
  ["Pokémon", "Pokémonmas", "heart"], ["caravans", "Caravanmas", "car"], ["video games", "Gamemas", "game"], ["woodlice", "Woodlicemas", "heart"], ["competitive ironing", "Ironmas", "heart"],
  ["house plants", "Plantmas", "flower"], ["carpentry", "Carpentrymas", "tool"], ["trampolining", "Trampolinemas", "heart"], ["skipping", "Skipmas", "heart"],
];
const seen = (love: string | undefined, i = 1): GuestSeen => ({ title: "Your dentist", line: "", they: (["he", "she", "they"] as const)[i % 3]!, look: { ...somebody(i), love } });

it("puts what they love in the title, for anything people are really into", () => {
  expect(HOBBIES.length).toBeGreaterThan(40);
  for (const [love, merry, thing] of HOBBIES) {
    expect(guestTitle(love, 0), love).toBe(`Merry ${merry}`);
    expect(thingFor(love), love).toBe(thing);
    for (const front of [1, 2]) { const t = guestTitle(love, front); expect(t, love).toMatch(front === 1 ? /^Season’s \S/ : /^Happy New \S/); expect(t.length, t).toBeLessThanOrEqual(24); expect(t.toLowerCase()).toContain(love.split(" ").at(-1)!.toLowerCase()); }
  }
  expect(guestTitle("bees", 2)).toBe("Happy New Bees");
  expect(guestTitle("tap dancing", 1)).toBe("Season’s Tap Dancing");
  expect(guestTitle("competitive ironing", 2)).toBe("Happy New Ironing"); // too long, so only the end of it
  expect(guestTitle("queen's guard", 1)).toBe("Season’s Queen’s Guard");
});

it("falls back to something that's always true", () => {
  for (const love of [undefined, "", "   ", "the", "rock and", "antidisestablishmentarianism", "<b>bees</b>", "{name}", "蜜蜂", "🐝", "1984", "x".repeat(60), "guns", "graveyards", "his nan", "naked cycling", "s h i t", "Fuck", "arse", "church", "gambling", "a".repeat(39)]) for (const front of [0, 1, 2]) expect(guestTitle(love, front), `${love} ${front}`).toBe(PLAIN_TITLE);
  expect(guestTitle("grands", 0)).toBe(PLAIN_TITLE); // nobody wants a Merry Grandmas
  expect(guestTitle("Formula 1", 0)).toBe(PLAIN_TITLE);
  expect(guestTitle("Formula 1", 1)).toBe("Season’s Formula 1");
  expect(loved("Bees!")).toEqual(["Bees"]);
  expect(thingFor("naked cycling")).toBe("heart");
});

it("knows one of something from several", () => {
  for (const [many, one] of [["glass", "glass"], ["octopus", "octopus"], ["watches", "watch"], ["boxes", "box"], ["cookies", "cookie"], ["fairies", "fairy"], ["houses", "house"], ["string", "string"], ["singing", "sing"], ["sailing", "sail"], ["quizzes", "quizz"], ["racing", "race"]] as const) expect(stem(many)).toBe(one);
});

it("draws all three, for every hobby and every ending, with nothing left undrawn", () => {
  let drew = 0, bad = 0;
  const c = new Proxy({}, { get: (_, k) => (...args: unknown[]) => { drew++; for (const a of args) if (typeof a === "number" && !Number.isFinite(a)) bad++; return k === "measureText" ? { width: 40 } : k === "createLinearGradient" ? { addColorStop() {} } : undefined; }, set: () => true }) as CanvasRenderingContext2D;
  for (const [i, [love]] of HOBBIES.entries()) for (let front = 0; front < GUEST_FRONTS; front++) for (const how of ["right", "wrong", "caught", "silent"] as const) { drew = 0; guestCard(c, seen(love, i), front, how); expect(drew).toBeGreaterThan(200); }
  for (const love of ["", undefined, "guns"]) guestCard(c, seen(love), 0, "right");
  expect(bad).toBe(0);
  expect(new Set(HOBBIES.map((h) => h[2])).size).toBeGreaterThan(25);
  for (const [, , thing] of HOBBIES) expect(THING_NAMES).toContain(thing);
});

it("never sends the same one twice running, and every one of them has its place on the shelf", () => {
  for (const luck of [0, 0.5, 0.999]) { const had: number[] = []; for (let i = 0; i < 12; i++) had.unshift(nextFront("guest", had, () => luck)); had.slice(1).forEach((f, i) => expect(f).not.toBe(had[i])); for (const f of had) expect(f).toBeLessThan(GUEST_FRONTS); }
  expect(sort({ person: "guest", front: 1, code: "A" })).not.toBe(sort({ person: "guest", front: 1, code: "B" }));
  expect(sort({ person: "gym", code: "A" })).toBe(sort({ person: "gym", front: 0, code: "B" }));
});

it("tells anybody who can't see it, without a name", () => {
  for (const front of [0, 1, 2]) expect(guestSays(seen("bees"), front)).toMatch(/^Your dentist .*bees/);
  expect(guestSays(seen("guns"), 2)).toContain("good cheer");
});
