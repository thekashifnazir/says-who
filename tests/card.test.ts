import { expect, it } from "vitest";
import { layout, parts, ROOM, type Measure } from "../src/card";
import { NAMES_TO_LISTEN_FOR } from "../src/ears";
import { beats, score } from "../src/mumble";
import { PEOPLE, ORDER } from "../shared/people";
import type { Ending } from "../shared/game";

// Wider than the real letters, so if it fits here it fits.
const measure: Measure = (text, size, thick) => text.length * size * (thick > 600 ? 0.58 : 0.52);
const card = (message: string, how: Ending = "right", name = "Keith", called: string | null = null) => ({ message, how, name, called });

function check(c: ReturnType<typeof card>) {
  const words = layout(c, measure);
  for (const w of words) {
    expect(w.x).toBeGreaterThanOrEqual(ROOM.left - 1);
    expect(w.x + w.wide).toBeLessThanOrEqual(ROOM.right + w.size); // a comma may hang over the edge
    expect(w.y - w.size * 0.8).toBeGreaterThanOrEqual(ROOM.top - 1);
    expect(w.y + w.size * 0.24).toBeLessThanOrEqual(ROOM.bottom + 1);
  }
  words.forEach((a, i) => { for (const b of words.slice(i + 1)) {
    const apart = a.x + a.wide <= b.x + 0.5 || b.x + b.wide <= a.x + 0.5 || a.y <= b.y - b.size * 0.8 || b.y <= a.y - a.size * 0.8;
    expect(apart, `${a.text} is on top of ${b.text}`).toBe(true);
  } });
  return words;
}

it("signs it big, and crosses out only the wrong name", () => {
  expect(parts(card("Keep the ladder. Love from Keith"))).toEqual({ message: "Keep the ladder.", signature: "Love from Keith", note: "", pause: "", asked: "", under: "" });
  const words = check(card("I'd like my ladder back. Love from Kevin, apparently", "wrong", "Keith", "Kevin"));
  expect(words.filter((w) => w.crossed).map((w) => w.text)).toEqual(["Kevin"]);
  expect(words.at(-1)).toMatchObject({ text: "It’s Keith.", part: "note" });
  expect(check(card("Hi. Love from Keith")).some((w) => w.crossed)).toBe(false);
});

it("copes when the message forgets to sign off", () => {
  expect(parts(card("Hello.")).signature).toBe("Love from Keith");
  expect(parts(card("Hello.", "wrong", "Keith", "Kevin")).signature).toBe("Love from Kevin, apparently");
});

it("fits every card everybody can send, with their longest names", () => {
  for (const id of ORDER) for (const how of ["right", "wrong", "caught", "silent"] as const) for (const message of PEOPLE[id].cards[how]) for (const name of PEOPLE[id].names) {
    const called = how === "right" ? name : how === "wrong" ? "Bartholomew-Christopherson".slice(0, 24) : null;
    check(card(message.replaceAll("{name}", name).replaceAll("{called}", called ?? ""), how, name, called));
  }
});

it("has room for the message, the right name, the pause and what they asked, all at once, whichever front it's on", () => {
  for (const id of ORDER) for (const how of ["right", "wrong", "silent"] as const) for (const message of PEOPLE[id].cards[how]) for (const name of PEOPLE[id].names) {
    const called = how === "wrong" ? "Bartholomew" : how === "right" ? name : null;
    const words = check({ ...card(message.replaceAll("{name}", name).replaceAll("{called}", called ?? ""), how, name, called), pause: 9, person: id, asked: "If I got you a tattoo of yourself, what would it say underneath, then?" } as ReturnType<typeof card>);
    expect(words.at(-1)!.part).toBe("under");
    expect(words.map((w) => w.text).join(" ")).toContain("After a 9 second pause.");
    expect(Math.min(...words.map((w) => w.size)), message).toBeGreaterThan(24); // still big enough to read on a phone
  }
});

it("fits very long and very silly ones", () => {
  check(card(`${"I have been your neighbour for six years and here we are again. ".repeat(8)}Love from Geraldine`, "right", "Geraldine"));
  check(card(`${"W".repeat(200)}. Love from ${"a".repeat(90)}, apparently`, "wrong", "Siobhan", "a".repeat(90)));
  check(card("Love from Kevin Smith Jones, apparently", "wrong", "Al", "Kevin Smith Jones"));
});

it("listens out for every name anybody could have", () => {
  for (const id of ORDER) for (const name of PEOPLE[id].names) expect(NAMES_TO_LISTEN_FOR).toContain(name);
});

it("mumbles in time with the words", () => {
  const plain = "Well I had it on the shed for years, and then the wind came.";
  expect(score(plain, "neighbour", "warm").seconds).toBeGreaterThan(2.5);
  expect(score(plain, "neighbour", "warm").seconds).toBeLessThan(5);
  expect(score(`${plain} `.repeat(6), "boss", "hurt").seconds).toBeLessThan(9);
  expect(score("", "gym", "warm")).toEqual({ notes: [], seconds: 0 });
  expect(score("Hello there, neighbour", "gym", "warm")).toEqual(score("Hello there, neighbour", "gym", "warm"));
  expect(beats("Why?").at(-1)!.rises).toBe(true);
  expect(beats("the BIG one").map((b) => b.loud > 1.4)).toEqual([false, true, false]);
  const pitch = (who: "neighbour" | "gym" | "boss") => { const { notes } = score(plain, who, "warm"); return notes.reduce((a, n) => a + n.from, 0) / notes.length; };
  expect(pitch("gym")).toBeLessThan(pitch("neighbour"));
});
