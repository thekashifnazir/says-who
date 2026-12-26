import { describe, expect, it } from "vitest";
import { ANYBODY, LOVE_IT, SLIPS_ON } from "../shared/anybody.ts";
import { answer, BAD_ALOUD, openerFor, says, sour, WRONG_TIME } from "../shared/brain.ts";
import type { Line } from "../shared/game.ts";
import { FACES, HAIRS, HATS, HEADS, HOLDS, PETS, TOPS, type Guest } from "../shared/guest.ts";
import { ALL_GUEST_NAMES, namesFor } from "../shared/guestnames.ts";
import { heard } from "../shared/heard.ts";
import { askFor, beginGuest, finishGuest, keenOn, makeGuest, MAKE_BITS, MAKE_CARDS, MAKE_HELLO, MAKE_WHO, nameFor, nearest, NotThem, plainGuest, READY_GUESTS, refuses, SHAPES } from "../shared/making.ts";
import { sameName } from "../shared/names.ts";
import { DOUBTS } from "../shared/tricks.ts";
import { idOf, loveOf, mentions, nounOf, placeIn } from "../shared/who.ts";

const broken = async () => { throw new Error("no AI today"); };
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);

describe("who you've said", () => {
  it.each([
    ["My dentist. Really into ferrets.", "Your dentist", "Really into ferrets.", "ferrets", null], ["my dentist she's really into ferrets", "Your dentist", "Really into ferrets.", "ferrets", "she"],
    ["Dave from work, he's obsessed with drones", "Somebody from work", "Obsessed with drones.", "drones", "he"], ["Mrs Patel next door, she grows marrows", "Somebody next door", "Grows marrows.", "marrows", "she"],
    ["the Polish builder, really into chess", "The builder", "Really into chess.", "chess", null], ["my daughter's piano teacher, collects teapots", "Your daughter's piano teacher", "Collects teapots.", "teapots", null],
    ["The woman who does my nails. Mad about caravans.", "The one who does your nails", "Mad about caravans.", "caravans", "she"], ["The caretaker. Always baking.", "The caretaker", "Always baking.", "baking", null],
    ["My chiropodist. He restores old radios.", "Your chiropodist", "Restores old radios.", "radios", "he"], ["um it's my bus driver and he sings opera", "Your bus driver", "Sings opera.", "opera", "he"],
    ["The bus driver on the 42. Loves opera.", "The bus driver on the 42", "Loves opera.", "opera", null], ["my milkman from. Cheese", "Your milkman", "Really into cheese.", "cheese", "he"],
  ])("%s", (said, title, line, love, they) => { expect(refuses(said)).toBeNull(); expect(heard(said)).toEqual({ title, line, love, they }); });
  it.each(["My nan. Loves bingo.", "My uncle who loves golf", "my husband", "My ex. Likes wine.", "Dave", "Taylor Swift", "The vicar. Loves bees.", "My son. Football.", "the fat one from the gym. Loves cake", "My late neighbour", "The black guy at work", "My dentist. Into porn.", "", "?!"])("kindly turns down %s, with somebody else who can come", (said) => {
    const no = refuses(said)!;
    expect(no.say).toMatch(/How about .+\?$/);
    expect(refuses(no.instead), no.instead).toBeNull();
    expect(no.say + no.instead).not.toMatch(/Dave|Swift|porn/);
  });
  it("keeps what they love when it's only who that's wrong", () => {
    expect(refuses("My uncle. Really into golf.")!.instead).toMatch(/Really into golf\.$/);
    expect(keenOn("My dentist. Really into ferrets.")).toBe("ferrets");
    expect(keenOn("My nan. Ferrets.")).toBe("");
  });
});

describe("the names", () => {
  it("are told apart, and never picked if they're already in something they say", () => {
    for (const a of ALL_GUEST_NAMES) for (const b of ALL_GUEST_NAMES) expect(sameName(a, b), `${a} ${b}`).toBe(a === b);
    const g = { ...READY_GUESTS[0]!, bits: ["I keep a ruth in the shed"] };
    for (let i = 0; i < 1; i += 0.01) expect(nameFor(g, ["Helen"], () => i)).not.toMatch(/^(Ruth|Helen)$/);
    expect(nameFor(READY_GUESTS[0]!, namesFor("she"))).toBeTruthy(); // had them all, so any will do
  });
});

