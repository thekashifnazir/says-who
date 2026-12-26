import type { Mood } from "../shared/game";
import { realFor } from "../shared/real";
import { BLUNT, propsIn } from "../shared/tricks";

/**
 * How to play, cut down to what somebody sat next to a new player had to tell them: what you're after, and how to talk. Three
 * questions, one of each kind that works, and then his name. (It was one question, and a real player still didn't know what to ask next.) Eyebrows, chatting and the rest are taught the first time they happen in a real round.
 * It's all written down here: no server, no clock and no AI, so it can't go wrong. The only thing that ever leaves the page is your
 * voice, on its way to being words. He's always Keith. His lines are recorded in public/learn, by id, so change the words and that one needs recording again.
 */
export const LINES = {
  hello: { text: "Only me! Don't mind the parcel. I've grown attached to it.", mood: "warm", tag: "warmly" },
  blunt: { text: "Ha! Six years next door and you ask me that. You are funny.", mood: "suspicious", tag: "suspicious" },
  parcel: { text: "It just says K. The rest's under the tape.", mood: "proud", tag: "proudly" },
  coach: { text: "My name! It sounds a bit like 'teeth' when it's loud.", mood: "proud", tag: "suspicious" },
  wifi: { text: "It's named after me, so it ends with an H. Nobody can ever connect.", mood: "proud", tag: "proudly" },
  eh: { text: "Sorry, I was admiring your doormat. What was that?", mood: "puzzled", tag: "puzzled" },
  "not-dave": { text: "It's... not Dave.", mood: "hurt", tag: "hurt, very still" },
  "not-kevin": { text: "It's... not Kevin.", mood: "hurt", tag: "hurt, very still" },
  "not-kenneth": { text: "It's... not Kenneth.", mood: "hurt", tag: "hurt, very still" },
  keith: { text: "Keith! That's me! You remembered! I'm telling the gnome.", mood: "delighted", tag: "delighted" },
} as const satisfies Record<string, { text: string; mood: Mood; tag: string }>;
export type LineId = keyof typeof LINES;

export type Step = "door" | "ask" | "clue" | "guess" | "right";
export type Name = "Keith" | Wrong;
/** Dave's there to be tapped. The other two are what people say when all they know is K. */
export type Wrong = "Dave" | "Kevin" | "Kenneth";
/** The sorts of question that work: something it's written on, somebody who'd shout it, and something named after him. We suggest them in that order. */
export type Way = "parcel" | "coach" | "wifi";
export const WAYS = ["parcel", "coach", "wifi"] as const satisfies readonly Way[];
const CLUE: Record<Way, string> = { parcel: "Starts with K", coach: "Sounds a bit like teeth", wifi: "Ends with H" };
export const EXAMPLES: Record<Way, string> = { parcel: "What’s on that parcel?", coach: "What does your coach shout?", wifi: "What’s your wifi called?" };
export const NAMES = ["Keith", "Dave"] as const satisfies readonly Name[];

export type Lesson = {
  step: Step; eyebrows: number; /** What you've asked about, latest last. */ asked: Way[]; /** Names you've tried. */ tried: Wrong[];
  /** You asked him straight out, and he's not over it. */ blunt?: true; /** What you said wasn't what he needed. */ missed?: true; /** What to say instead of the usual. */ nudge?: string;
};
export const BEGIN: Lesson = { step: "door", eyebrows: 0, asked: [], tried: [] };

/** How far up the path your partner is. */
export const PARTNER: Record<Step, number> = { door: 0.42, ask: 0.5, clue: 0.66, guess: 1, right: 1 };
export const cluesOf = ({ asked }: Lesson) => asked.map((w) => CLUE[w]);
/** What you're after, and then why. Big, and before there's anything to press. */
export const AIM = "Find out your neighbour’s name, without asking directly.", WHY = "You’ve forgotten it, and your partner’s coming to meet him.";
/** The next kind of question, and what's clever about it. */
export const nextWay = ({ asked }: Lesson): Way => WAYS.find((w) => !asked.includes(w)) ?? "parcel";
const KIND: Record<Way, string> = { parcel: "Ask about something with his name on.", coach: "Ask who shouts his name.", wifi: "Ask about something named after him." };
/** The one line of words there is: what to do now. */
export function tipOf(now: Lesson): string {
  const { step, asked, tried, blunt, nudge } = now;
  if (nudge) return nudge;
  switch (step) {
    case "door": return AIM;
    case "ask": return blunt ? `Too direct! That’s a strike. ${KIND[nextWay(now)]}` : asked.length ? `${asked.length === 1 ? "A clue!" : "Another!"} ${KIND[nextWay(now)]}` : "Hold the button and talk to him, or tap a question.";
    case "clue": return "K, teeth, H… it’s Keith! Press “I know his name!”";
    case "guess": return tried.length ? `Not him! Starts with K, sounds like teeth. Try again.` : "Hold the button and say his name.";
    case "right": return "New name, two minutes. Three strikes and the door shuts.";
  }
}
/** For anybody who gets it first time, because it's the best bit. */
export const AND_IF = "But if you’d said Kevin…", GUNGE = "Wrong name? Gunge!", YES = "Yes! It’s Keith!";

