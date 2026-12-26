/** Something to take away: a way to remember this name next time, and one true thing about remembering any of them. */
import { ORDER, PEOPLE } from "./people.ts";

/** What's said after "Think of teeth." If nothing sounds like the name, it's the whole thing. */
const HOOKS: Record<string, string> = {
  Keith: "He’s got most of his.", Clive: "High five, Clive.", Trevor: "He’d like that.", Gordon: "A parking one.", Winston: "Up and down, never stops.", Desmond: "Think of a diamond on a desk. Nobody’s claimed it.", Vikram: "Always on time.",
  Stavros: "Think of stars. The rest is just os.", Omar: "He knows one song.", Derek: "He’s anything but.", Leroy: "You can hear it coming.", Mehmet: "Safety first.", Dougal: "Not before nine.", Colin: "Bless you.",
  Kofi: "It sticks.", Jamal: "Long, calm, a few ducks.", Dylan: "With a lovely smile.", Marcus: "Think of a mark on the carpet. It won’t come out.", Callum: "Think of a column. He’s holding the roof up.", Rhys: "Half price in January.", Connor: "It’s all yours.",
  Diego: "Think of Lego. Then mind your feet.", Wayne: "Everything goes down well.", Danny: "He saw you coming.", Femi: "With a garden.", Tyrone: "He can’t hear you either.", Gareth: "One of his five a day.", Bruno: "Well, you do now.",
  Margaret: "She always hits hers.", Deborah: "Stripes, and strong opinions.", Helen: "Tap it to check.", Sunita: "You won’t outrun her.", Monique: "Priceless.", Bridget: "Don’t, she’ll notice.", Philippa: "Best before nine.",
  Carmen: "What’ll you have?", Beatrice: "Think of beetroot. Close enough, and it never washes out.", Siobhan: "Say shiv, then yawn.", Geraldine: "Shake well.", Leila: "All aboard.", Parveen: "Runs like one.", Thandi: "She’s always got a pen.", Soraya: "Fresh, and tricky to spell.",
};
const SOUNDS: Record<string, string | null> = Object.assign({}, ...ORDER.map((id) => PEOPLE[id].sounds));

/** "Think of teeth. He’s got most of his." */
export function hookFor(name: string): string | null {
  const hook = HOOKS[name], like = SOUNDS[name];
  return hook ? (like ? `Think of ${/^(teeth|toffee|clever|generic|handy|canny|five|honour|pollen|corduroy|you know)$/.test(like) ? like : `${/^[aeiou]/.test(like) ? "an" : "a"} ${like}`}. ${hook}` : hook) : null;
}

/**
 * Only ones that stand up, each with where it's from. A picture in your head isn't here: at a real party it did no better than
 * just trying, which is why the line above is only there to be daft. "Say it back straight away" isn't either, for want of a test on names.
 */
export const TIPS = [
  // Morris, Fritz, Jackson, Nichol & Roberts (2005), Applied Cognitive Psychology 19, 779-798. eprints.lancs.ac.uk/id/eprint/3609
  "Test yourself on it a minute later, and again later on. At a real party, people who did that remembered half as many names again.",
  "Dig it out of your own head. In tests, that worked far better than being told the name again.",
  "Give the name a meaning, any meaning. In tests, that at least doubled how many people remembered.",
  // Morris & Fritz (2000), Journal of Experimental Psychology: Applied 6, 124-129. eprints.lancs.ac.uk/id/eprint/18865
  "Meeting a whole group? Go round, and each say everybody’s name so far. In one study it was still helping eleven months later.",
  // MacLeod, Gopie, Hourihan, Neary & Ozubko (2010), JEP: Learning, Memory, and Cognition 36, 671-685.
  "Say it out loud. In tests, words people said stuck better than words they only read.",
  // Brenner (1973), Journal of Verbal Learning and Verbal Behavior 12, 320-323.
  "Don’t rehearse your hello. People remember least of what’s said just before it’s their turn to speak.",
  // McWeeny, Young, Hay & Ellis (1987), British Journal of Psychology 78, 143-149; Cohen (1990), the same journal, 81, 287-297.
  "It isn’t only you. It’s easier to remember that a man’s a baker than that he’s called Baker.",
] as const;
