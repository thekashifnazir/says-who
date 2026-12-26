/**
 * How many wrong names would one more go have saved? No AI, only arithmetic, on the games in results/play.json.
 *
 * Run it with: node eval/falls.ts
 *
 * Everybody who said a wrong name gets a second guess. We don't know what they'd say, so it's a name picked blind from the ordinary
 * ones that fit every clue on their notepad, and isn't the one they've just tried. "blind" ignores the clues. "sharp" is somebody
 * who always gets it if three names or fewer fit. Real people don't have the list, and they do have hunches, so it's a rough guess.
 */
import { readFileSync } from "node:fs";
import { noteOf } from "../shared/clues.ts";
import type { PersonId } from "../shared/game.ts";
import { sameName } from "../shared/names.ts";
import { ORDER, PEOPLE } from "../shared/people.ts";
import { NAMES_TO_LISTEN_FOR } from "../src/ears.ts";

type Game = { kind: string; person: PersonId; name: string; clues: string[]; called: string | null; how: string };
const { transcripts } = JSON.parse(readFileSync(new URL("./results/play.json", import.meta.url), "utf8")) as { transcripts: Game[] };
const ALL = [...new Set([...NAMES_TO_LISTEN_FOR, ...ORDER.flatMap((id) => PEOPLE[id].names)])];
const wrong = transcripts.filter((g) => g.how === "wrong"), right = transcripts.filter((g) => g.how === "right").length;
/** A rhyme's only known for our own names, and a few have changed since, so for the rest it can't rule them out. */
const RHYMES = new Set(ORDER.flatMap((id) => PEOPLE[id].names.map((n) => noteOf("rhyme", n, id))));
const fits = (name: string, clue: string, person: PersonId) => (clue.startsWith("Sounds") ? !RHYMES.has(clue) || !(name in PEOPLE[person].sounds) || noteOf("rhyme", name, person) === clue : clue.startsWith("Starts") ? name.toLowerCase().startsWith(clue.slice(12).toLowerCase()) : ["letter", "count", "last", "vowels", "beats"].some((c) => noteOf(c as "count", name, person) === clue));
let fair = 0, blind = 0, sharp = 0, near = 0;
for (const { person, name, clues, called } of wrong) {
  const left = ALL.filter((n) => !sameName(n, called ?? "") && clues.every((c) => fits(n, c, person))), n = left.length;
  if (!left.includes(name)) { console.log(`${name} doesn't fit ${clues.join(", ")}`); continue; }
  fair += 1 / n; blind += 1 / (ALL.length - 1); if (n <= 3) { sharp++; near++; } else sharp += 1 / n;
  console.log(`${name.padEnd(10)} said ${(called ?? "").padEnd(12)} ${String(n).padStart(3)} still fit  ${clues.join(", ")}`);
}
const share = (n: number) => `${n.toFixed(1)} of ${wrong.length} (${Math.round((n / wrong.length) * 100)}%)`;
console.log(`\nWrong first names: ${wrong.length} of ${transcripts.length} games, and ${right} right.\nSaved, picking blind from what fits: ${share(fair)}\nSaved, ignoring the clues: ${share(blind)}\nSaved, if three or fewer is always enough: ${share(sharp)}\nWins would go from ${right} to about ${Math.round(right + fair)} to ${Math.round(right + sharp)} of ${transcripts.length}.`);