/** Is it whole, and fit to be let near the door? */
function sound(g: Guest) {
  expect(HEADS).toContain(g.look.head); expect(HAIRS).toContain(g.look.hair); expect(HATS).toContain(g.look.hat); expect(FACES).toContain(g.look.face); expect(TOPS).toContain(g.look.top); expect(HOLDS).toContain(g.look.holds); expect(PETS).toContain(g.look.pet);
  expect(g.look.love!.length).toBeLessThanOrEqual(13);
  expect(g.bits.length).toBeGreaterThanOrEqual(7); expect(g.openers.length).toBeGreaterThanOrEqual(g.mess ? 1 : 2); expect(g.places.length).toBeGreaterThanOrEqual(3);
  for (const l of strings([g.bits, g.hellos, g.openers, g.places, g.manner])) { expect(l).not.toMatch(/[{}]|—|undefined/); expect(sour(l), l).toBe(false); }
  for (const l of g.openers) { expect(mentions(loveOf(g), l), l).toBe(true); expect(BAD_ALOUD.test(l) || WRONG_TIME.test(l), l).toBe(false); expect(l.split(" ").length, l).toBeLessThanOrEqual(32); }
  expect(mentions(loveOf(g), `${g.places[0]!.place} ${g.places[0]!.hint}`)).toBe(true);
  for (const [how, cards] of Object.entries(g.cards)) { expect(cards.length).toBeGreaterThan(0); for (const c of cards) expect(c.endsWith(how === "wrong" ? "Love from {called}, apparently" : "Love from {name}"), c).toBe(true); }
}
describe("somebody made up", () => {
  it("the five we've got ready are whole, and nearest finds them", () => {
    expect(READY_GUESTS.length).toBe(5);
    expect(new Set(READY_GUESTS.map((g) => g.voice)).size).toBe(5);
    for (const g of READY_GUESTS) { sound(g); for (const l of Object.values(g.cards).flat()) expect(mentions(loveOf(g), l), l).toBe(true); for (const n of ALL_GUEST_NAMES) expect(says(n, strings({ ...g, name: "" }).join(" ")), n).toBe(false); }
    expect([nearest("My bus driver. Loves opera.").title, nearest("My dentist. Golf.").title, nearest("The milkman. Drones.").title]).toEqual(["Your bus driver", "Your dentist", "Somebody from choir"]);
  });
  it("is whole whatever Claude sends back, and never has anything unkind in it", async () => {
    const nasty = { manner: "x", look: { hat: "tiara", topColour: 99 }, bits: ["I hate my wife", "My ferret Gerald runs it, and he's fine", 7, "I've a ferret (two) in here"], openers: ["Good morning! The ferrets are up.", "Hello! No hobby in this one at all, sorry about that."], places: [{ place: "x", trick: "spin", hint: "y" }], cards: { right: ["Your name's on my ferret."], wrong: "no" } };
    for (const text of ["{}", '{"bits":3}', JSON.stringify(nasty)]) {
      const g = await makeGuest("My plumber. Really into ferrets.", async () => text);
      sound(g);
      expect(JSON.stringify(g)).not.toMatch(/wife|Gerald\b|morning|tiara|Your name's/);
    }
  });
  it("gives up when there's nothing to read, and says so kindly when Claude says no", async () => {
    await expect(makeGuest("My plumber. Ferrets.", broken)).rejects.not.toBeInstanceOf(NotThem);
    await expect(makeGuest("My plumber. Ferrets.", async () => '{"no":"famous"}')).rejects.toMatchObject({ name: "NotThem", instead: expect.stringMatching(/ferrets/) });
    await expect(makeGuest("My nan. Ferrets.", async () => "{}")).rejects.toBeInstanceOf(NotThem);
  });
  it("can come in two halves, and the second changes nothing anybody's already seen or heard", async () => {
    const asks: string[] = [], bits = ["I've got a van full of left gloves", "I iron my own shoelaces on Sundays"], more = ["I came third in a queue once", "I've got a spanner for best, and it's never been out"];
    const g = await beginGuest("My plumber. Really into ferrets.", async (s) => { asks.push(s); return JSON.stringify({ bits, openers: ["Evening! Your tap's fine. It's my ferret that's dripping."] }); });
    expect(asks).toEqual([MAKE_WHO, MAKE_HELLO]);
    sound(g);
    const all = await finishGuest(g, async (s) => JSON.stringify(s === MAKE_BITS ? { bits: more } : s === MAKE_CARDS ? { cards: { right: ["The ferret's having a day off to celebrate."] } } : {}));
    sound(all);
    expect(all.bits.slice(0, 4)).toEqual([...bits, ...more]);
    expect(all.cards.right[0]).toBe("The ferret's having a day off to celebrate. Love from {name}");
    expect({ ...all, bits: 0, cards: 0 }).toEqual({ ...g, bits: 0, cards: 0 });
    expect(await finishGuest(g, broken)).toBe(g);
  });
  it("isn't told to Claude by name, and a name's never picked from what they do", async () => {
    const sent: string[] = [];
    const g = await makeGuest("Dave, my plumber. Ferrets.", async (s, u) => { sent.push(s + u); return "{}"; });
    expect(sent.join(" ")).not.toMatch(/Dave/); expect(says(g.name, sent.join(" "))).toBe(false);
  });
});

describe("the lines that fit anybody", () => {
  it("are short, kind and fit to be said, whatever they love", () => {
    const { nudge: _, ...lines } = ANYBODY, all = strings(lines).concat(LOVE_IT, Object.values(SLIPS_ON).flat());
    expect(new Set(all).size).toBe(all.length);
    for (const l of all) { expect(l.split(" ").length, l).toBeLessThanOrEqual(22); expect(l).not.toMatch(/—|\bmum\b|\bdad\b/); expect(sour(l), l).toBe(false); expect(WRONG_TIME.test(l), l).toBe(false); for (const n of ALL_GUEST_NAMES) expect(says(n, l), `${n}: ${l}`).toBe(false); }
    for (const l of strings([ANYBODY.slip, ANYBODY.any, ANYBODY.shout, ANYBODY.clue])) expect(DOUBTS.test(l), l).toBe(false);
  });
});

/** A whole round, said one after another. */
async function round(g: Guest, said: string[], ask: Parameters<typeof answer>[1]) {
  const lines: Line[] = [{ who: "them", text: openerFor(g, g.name), mood: "warm" }], clues: string[] = [], got = [];
  let suspicion = 0;
  for (const s of said) {
    const a = await answer({ person: "guest", guest: g, name: g.name, lines: [...lines], said: s, suspicion, clues: [...clues], worn: [], smalltalk: [] }, ask, [50, 50]);
    if (a.clue) clues.push(a.clue);
    suspicion = a.suspicion;
    lines.push({ who: "you", text: s }, { who: "them", text: a.text, mood: a.mood });
    got.push(a);
  }
  return got;
}
describe("a round with them", () => {
  it("knows their own places from the way anybody would ask", () => {
    const [dentist, bus, choir, caretaker, postie] = READY_GUESTS as [Guest, Guest, Guest, Guest, Guest];
    for (const [who, said, i] of [[dentist, "What does it say on the ferret's collar?", 0], [dentist, "What do they shout at the ferret racing?", 1], [dentist, "What's on the badge on your coat?", 2], [bus, "What does it say on your opera poster?", 0], [choir, "What's written on the bottom of your drone?", 0], [choir, "How do you sign the biscuit rota?", 3], [caretaker, "What does it say on your cupboard door?", 2], [caretaker, "How do you sign the boiler log?", 3], [postie, "What's on the front of your crossword book?", 0]] as const) expect(placeIn(said, who), said).toBe(`place${i}`);
    for (const said of ["How are the ferrets?", "Do you like opera?", "Lovely coat.", "Did the ferret win?"]) for (const g of READY_GUESTS) expect(placeIn(said, g), said).toBeUndefined();
    expect(placeIn("What does it say on the ferret's collar?", "neighbour")).toBeUndefined();
    expect(READY_GUESTS.map((g) => nounOf(g.places[0]!.place))).toEqual(["collar", "poster", "sticker", "lid", "front"]);
  });
  it("lets the name out with no AI at all, after two clues, and what they love comes up on the way", async () => {
    for (const made of READY_GUESTS) for (const name of namesFor(made.they)) {
      const g = { ...made, name }, asks = g.places.map((p) => (p.trick === "call" ? `What do they shout at ${p.place.replace(/\byour\b/g, "the")}?` : p.trick === "sign" ? `How do you sign ${p.place.replace(/\byour\b/g, "the")}?` : `What does it say on ${p.place}?`));
      const got = await round(g, [asks[0]!, "How's your day been?", asks[1]!, "How's your evening been, all in all?", "What does it say on your mug?", "How are you keeping?", "What shall I save your number under?", "Have you been busy, then?", "What does it say on your parcel?"], broken), out = got.findIndex((a) => a.slipped);
      expect(out, `${name}: ${got.map((a) => a.text).join(" | ")}`).toBeGreaterThan(1);
      expect(got.slice(0, out).filter((a) => a.clue).length).toBeGreaterThanOrEqual(2);
      expect(got[0]!.clue).toBeTruthy();
      for (const a of got.slice(0, out)) expect(says(name, a.text), a.text).toBe(false);
      for (const a of got) { expect(a.text).not.toMatch(/[{}]|undefined/); expect(a.text.split(" ").length, a.text).toBeLessThanOrEqual(30); }
    }
  });
  it("goes easy on a nervous player: a free go that says where to look, a clue for a wrong guess, and nobody's rumbled early", async () => {
    for (const g of READY_GUESTS) {
      const blunt = await round(g, ["What's your name again?", "Sorry, what's your name?", "What are you called?", "What's your name?", "Remind me of your name?"], broken);
      expect(blunt[0]).toMatchObject({ suspicion: 0, mood: "puzzled" });
      expect(blunt[0]!.text).toContain(g.places[0]!.hint);
      expect(blunt.slice(0, 4).every((a) => a.suspicion < 3), blunt.map((a) => a.text).join(" | ")).toBe(true);
      for (const a of blunt.slice(0, 3)) expect(g.places.some((p) => a.text.includes(p.hint)), a.text).toBe(true);
      const went = await round(g, ["What's your name again?", "Ooh, go on then, what does it say?"], broken);
      expect(went[1]!.clue, went[1]!.text).toBeTruthy();
      const looks = await round(g, ["What's your name again?", `Ooh, hang on, let me have a look at ${g.places[0]!.place.replace(/\byour\b/g, "the")}. Is it the one with the big gold writing?`], broken);
      expect(looks[1]!.clue, looks[1]!.text).toBeTruthy();
      const guesses = await round(g, ["Is it Zebedee?", "Is it Zachary?"], broken);
      expect(guesses[1]!.clue, guesses[1]!.text).toBeTruthy();
    }
  });
  it("gives somebody who only chats a gentle push by the third go, and it doesn't count against them", async () => {
    for (const g of READY_GUESTS) {
      const got = await round(g, ["Isn't it cold tonight?", "Did you have a nice Christmas?", "I do like your coat."], async () => JSON.stringify({ kind: "chat", text: "I've had my coat since the flood, and it still drips.", other: "", plain: "" }));
      expect(got.slice(0, 3).some((a) => g.places.some((p) => a.text.includes(p.hint))), got.map((a) => a.text).join(" | ")).toBe(true);
      expect(got.every((a) => a.suspicion === 0)).toBe(true);
    }
  });
  it("never fills in with the same thing twice, in a round or in the last few, whoever it is", async () => {
    expect(LOVE_IT.length).toBeGreaterThanOrEqual(10);
    const past: string[] = [], filled = (text: string) => LOVE_IT.filter((l) => new RegExp(l.replace(/[.?]/g, "\\$&").replace("{love}", ".+")).test(text)), used: string[] = [];
    for (const made of READY_GUESTS) {
      const g = { ...made, bits: [], mess: undefined }, lines: Line[] = [{ who: "them", text: "Hello!", mood: "warm" }], clues: string[] = [];
      for (const said of [`What does it say on ${g.places[0]!.place}?`, `What does it say on ${g.places[2]!.place}?`]) {
        const a = await answer({ person: "guest", guest: g, name: g.name, lines: [...lines], said, suspicion: 0, clues: [...clues], worn: [], smalltalk: [], past }, broken, [50, 50]);
        if (a.clue) clues.push(a.clue);
        lines.push({ who: "you", text: said }, { who: "them", text: a.text, mood: a.mood });
        used.push(...filled(a.text));
      }
      past.push(...lines.filter((l) => l.who === "them").map((l) => l.text));
    }
    expect(used.length).toBeGreaterThanOrEqual(5);
    expect(new Set(used).size).toBe(used.length);
  });
  it("turns up for a different reason each time", () => {
    const { guest, love } = plainGuest("My dentist. Ferrets."), asks = Array.from({ length: 20 }, () => askFor(guest, love).split("SHAPES")[1]!.split("LISTS")[0]!);
    expect(new Set(asks).size).toBeGreaterThan(15);
    for (const a of asks) expect(new Set(SHAPES.filter((s) => a.includes(s))).size).toBe(5);
  });
  it("needs its guest", async () => { await expect(answer({ person: "guest", name: "Ruth", lines: [], said: "Hello", suspicion: 0, worn: [], smalltalk: [] }, broken)).rejects.toThrow("Which guest"); expect(idOf(READY_GUESTS[0]!)).toBe("guest"); });
});
