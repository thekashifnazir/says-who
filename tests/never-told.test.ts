import { expect, it } from "vitest";
import { answer, PROMPT, says, type Asked } from "../shared/brain.ts";
import type { Line } from "../shared/game.ts";
import { namesFor } from "../shared/guestnames.ts";
import { READY_GUESTS } from "../shared/readyguests.ts";

// The claim on the front of the README: whatever happens at the door, his name's never in what the AI's sent.
const ASKS = (name: string) => ["What does it say on your parcel?", "What does your coach shout?", `Is it ${name}?`, `Thanks, ${name}! Lovely to see you, ${name.toUpperCase()}.`, "What shall I save your number under?", `So ${name}'s your name?`, "How's your day been?", "What's your name?", "Did you see that story in the paper?"];

it("never sends the AI his name, even once the player's said it", async () => {
  let sent = 0;
  const told: string[] = []; // looked at afterwards, because the brain catches whatever's thrown in there
  for (const person of ["neighbour", "gym", "boss"] as const) for (const name of ["Keith", "Desmond", "Priya", "Bridget"]) for (const reply of ["Oh, it just says {name} on it, in red.", "It's a red sticker, very serious.", "nonsense that isn't JSON"]) {
    const lines: Line[] = [{ who: "them", mood: "warm", text: "Only me!" }];
    let suspicion = 0;
    for (const said of ASKS(name)) {
      const input = { person, name, said, lines: [...lines], suspicion, clues: [], worn: [], memories: [], paper: { text: "A goose got on the number nine bus." } } as unknown as Asked;
      const got = await answer(input, async (system, user) => {
        sent++;
        if (says(name, system) || user.toLowerCase().includes(name.toLowerCase())) told.push(`${person} ${name}: ${said}\n${user}`);
        return reply.startsWith("nonsense") ? reply : JSON.stringify({ kind: "trick", trick: "label", quality: 3, form: "plain", text: reply, other: reply });
      }, [50, 50]);
      lines.push({ who: "you", text: said } as Line, { who: "them", mood: got.mood, text: got.text });
      suspicion = Math.min(got.suspicion, 2);
    }
  }
  expect(told).toEqual([]);
  expect(sent).toBeGreaterThan(100);
});

it("never sends it for somebody made up either, and their own places are no way round it", async () => {
  const told: string[] = [];
  let sent = 0;
  for (const made of READY_GUESTS) for (const name of namesFor(made.they).filter((n) => !says(n, PROMPT)).slice(0, 5)) for (const reply of ["It just says {name} on it, in red.", "I polish it on Sundays.", "nonsense that isn't JSON"]) {
    const guest = { ...made, name }, lines: Line[] = [{ who: "them", mood: "warm", text: made.openers[0]! }];
    let suspicion = 0;
    for (const said of [`What does it say on ${made.places[0]!.place}?`, ...ASKS(name), `What do they shout at ${made.places[1]!.place}?`, `Who's ${name}?`]) {
      const got = await answer({ person: "guest", guest, name, said, lines: [...lines], suspicion, clues: [], worn: [], smalltalk: [] }, async (system, user) => {
        sent++;
        if (says(name, system) || user.toLowerCase().includes(name.toLowerCase())) told.push(`${made.title} ${name}: ${said}\n${user}`);
        return reply.startsWith("nonsense") ? reply : JSON.stringify({ kind: "trick", trick: "label", quality: 3, form: "read", text: reply, other: reply, one: reply, two: reply });
      }, [50, 50]);
      lines.push({ who: "you", text: said }, { who: "them", mood: got.mood, text: got.text });
      suspicion = Math.min(got.suspicion, 2);
    }
  }
  expect(told).toEqual([]);
  expect(sent).toBeGreaterThan(100);
});