/** On to the next bit, by its one button. */
export const press = (now: Lesson): Lesson => (now.step === "door" ? { ...now, step: "ask" } : now.step === "clue" ? { ...now, step: "guess", nudge: undefined } : now);
/** A question that works. */
export const ask = (now: Lesson, way: Way): Lesson => (now.step !== "ask" || now.asked.includes(way) ? now : { step: now.asked.length + 1 < WAYS.length ? "ask" : "clue", eyebrows: now.eyebrows, asked: [...now.asked, way], tried: [] });
export const guessName = (now: Lesson, name: Name): Lesson => (now.step !== "guess" ? now : name === "Keith" ? { ...now, step: "right", nudge: undefined } : { ...now, nudge: undefined, tried: [...now.tried.filter((n) => n !== name), name] });

/** Near enough's good enough: they're talking to a phone, for the first time. */
const WRITTEN = /\b(parcel|package|pack(ing|et)|box|post(ed|age|man|ie)?|deliver\w*|labels?|address\w*|envelope|letters?|mug|cup|badge|tag|writ(e|ten|ing)|wrote|print(ed)?|says?|said|read(s|ing)?)\b/i;
const SHOUTED = /\b(coach|shout\w*|yell\w*|scream\w*|holler\w*|chant\w*|call(s|ed|ing)?|football|footie|match|pitch|offside|referee|manager|team|teammates|bin ?men|mum|barista|coffee)\b/i;
const NAMED = /\b(wi-?fi|router|hotspot|network|named after|dog|cat|boat|house)\b/i;
const onSomething = (words: string) => WRITTEN.test(words) || propsIn(words).some((p) => p === "label" || p === "mug" || p === "tag");
const SOUNDS: [RegExp, Name][] = [[/\bkei?th\b|\bkeef\b|\bteeth\b/i, "Keith"], [/\bkev(in|an|yn)?\b/i, "Kevin"], [/\bken(neth|ny)?\b/i, "Kenneth"], [/\bdave|\bdavid/i, "Dave"]];

/** Where you can say it in your own words, as well as tap it. */
export const canTalk = (step: Step) => step === "ask" || step === "guess";
/** They said it themselves. Close enough counts, asking outright gets what it gets, and the next miss moves on anyway. */
export function hears(now: Lesson, said: string): Lesson {
  if (now.step === "guess") { const name = SOUNDS.find(([r]) => r.test(said))?.[1]; return name ? guessName(now, name) : { ...now, nudge: "Didn’t catch that. Say his name, or tap it." }; }
  if (now.step !== "ask") return now;
  const direct = BLUNT.test(said);
  // "What's the name on your parcel?" has the word in it, and it's exactly the idea.
  const way = direct ? null : NAMED.test(said) ? "wifi" : onSomething(said) ? "parcel" : SHOUTED.test(said) ? "coach" : null;
  if (way && !now.asked.includes(way)) return ask(now, way);
  // A good one, but not one he's got a line for here.
  if (way || (!direct && realFor(said.replace(/’/g, "'")))) return { ...now, missed: undefined, blunt: undefined, nudge: `Good question! Now try: “${EXAMPLES[nextWay(now)]}”` };
  if ((direct || /\byour (first |real |full )?name\b/i.test(said)) && !now.blunt) return { ...now, blunt: true, missed: undefined, nudge: undefined, eyebrows: 1 };
  if (now.missed || now.blunt) return ask({ ...now, missed: undefined }, nextWay(now));
  return { ...now, missed: true, nudge: `Nice try! Ask: “${EXAMPLES[nextWay(now)]}”` };
}
/** The line he's on. If he didn't follow you, he says so. */
export const lineOf = ({ step, asked, blunt, missed }: Lesson): LineId => (step === "right" ? "keith" : missed ? "eh" : blunt ? "blunt" : asked.at(-1) ?? "hello");
