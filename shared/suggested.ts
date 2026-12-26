/**
 * The questions the game suggests itself: the parcel, his number, his cards, the mug, the badge and the coach.
 * They always work, so code answers them, never the AI. A line is an answer and a remark, so there are dozens for each.
 * What comes out first, and whether he stops himself halfway, both change from game to game.
 */
import type { Line, Who } from "./game.ts";
import type { Clue, Form, Trick } from "./ready.ts";
import { ASTRAY, BLUNT, mainProp, propsIn } from "./tricks.ts";
import { idOf, type Caller } from "./who.ts";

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

/** Everything the hints on the screen point at. A question about one of these that's after his name always earns something. */
export const HINTED = new Set<Trick>(["label", "mug", "tag", "phone", "card", "form", "call", "others", "order"]);
/** "Who's it to?" and "whose name's on it?" It's whatever they were just talking about. */
const ITS = /\bwho('?s| is) (it|that|this) (to|for)\b|\b(who|how)('?s| is) (it|that|this) addressed\b|\bwho('?s| is) (it|that) (made )?out to\b|\bwhose name\b|\bwhat name('?s| is)\b/i;
const ITS_WORDS = /\bwhat does (it|that) say\b|\bwhat('?s| is) (written |printed )?on it\b|\bread it (out|to me)\b/i;
/** "Where's your name written down?" is asking to be shown. */
const WHERE = /\bwhere('?s| is|'d) (your name|(can|would|do) i (find|see|read) your name)\b|\bwhere (can|could|would|do) i (find|see|read) your name\b|\byour name (written |printed )?(down |on )?(anywhere|somewhere|anything|something)\b/i;
export function shown(said: string, lines: Line[], used: Trick[]): { thing: Suggested; where: boolean } | null {
  if (mainProp(said) || BLUNT.test(said) || /\bmy name\b/i.test(said)) return null;
  if (WHERE.test(said)) return { thing: (["label", "mug", "tag"] as const).find((t) => !used.includes(t)) ?? "card", where: true };
  if (!ITS.test(said) && !ITS_WORDS.test(said)) return null;
  const last = lines.slice(-2).map((l) => l.text).join(" ");
  const about = propsIn(last).find((t): t is "label" | "mug" | "tag" | "card" => t === "label" || t === "mug" || t === "tag" || t === "card");
  return about ? { thing: about, where: false } : ITS.test(said) ? { thing: "label", where: false } : null;
}
const PLACE: Record<Suggested, string> = { label: "parcel", mug: "mug", tag: "badge", card: "cards", phone: "phone", call: "team list" };
export const pointsAt = (thing: Suggested) => `Here, on my ${PLACE[thing]}.`;

/** Which of them this is, if any. Only the last thing they asked counts, not something they mentioned on the way. */
export function suggested(whole: string): Suggested | null {
  const parts = whole.split(/(?<=[.?!])\s+/), asks = parts.findLast((p) => p.endsWith("?") || /\b(read|what|how|who)\b/i.test(p));
  if (!asks) return null;
  const said = mainProp(asks) || !CARRIES_ON.test(asks) ? asks : whole, prop = mainProp(said);
  if (!prop || BLUNT.test(said) || ASTRAY.test(said)) return null;
  switch (prop) {
    case "label": if (!/\b(parcel|package)|\b(the|that|your|this) label\b/i.test(said) || /\b(should|shall|do|can) i\b/i.test(said)) return null;
    if (/\b(bag|coat|jacket|tin|jar|bottle|box|towel|dish|jumper)\b/i.test(whole) && !/\b(parcel|package)/i.test(whole)) return null; // it's the label on something else
    // falls through
    case "mug": return READS.test(said) && !OTHERWISE.test(said) ? prop : null;
    case "tag": return /\bbadge/i.test(said) && READS.test(said) && !OTHERWISE.test(said) ? prop : null;
    case "phone": return /\b(save|saved|put|store|add|list|file|enter)\b/i.test(said) && /\b(what|how|who|name|as|under)\b/i.test(said) && !/\bmy number\b/i.test(said) ? prop : null;
    case "card": return /\b(sign|write|put|end|finish)\b/i.test(said) && /\byou(r|'d)?\b/i.test(said) && /\b(how|what)\b/i.test(said) && !/\b(could|can|will) you\b/i.test(said) ? prop : null;
    case "call": return /\b(coach|football|match|pitch|offside|goal|score|crowd|sideline|touchline|trainer)\b/i.test(said) && /\b(shout|yell|chant|scream|call|say|bellow)/i.test(said) && /\b(what|how)\b/i.test(said) && !/\b(do|did|would) you (\w+ )?(shout|yell|scream|say)\b/i.test(said) ? prop : null;
    default: return null;
  }
}

const ANSWERS: Record<Suggested, Record<Told, string[]>> = {
  label: {
    letter: ["Just my initial, a big {letter}.", "It says {letter}, and then my address.", "There's a {letter} on the front, and that's all."],
    count: ["It's got my full name on. All {count} letters.", "My name. It's {count} letters, in felt tip.", "It says my whole name, which is {count} letters."],
    rhyme: ["It's got my name on. It sounds a bit like '{rhyme}'.", "My name, and that sounds a bit like '{rhyme}'.", "It says my name, which sounds a bit like '{rhyme}'."],
    last: ["The tape's over most of it, but my name ends with a {last}.", "It's had some rain on it. You can see my name ends with a {last}.", "The stamp's in the way, but my name ends with a {last}."],
    vowels: ["It's my name. There are {vowels} in it.", "The ink's run, but you can still count {vowels} in my name.", "It says my name. That's got {vowels} in it."],
  },
  mug: {
    letter: ["It's got a big {letter} on it.", "Just a {letter}, for my initial.", "There's a {letter} on the side. That's me."],
    count: ["It's got my whole name on. All {count} letters.", "My name. It's {count} letters, just under the rim.", "It says my name, which is {count} letters."],
    rhyme: ["It's got my name on. It sounds a bit like '{rhyme}'.", "It says my name, which sounds a bit like '{rhyme}'.", "My name, and that sounds a bit like '{rhyme}'."],
    last: ["My hand's in the way, but my name ends with a {last}.", "The front's worn off. You can see my name ends with a {last}.", "It's my name, and it ends with a {last}, just by the handle."],
    vowels: ["It's got my name on. There are {vowels} in it.", "My name, in curly writing. You can count {vowels}.", "It says my name. That's got {vowels} in it."],
  },
  tag: {
    letter: ["It's got a {letter} on it.", "Just my initial, a big {letter}.", "It says {letter}, and then the logo."],
    count: ["It's got my full name on, all {count} letters.", "My name. It's {count} letters, in capitals.", "It says my name, which is {count} letters."],
    rhyme: ["It's got my name on. It sounds a bit like '{rhyme}'.", "It says my name, which sounds a bit like '{rhyme}'.", "My name, and that sounds a bit like '{rhyme}'."],
    last: ["The start's rubbed off, but my name ends with a {last}.", "It's a bit scratched. You can see my name ends with a {last}.", "It's my name, and it ends with a {last}, right by the pin."],
    vowels: ["It's got my name on. There are {vowels} in it.", "My name, very small. You can count {vowels}.", "It says my name. That's got {vowels} in it."],
  },
  phone: {
    letter: ["Just put {letter}.", "Put me under {letter}.", "{letter} will do."],
    count: ["Put my full name. It's only {count} letters.", "My name will do. It's {count} letters, so it won't take long.", "Put my whole name, all {count} letters."],
    rhyme: ["Put my name. It sounds a bit like '{rhyme}', if that helps.", "Put my name in. Say it out loud and it sounds a bit like '{rhyme}'.", "Under my name. It sounds a bit like '{rhyme}'."],
    last: ["Put my full name, right to the end. It ends with a {last}.", "Put my name in. It ends with a {last}, so don't stop early.", "Under my name. It ends with a {last}."],
    vowels: ["Put my name. It's got {vowels} in it, so take your time.", "My full name. There are {vowels} to get through.", "Under my name. It's got {vowels} in it."],
  },
  card: {
    letter: ["I always put a big {letter}, and a squiggle.", "Just a {letter}, with a line under it.", "I sign it {letter}, very fast."],
    count: ["I put my whole name, all {count} letters.", "My full name. It's {count} letters, so there's still room for a robin.", "With my name. It's {count} letters, all joined up."],
    rhyme: ["I put my name. It sounds a bit like '{rhyme}'.", "I put my name, and that sounds a bit like '{rhyme}'.", "Just my name, which sounds a bit like '{rhyme}'."],
    last: ["It's mostly squiggle, but my name ends with a very clear {last}.", "I put my name. It ends with a {last}, with a big tail.", "With my name. It ends with a {last}, and then I run out of card."],
    vowels: ["I put my name. It's got {vowels} in it, all nicely rounded.", "My full name. There are {vowels}, and I take my time over them.", "With my name. It's got {vowels} in it."],
  },
  call: {
    letter: ["Just my initial, a big {letter}.", "Only the letter {letter}. There's never time for the rest.", "A very long {letter}, and then a whistle."],
    count: ["My whole name, all {count} letters of it.", "My name. It's {count} letters, and you can hear every one.", "Just my name. It's only {count} letters, so it's soon over."],
    rhyme: ["My name. It sounds a bit like '{rhyme}' when it's shouted.", "My name, over and over. It sounds a bit like '{rhyme}' from the far end.", "Just my name. It sounds a bit like '{rhyme}'."],
    last: ["My name, but I only catch the end. It ends with a {last}.", "The wind takes most of it. My name ends with a {last}.", "Just my name. It ends with a {last}, and then a whistle."],
    vowels: ["My name. It's got {vowels} in it, and they really stretch them.", "My name. There are {vowels}, and that's where the shouting goes.", "Just my name. It's got {vowels} in it."],
  },
};

const REMARKS: Record<Who, Record<Suggested, string[]>> = {
  neighbour: {
    label: ["There's only slippers in the parcel.", "The courier and I have been through a lot.", "I'm saving the parcel till I've had my tea.", "I've been carrying the parcel about all day."],
    mug: ["The mug was a present. From me.", "Nobody else is allowed to use that mug.", "It's my good mug. I've got another for paint.", "I've brought the good mug out specially."],
    tag: ["I left that job in 1998.", "I wear the badge in the garden, for the pigeons.", "I've still got the lanyard.", "They never asked for the badge back."],
    phone: ["That's what the milkman does.", "I ring quite early, mind.", "I only ring if it's about the bins.", "I do all the talking on the phone."],
    card: ["I do them all in August.", "The traffic cone gets a mention too.", "Nobody's ever sent one back.", "I've got a special pen for it."],
    call: ["I'm usually getting the oranges.", "I did score once. It was our own goal.", "It gets very peaceful in goal.", "I always wave back."],
  },
  gym: {
    label: ["There's only protein in the parcel.", "I carried the courier in as well.", "I did some reps with the parcel.", "The parcel's lighter than I'd hoped."],
    mug: ["There's soup in the mug.", "I've broken three of these mugs.", "I lift the mug with both arms.", "That mug's never had tea in it."],
    tag: ["I got the badge on a course.", "I wear the badge on the treadmill.", "I wear the badge upside down.", "The badge is on my good vest."],
    phone: ["I only text thumbs up.", "If it's just breathing, I'm on the treadmill.", "I'll probably ring you with my elbow.", "I answer after the set."],
    card: ["I draw a dumbbell as well.", "I press quite hard.", "I do ten, then I rest.", "It's mostly glitter after that."],
    call: ["Everybody looks round, not just me.", "That's usually when I drop something.", "I still look round every time.", "The whole car park hears it."],
  },
  boss: {
    label: ["I posted the parcel to myself, to be sure.", "I do enjoy signing for things.", "There's a ruler in the parcel. I'd been estimating.", "I shall be writing to them about the string."],
    mug: ["Nobody has ever borrowed that mug.", "I turn the mug to face people in meetings.", "I allow myself two a day.", "The mug has its own shelf."],
    tag: ["I polish the badge on Sundays.", "I've had the same badge for nineteen years.", "The badge is perfectly straight. I checked.", "Visitors tend to read it and stand up."],
    phone: ["I ring once. I consider that plenty.", "I shan't be calling socially.", "Your partner's ringtone for me is a siren.", "I leave very short messages."],
    card: ["I don't do kisses.", "At Christmas I stretch to 'Warm regards'.", "They go out on the first of November.", "I keep a list of who sends one back."],
    call: ["It was only rounders. I took it very seriously.", "I was already winning.", "I'd brought my own whistle.", "I've written to them about the offside rule."],
  },
  guest: {
    label: ["I've been carrying the parcel about since lunch.", "I ordered it in March, so I've forgotten what it is.", "I've shaken the parcel. It's either soup or a clock.", "The courier waved. I think we're friends now."],
    mug: ["I bought six of those mugs, so do say if you'd like one.", "It keeps the tea hot till about Thursday.", "I've dropped that mug twice, and it bounced.", "I take the mug everywhere. It's got its own seat belt."],
    tag: ["I've worn the badge to two weddings.", "The pin's gone, so it's mostly sticky tape.", "I forget I've got the badge on, and then I go swimming.", "Strangers say hello to me now, and I've had to buy more biscuits."],
    phone: ["I ring once, and then I worry.", "I do leave long messages.", "I hold the phone upside down, so shout.", "If it's after nine, I'll be whispering."],
    card: ["I do the envelope first, in case I run out of steam.", "I draw a robin. It takes me all evening.", "Then I carry on up the side.", "I've still got one from last year that I couldn't let go of."],
    call: ["Then I wave, and that's how I missed the ball.", "I'd usually stopped to talk to somebody.", "I was in defence, but I was very friendly about it.", "I've still got the bib."],
  },
};

/** What's on his mug and his parcel in the picture: "No. 2 Neighbour" on the front of one, and a big FRAGILE sticker on the other. */
const NOT_IN_VIEW = /\b(on the side|front|My hand's in the way)\b/;
/** So his name's somewhere you can't see. */
export const ROUND_THE_BACK = "It's round the back, where only I look.";

/** Every way this person might let that clue out. The gaps for the clue are still in. */
export const waysToSay = (person: Caller, ask: Suggested, clue: Told): string[] =>
  ANSWERS[ask][clue].filter((a) => person !== "neighbour" || !NOT_IN_VIEW.test(a)).flatMap((a) => REMARKS[idOf(person)][ask].map((r) => `${a} ${r}`));

/** For a place in a guest's own world, where we don't know what it looks like. Claude writes the remark, or it goes without one. */
const AT: Record<"label" | "call" | "sign", Record<Told, string[]>> = {
  label: {
    letter: ["Just my initial, a big {letter}.", "It's only got a {letter} on it."], count: ["It's got my full name on. All {count} letters.", "My name, all {count} letters of it."], rhyme: ["It's got my name on. It sounds a bit like '{rhyme}'.", "My name, and that sounds a bit like '{rhyme}'."],
    last: ["It's a bit worn, but my name ends with a {last}.", "It's my name, and it ends with a {last}."], vowels: ["It says my name. That's got {vowels} in it.", "It's got my name on. There are {vowels} in it."],
  },
  call: {
    letter: ["Just my initial, a very long {letter}.", "Only a {letter}. There's no time for the rest."], count: ["My whole name, all {count} letters of it.", "My name. It's only {count} letters, so it's soon over."], rhyme: ["My name. It sounds a bit like '{rhyme}' when it's shouted.", "Just my name. It sounds a bit like '{rhyme}'."],
    last: ["My name, but I only catch the end. It ends with a {last}.", "Just my name. It ends with a {last}, if you hang on for it."], vowels: ["My name. It's got {vowels} in it, and they really stretch them.", "Just my name. It's got {vowels} in it."],
  },
  sign: {
    letter: ["Just a {letter}, with a line under it.", "I put a big {letter}, and a squiggle."], count: ["I put my whole name, all {count} letters.", "With my full name. It's {count} letters, all joined up."], rhyme: ["I put my name. It sounds a bit like '{rhyme}'.", "Just my name, which sounds a bit like '{rhyme}'."],
    last: ["It's mostly squiggle, but my name ends with a very clear {last}.", "With my name. It ends with a {last}, with a big tail."], vowels: ["I put my name. It's got {vowels} in it.", "With my name. It's got {vowels} in it, all nicely rounded."],
  },
};
export const waysAt = (trick: keyof typeof AT, clue: Told): string[] => AT[trick][clue];

/** What tends to come out first today, so the same three questions don't go the same way twice. */
const HABITS: Told[][] = [
  ["letter", "last", "count", "rhyme", "vowels"], ["count", "letter", "last", "vowels", "rhyme"], ["rhyme", "letter", "count", "last", "vowels"],
  ["last", "letter", "count", "rhyme", "vowels"], ["vowels", "letter", "last", "count", "rhyme"], ["letter", "count", "last", "vowels", "rhyme"],
];
/** The boss parts with the least useful ones first, and only gives a rhyme if she's asked for it, or there's nothing else left. */
const GUARDED: Told[][] = [["count", "last", "letter", "vowels", "rhyme"], ["vowels", "last", "letter", "count", "rhyme"], ["last", "count", "letter", "vowels", "rhyme"], ["count", "vowels", "letter", "last", "rhyme"]];
export const habitToday = (game: number, person?: Caller): Told[] => (person === "boss" ? GUARDED[game % GUARDED.length]! : HABITS[game % HABITS.length]!);

/** In half of games he stops himself halfway through his name, and that's the third clue. */
export const stopsHimself = (game: number): boolean => (game >>> 7) % 2 === 0;

const STARTS: Record<Form, string[]> = {
  read: ["It says {start}...", "Well, it says {start}..."], sign: ["I just put {start}...", "I always write {start}..."], say: ["It's {start}...", "Hello! It's {start}..."],
  spell: ["It goes {start}...", "Well, it starts {start}..."], put: ["Just put {start}...", "Put me down as {start}..."], introduce: ["Just say it's {start}...", "Tell them it's {start}..."],
  others: ["It's always {start}...", "Well, it's {start}..."],
};
const STOPS: Record<Who, string[]> = {
  neighbour: ["sorry, van going past.", "ooh, hang on, is that rain?", "oh, look, a wagtail! Where was I?", "sorry, hiccups.", "hold on, my slipper's come off.", "sorry, I thought that was my phone.", "sorry, a sneeze. No, it's gone.", "ooh, there goes the milkman. What were we saying?", "wait, was that my gate?", "oh, your porch light's flickering. I'll fetch my ladder."],
  gym: ["sorry, cramp.", "hang on, shoelace.", "sorry, I forgot to breathe.", "ooh, is that a protein bar?", "hold on, my watch says I've got to stand up.", "sorry, dropped my chicken.", "one sec, I've got to stretch.", "sorry, big yawn. Leg day.", "whoa, nearly went over that mat.", "sorry, was that my car alarm?"],
  boss: ["excuse me, my phone. It's work. It's always work.", "one moment. Your doorbell's crooked.", "no. I think that's sufficient.", "excuse me, there's a draught.", "sorry, I've just seen your recycling.", "one moment, it's four o'clock. I have to note that down.", "I'm sorry, is that clock right?", "excuse me, somebody's parked badly.", "one moment. I've remembered an email.", "sorry, I believe that's my taxi. It isn't."],
  guest: ["sorry, my scarf's caught in my zip.", "ooh, was that an owl?", "hang on, I've got a stone in my shoe.", "sorry, I thought somebody waved.", "ooh, I've just remembered I left the oven on. No, I haven't.", "sorry, that was my stomach.", "hold on, I've lost a glove. It's on my hand.", "sorry, I've gone all shy.", "ooh, your doorbell's still going.", "sorry, big yawn. It's the walk."],
};
export const stopsShort = (person: Caller, form: Form): string[] => STOPS[idOf(person)].flatMap((s) => STARTS[form].map((l) => `${l} ${s}`));
