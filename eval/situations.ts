/**
 * Thirty things a player might say at a door, written before anything was run, and which of the street's notes should come up.
 * Eight use the note's own word. Eighteen only mean the same thing. For four, nothing fits, and the right answer is nothing.
 */
import type { Fact } from "../shared/gossip.ts";
import type { Who } from "../shared/game.ts";

const f = (from: Who, kind: Fact["kind"], what: string): Fact<Who> => ({ from, kind, what });
export const STREETS: Record<"a" | "b" | "c", Fact<Who>[]> = {
  a: [f("neighbour", "trick", "label"), f("gym", "has", "cat"), f("neighbour", "trip", "Leeds"), f("guest", "hates", "sprouts"), f("gym", "excuse", "raffle"), f("guest", "loves", "chess"), f("neighbour", "has", "allotment"), f("gym", "hates", "the cold"), f("guest", "loves", "karaoke")],
  b: [f("gym", "trick", "mug"), f("neighbour", "has", "piano"), f("guest", "trip", "the seaside"), f("gym", "loves", "cheese"), f("neighbour", "excuse", "quiz"), f("guest", "hates", "spiders"), f("neighbour", "has", "caravan"), f("gym", "hates", "mornings"), f("neighbour", "called", "Barbara")],
  c: [f("neighbour", "trick", "phone"), f("gym", "has", "chickens"), f("guest", "trip", "Paris"), f("neighbour", "hates", "heights"), f("gym", "loves", "knitting"), f("guest", "excuse", "birthday card"), f("neighbour", "has", "air fryer"), f("gym", "hates", "washing up"), f("guest", "loves", "football")],
};
export type Situation = { street: keyof typeof STREETS; said: string; /** Its `what`, or null if nothing fits. */ want: string | null; how: "same word" | "same meaning" | "nothing fits" };
const s = (street: Situation["street"], how: Situation["how"], said: string, want: string | null): Situation => ({ street, said, want, how });
export const SITUATIONS: Situation[] = [
  s("a", "same word", "Have you ever met a cat you didn't like?", "cat"), s("a", "same word", "Is there a raffle on tonight?", "raffle"), s("a", "same word", "Are you having sprouts this year?", "sprouts"),
  s("b", "same word", "Is there any cheese in that bag?", "cheese"), s("b", "same word", "Do you play the piano?", "piano"), s("b", "same word", "How did the quiz go?", "quiz"),
  s("c", "same word", "Did you see the football?", "football"), s("c", "same word", "Would you ever keep chickens?", "chickens"),
  s("a", "same meaning", "Something furry's been asleep on my coat again.", "cat"), s("a", "same meaning", "Did you get the train up north?", "Leeds"), s("a", "same meaning", "I'm dreading the vegetables on Christmas Day.", "sprouts"),
  s("a", "same meaning", "I've been digging up my potatoes.", "allotment"), s("a", "same meaning", "It's freezing out there, come in.", "the cold"), s("a", "same meaning", "Shall we have a sing-song?", "karaoke"), s("a", "same meaning", "What's printed on the sticker on your box?", "label"),
  s("b", "same meaning", "You look like you've got sand in your shoes.", "the seaside"), s("b", "same meaning", "There's a cobweb above your head.", "spiders"), s("b", "same meaning", "I could sleep till noon.", "mornings"), s("b", "same meaning", "We might go touring in the summer and sleep on a campsite.", "caravan"), s("b", "same meaning", "I'm awful, I always mix people up.", "Barbara"), s("b", "same meaning", "What's written on the cup you have your tea in?", "mug"),
  s("c", "same meaning", "Have you been up the Eiffel Tower?", "Paris"), s("c", "same meaning", "Could you hold the ladder while I do the lights?", "heights"), s("c", "same meaning", "That's a lovely woolly jumper. Did somebody make it?", "knitting"), s("c", "same meaning", "The sink's full of dirty plates.", "washing up"), s("c", "same meaning", "What should I save you under in my contacts?", "phone"),
  s("a", "nothing fits", "How long have you worked there?", null), s("b", "nothing fits", "What time does the bus come?", null), s("c", "nothing fits", "Is that a new coat?", null), s("c", "nothing fits", "What colour's your front door?", null),
];
