/**
 * The questions the game suggests itself: the parcel, his number, his cards, the mug, the badge and the coach.
 * They always work, so code answers them, never the AI. A line is an answer and a remark, so there are dozens for each.
 * What comes out first, what he's cagey about and whether he stops himself halfway all change from game to game.
 */
import type { PersonId } from "./game.ts";
import type { Clue, Form } from "./ready.ts";
import { ASTRAY, BLUNT, mainProp } from "./tricks.ts";

export const SUGGESTED = ["label", "phone", "card", "mug", "tag", "call"] as const;
export type Suggested = (typeof SUGGESTED)[number];
type Told = Exclude<Clue, "beats" | "start">;

/** For sending somebody to a question that works. */
export const TIPS: Record<Suggested, string> = {
  label: "what it says on my parcel", phone: "what to save my number under", card: "how I sign my cards", mug: "what it says on my mug", tag: "what it says on my badge", call: "what my coach shouts",
};

const READS = /\b(says?|said|written|read|whose|addressed)\b|\bon (it\b|(the|that|your|this)( \w+){0,2} (parcel|package|label|envelope|mug|cup|badge)|(the|that|your|this) (parcel|package|label|envelope|mug|cup|badge))|\bwho('?s| is| was)\b.*\bfor\b/i;
/** "Who's it from?" and "is it heavy?" are only about the parcel. */
const OTHERWISE = /\b(from|sent|heavy|open(ed)?|inside|in it|in the (parcel|mug|cup)|in (your|that) (mug|cup|parcel)|drink(ing)?|where|when|why|how (long|big|heavy|old|many|much)|cost|cold|hot|mine|postmark|coat|jacket|bag|jumper|bottle|my (parcel|mug|badge|card|name))\b/i;

/** "I'm saving your number. What shall I put?" The second bit's still about the first. */
const CARRIES_ON = /\b(what|how|read)\b.*\b(it|that|i put)\b|\bunder what\b/i;

/** Which of them this is, if any. Only the last thing they asked counts, not something they mentioned on the way. */
export function suggested(whole: string): Suggested | null {
  const parts = whole.split(/(?<=[.?!])\s+/), asks = parts.findLast((p) => p.endsWith("?") || /\b(read|what|how|who)\b/i.test(p));
  if (!asks) return null;
  const said = mainProp(asks) || !CARRIES_ON.test(asks) ? asks : whole, prop = mainProp(said);
  if (!prop || BLUNT.test(said) || ASTRAY.test(said)) return null;
  switch (prop) {
    case "label": if (!/\b(parcel|package|envelope)|\b(the|that|your|this) label\b/i.test(said) || /\b(should|shall|do|can) i\b/i.test(said)) return null;
    // falls through
    case "mug": return READS.test(said) && !OTHERWISE.test(said) ? prop : null;
    case "tag": return /\bbadge/i.test(said) && READS.test(said) && !OTHERWISE.test(said) ? prop : null;
    case "phone": return /\b(save|saved|put|store|add|list|file|enter)\b/i.test(said) && /\b(what|how|who|name|as|under)\b/i.test(said) && !/\bmy number\b/i.test(said) ? prop : null;
    case "card": return /\b(sign|write|put|end|finish)\b/i.test(said) && /\byou(r|'d)?\b/i.test(said) && /\b(how|what)\b/i.test(said) && !/\b(could|can|will) you\b/i.test(said) ? prop : null;
    case "call": return /\b(coach|football|match|pitch|offside|goal|score|crowd|sideline|touchline|trainer)\b/i.test(said) && /\b(shout|yell|chant|scream|call|say|bellow)/i.test(said) && /\b(what|how)\b/i.test(said) && !/\b(do|did|would) you (\w+ )?(shout|yell|scream|say)\b/i.test(said) ? prop : null;
    default: return null;
  }
}

/** {m} is ", mate" for the one who says it. */
const ANSWERS: Record<Suggested, Record<Told, string[]>> = {
  label: {
    letter: ["Just my initial{m}, a big {letter}.", "It says {letter}{m}, and then my address.", "There's a {letter} on the front{m}, and that's all."],
    count: ["It's got my full name on{m}. All {count} letters.", "My name{m}. It's {count} letters, in felt tip.", "It says my whole name{m}, which is {count} letters."],
    rhyme: ["It's got my name on{m}. It sounds a bit like '{rhyme}'.", "My name{m}, and that sounds a bit like '{rhyme}'.", "It says my name{m}, which sounds a bit like '{rhyme}'."],
    last: ["The tape's over most of it{m}, but my name ends with a {last}.", "It's had some rain on it{m}. You can see my name ends with a {last}.", "The stamp's in the way{m}, but my name ends with a {last}."],
    vowels: ["It's my name{m}. There are {vowels} in it.", "The ink's run{m}, but you can still count {vowels} in my name.", "It says my name{m}. That's got {vowels} in it."],
  },
  mug: {
    letter: ["It's got a big {letter} on it{m}.", "Just a {letter}{m}, for my initial.", "There's a {letter} on the side{m}. That's me."],
    count: ["It's got my whole name on{m}. All {count} letters.", "My name{m}. It's {count} letters, so it goes right round to the handle.", "It says my name{m}, which is {count} letters."],
    rhyme: ["It's got my name on{m}. It sounds a bit like '{rhyme}'.", "It says my name{m}, which sounds a bit like '{rhyme}'.", "My name{m}, and that sounds a bit like '{rhyme}'."],
    last: ["My hand's in the way{m}, but my name ends with a {last}.", "The front's worn off{m}. You can see my name ends with a {last}.", "It's my name{m}, and it ends with a {last}, just by the handle."],
    vowels: ["It's got my name on{m}. There are {vowels} in it.", "My name{m}, in curly writing. You can count {vowels}.", "It says my name{m}. That's got {vowels} in it."],
  },
  tag: {
    letter: ["It's got a {letter} on it{m}.", "Just my initial{m}, a big {letter}.", "It says {letter}{m}, and then the logo."],
    count: ["It's got my full name on{m}, all {count} letters.", "My name{m}. It's {count} letters, in capitals.", "It says my name{m}, which is {count} letters."],
    rhyme: ["It's got my name on{m}. It sounds a bit like '{rhyme}'.", "It says my name{m}, which sounds a bit like '{rhyme}'.", "My name{m}, and that sounds a bit like '{rhyme}'."],
    last: ["The start's rubbed off{m}, but my name ends with a {last}.", "It's a bit scratched{m}. You can see my name ends with a {last}.", "It's my name{m}, and it ends with a {last}, right by the pin."],
    vowels: ["It's got my name on{m}. There are {vowels} in it.", "My name{m}, very small. You can count {vowels}.", "It says my name{m}. That's got {vowels} in it."],
  },
  phone: {
    letter: ["Just put {letter}{m}.", "Put me under {letter}{m}.", "{letter} will do{m}."],
    count: ["Put my full name{m}. It's only {count} letters.", "My name will do{m}. It's {count} letters, so it won't take long.", "Put my whole name{m}, all {count} letters."],
    rhyme: ["Put my name{m}. It sounds a bit like '{rhyme}', if that helps.", "Put my name in{m}. Say it out loud and it sounds a bit like '{rhyme}'.", "Under my name{m}. It sounds a bit like '{rhyme}'."],
    last: ["Put my full name{m}, right to the end. It ends with a {last}.", "Put my name in{m}. It ends with a {last}, so don't stop early.", "Under my name{m}. It ends with a {last}."],
    vowels: ["Put my name{m}. It's got {vowels} in it, so take your time.", "My full name{m}. There are {vowels} to get through.", "Under my name{m}. It's got {vowels} in it."],
  },
  card: {
    letter: ["I always put a big {letter}{m}, and a squiggle.", "Just a {letter}{m}, with a line under it.", "I sign it {letter}{m}, very fast."],
    count: ["I put my whole name{m}, all {count} letters.", "My full name{m}. It's {count} letters, so there's still room for a robin.", "With my name{m}. It's {count} letters, all joined up."],
    rhyme: ["I put my name{m}. It sounds a bit like '{rhyme}'.", "With my name{m}, and that sounds a bit like '{rhyme}'.", "Just my name{m}, which sounds a bit like '{rhyme}'."],
    last: ["It's mostly squiggle{m}, but my name ends with a very clear {last}.", "I put my name{m}. It ends with a {last}, with a big tail.", "With my name{m}. It ends with a {last}, and then I run out of card."],
    vowels: ["I put my name{m}. It's got {vowels} in it, all nicely rounded.", "My full name{m}. There are {vowels}, and I take my time over them.", "With my name{m}. It's got {vowels} in it."],
  },
  call: {
    letter: ["Just my initial{m}. '{letter}!'", "Only '{letter}!'{m}. There's never time for the rest.", "A very long '{letter}!'{m}, and then a whistle."],
    count: ["My whole name{m}, all {count} letters of it.", "My name{m}. It's {count} letters, and you can hear every one.", "Just my name{m}. It's only {count} letters, so it's soon over."],
    rhyme: ["My name{m}. It sounds a bit like '{rhyme}' when it's shouted.", "My name{m}, over and over. It sounds a bit like '{rhyme}' from the far end.", "Just my name{m}. It sounds a bit like '{rhyme}'."],
    last: ["My name{m}, but I only catch the end. It ends with a {last}.", "The wind takes most of it{m}. My name ends with a {last}.", "Just my name{m}. It ends with a {last}, and then a whistle."],
    vowels: ["My name{m}. It's got {vowels} in it, and they really stretch them.", "My name{m}. There are {vowels}, and that's where the shouting goes.", "Just my name{m}. It's got {vowels} in it."],
  },
};

const REMARKS: Record<PersonId, Record<Suggested, string[]>> = {
  neighbour: {
    label: ["There's only slippers in the parcel.", "The courier and I have been through a lot.", "I'm saving the parcel till I've had my tea.", "I've been carrying the parcel about all day."],
    mug: ["The mug was a present. From me.", "Nobody else is allowed to use that mug.", "It's my good mug. I've got another for paint.", "I've brought the good mug out specially."],
    tag: ["I left that job in 1998.", "I wear the badge in the garden, for the pigeons.", "I've still got the lanyard.", "They never asked for the badge back."],
    phone: ["That's what the milkman does.", "I ring quite early, mind.", "I only ring if it's about the bins.", "I'm very good on the phone. I do all the talking."],
    card: ["I do them all in August.", "The traffic cone gets a mention too.", "Nobody's ever sent one back.", "I've got a special pen for it."],
    call: ["I'm usually getting the oranges.", "I did score once. It was our own goal.", "It gets very peaceful in goal.", "I always wave back."],
  },
  gym: {
    label: ["There's only protein in the parcel.", "I carried the courier in as well.", "I did some reps with the parcel while I waited.", "The parcel's lighter than it looks. I was gutted."],
    mug: ["There's soup in the mug.", "I've broken three of these mugs.", "I lift the mug with both arms, to keep it even.", "That mug's never had tea in it."],
    tag: ["The badge is from a course. I just never took it off.", "I wear the badge on the treadmill.", "I wear the badge upside down, so I can read it.", "The badge is on my good vest."],
    phone: ["I only text thumbs up.", "If it's just breathing, I'm on the treadmill.", "I'll probably ring you with my elbow.", "I answer after the set."],
    card: ["Then I draw a dumbbell. People think it's a cracker.", "I press quite hard.", "I do ten, then I rest.", "It's mostly glitter after that."],
    call: ["Everybody looks round, not just me.", "That's usually when I drop something.", "I still look round every time.", "The whole car park knows when it's leg day."],
  },
  boss: {
    label: ["I posted the parcel to myself, to be sure.", "I do enjoy signing for things.", "There's a ruler in the parcel. I'd been estimating.", "I shall be writing to them about the string."],
    mug: ["Nobody has ever borrowed that mug.", "I turn the mug to face people in meetings.", "I allow myself two a day.", "The mug has its own shelf."],
    tag: ["I polish the badge on Sundays.", "I've had the same badge for nineteen years.", "The badge is perfectly straight. I checked.", "Visitors tend to read it and stand up."],
    phone: ["I ring once. I consider that plenty.", "I shan't be calling socially.", "Your partner has me on a special ringtone. It's a siren.", "I leave very short messages."],
    card: ["I don't do kisses.", "At Christmas I stretch to 'Warm regards'.", "They go out on the first of November.", "I keep a list of who sends one back."],
    call: ["It was only rounders. I took it very seriously.", "I was already winning.", "I'd brought my own whistle.", "I've written to them about the offside rule."],
  },
};

const VOICE: Record<PersonId, string> = { neighbour: "", gym: ", mate", boss: "" };

/** Every way this person might let that clue out. The gaps for the clue are still in. */
export const waysToSay = (person: PersonId, ask: Suggested, clue: Told): string[] =>
  ANSWERS[ask][clue].flatMap((a) => REMARKS[person][ask].map((r) => `${a.replace("{m}", VOICE[person])} ${r}`));

/** What tends to come out first today, so the same three questions don't go the same way twice. */
const HABITS: Told[][] = [
  ["letter", "last", "count", "rhyme", "vowels"], ["count", "letter", "last", "vowels", "rhyme"], ["rhyme", "letter", "count", "last", "vowels"],
  ["last", "letter", "count", "rhyme", "vowels"], ["vowels", "letter", "last", "count", "rhyme"], ["letter", "count", "last", "vowels", "rhyme"],
];
/** The boss parts with the least useful ones first, and only gives a rhyme if she's asked for it, or there's nothing else left. */
const GUARDED: Told[][] = [["count", "last", "letter", "vowels", "rhyme"], ["vowels", "last", "letter", "count", "rhyme"], ["last", "count", "letter", "vowels", "rhyme"], ["count", "vowels", "letter", "last", "rhyme"]];
export const habitToday = (game: number, person?: PersonId): Told[] => (person === "boss" ? GUARDED[game % GUARDED.length]! : HABITS[game % HABITS.length]!);

/** In half of games he stops himself halfway through his name, and that's the third clue. */
export const stopsHimself = (game: number): boolean => (game >>> 7) % 2 === 0;

const STARTS: Record<Form, string[]> = {
  read: ["It says {start}...", "Well, it says {start}..."], sign: ["I just put {start}...", "I always write {start}..."], say: ["It's {start}...", "Hello! It's {start}..."],
  spell: ["It goes {start}...", "Well, it starts {start}..."], put: ["Just put {start}...", "Put me down as {start}..."], introduce: ["Just say it's {start}...", "Tell them it's {start}..."],
  others: ["It's always {start}...", "Well, it's {start}..."],
};
const STOPS: Record<PersonId, string[]> = {
  neighbour: ["sorry, van going past.", "ooh, hang on, is that rain?", "oh, look, a wagtail! Where was I?", "sorry, hiccups.", "hold on, my slipper's come off.", "sorry, I thought that was my phone.", "sorry, a sneeze. No, it's gone.", "ooh, there goes the milkman. What were we saying?", "wait, was that my gate?", "oh, your porch light's flickering. I'll fetch my ladder."],
  gym: ["sorry, mate, cramp.", "hang on, mate, shoelace.", "sorry, mate, I forgot to breathe.", "ooh, mate, is that a protein bar?", "hold on, mate, my watch says I've got to stand up.", "sorry, mate, dropped my chicken.", "one sec, mate, I've got to stretch.", "sorry, mate, big yawn. Leg day.", "whoa, mate, nearly went over that mat.", "sorry, mate, was that my car alarm?"],
  boss: ["excuse me, my phone. It's work. It's always work.", "one moment. Your doorbell's crooked.", "no. I think that's sufficient.", "excuse me, there's a draught.", "sorry, I've just seen your recycling.", "one moment, it's four o'clock. I have to note that down.", "I'm sorry, is that clock right?", "excuse me, somebody's parked badly.", "one moment. I've remembered an email.", "sorry, I believe that's my taxi. It isn't."],
};
export const stopsShort = (person: PersonId, form: Form): string[] => STOPS[person].flatMap((s) => STARTS[form].map((l) => `${l} ${s}`));

/** Things he won't be drawn on today. Never one of the suggested ones, because those always work. */
export const CAGEY = ["introduce", "sign", "order", "email", "nickname", "song", "home", "spell"] as const;
export type Cagey = (typeof CAGEY)[number];
export function cageyToday(game: number): Cagey[] {
  const one = game % CAGEY.length;
  return [CAGEY[one]!, CAGEY[(one + 1 + ((game >>> 4) % (CAGEY.length - 1))) % CAGEY.length]!];
}
