import type { Mood } from "../shared/game";
import { BLUNT, propsIn } from "../shared/tricks";

/**
 * How to play, in five taps, or by saying it yourself. It's all written down here: no server, no clock and no AI, so it can't go
 * wrong. The only thing that ever leaves the page is your voice, on its way to being words.
 * He's always Keith. His lines are recorded in public/learn, by id, so change the words and that one needs recording again.
 */
export const LINES = {
  hello: { text: "Only me! Don't mind the parcel. I've grown attached to it.", mood: "warm", tag: "warmly" },
  blunt: { text: "Ha! Six years next door and you ask me that. You are funny.", mood: "suspicious", tag: "suspicious" },
  parcel: { text: "Just my initial, a big K. It saves on ink.", mood: "proud", tag: "proudly" },
  coach: { text: "My name! It sounds a bit like 'teeth' when it's loud.", mood: "suspicious", tag: "suspicious" },
  paper: { text: "A goose got on the number nine bus. It had the right change, and everything.", mood: "delighted", tag: "delighted" },
  eh: { text: "Sorry, I was admiring your doormat. What was that?", mood: "puzzled", tag: "puzzled" },
  "not-kevin": { text: "It's... not Kevin.", mood: "hurt", tag: "hurt, very still" },
  "not-kenneth": { text: "It's... not Kenneth.", mood: "hurt", tag: "hurt, very still" },
  keith: { text: "Keith! That's me! You remembered! I'm telling the gnome.", mood: "delighted", tag: "delighted" },
} as const satisfies Record<string, { text: string; mood: Mood; tag: string }>;
export type LineId = keyof typeof LINES;

export type Step = "hello" | "blunt" | "clue" | "blunter" | "second" | "calm" | "guess" | "right";
export type Name = "Kevin" | "Keith" | "Kenneth";
type Said = { /** What you say. */ say: string; to: Step };
export type Scene = {
  line: LineId; /** What you've got to know, over his head. */ tip: string; /** What there is to tap. */ taps: Said[]; clues: string[]; /** How far up the path your partner is. */ partner: number; reading?: true;
};
const K = "Starts with K", TEETH = "Sounds a bit like teeth";
const PARCEL: Said = { say: "What’s on that parcel?", to: "clue" }, COACH: Said = { say: "What does your coach shout?", to: "second" };

export const STEPS: Record<Step, Scene> = {
  hello: { line: "hello", tip: "You’ve forgotten his name. Don’t ask him for it. Ask what it’s written on.", taps: [PARCEL, { say: "What’s your name?", to: "blunt" }], clues: [], partner: 0.12 },
  blunt: { line: "blunt", tip: "Asking straight out makes him suspicious. He might let one go, but three eyebrows and you’re rumbled.", taps: [PARCEL], clues: [], partner: 0.2 },
  clue: { line: "parcel", tip: "A clue! You need two or three. So, who shouts his name?", taps: [COACH], clues: [K], partner: 0.36 },
  blunter: { line: "blunt", tip: "Too blunt! Ask about somebody who shouts his name.", taps: [COACH], clues: [K], partner: 0.42 },
  second: { line: "coach", tip: "Another clue! But that’s too many questions in a row. Chat for a second.", taps: [{ say: "What’s in the paper today?", to: "calm" }], clues: [K, TEETH], partner: 0.52 },
  calm: { line: "paper", tip: "He’s calmed down. Need a third? Give him a reason to tell you, like saving his number.", taps: [{ say: "So, who is he?", to: "guess" }], clues: [K, TEETH], partner: 0.7, reading: true },
  guess: { line: "paper", tip: "Your partner’s here! Starts with K. Sounds like teeth. So this is…", taps: [], clues: [K, TEETH], partner: 1 },
  right: { line: "keith", tip: "That’s it! You get about two minutes, and the clock stops while he’s talking.", taps: [], clues: [K, TEETH], partner: 1 },
};
/** The dots along the top. Being blunt isn't a step forward. */
export const WAY: Step[] = ["hello", "clue", "second", "calm", "guess", "right"];
export const howFar = (step: Step) => WAY.indexOf(step === "blunt" ? "hello" : step === "blunter" ? "clue" : step) + 1;
/** Where you can say it in your own words, as well as tap it. */
export const TALKS = ["hello", "blunt", "clue", "blunter"] as const satisfies readonly Step[];
export const canTalk = (step: Step) => (TALKS as readonly Step[]).includes(step);
/** To take away: one for each way in. */
export const TO_ASK = ["What does it say on your mug?", "What did your coach shout?", "I’m saving your number. What do I put?", "How do you sign your cards?", "What do the bin men call out?"];

export const NAMES: Name[] = ["Kevin", "Keith", "Kenneth"];
/** Why it isn't that one, once the gunge has been wiped off. */
export const WRONG: Record<Exclude<Name, "Keith">, string> = { Kevin: "That’s what happens if you get it wrong! Kevin doesn’t sound like teeth. Have another go.", Kenneth: "That’s what happens if you get it wrong! Kenneth doesn’t sound like teeth. Have another go." };
/** For anybody who gets it first time, because it's the best bit. */
export const AND_IF = "And if you’d said Kevin?";

/** The first two ways in. Near enough's good enough: they're talking to a phone, for the first time. */
const WRITTEN = /\b(parcel|package|pack(ing|et)|box|post(ed|age|man|ie)?|deliver\w*|labels?|address\w*|envelope|letters?|mug|cup|badge|tag|writ(e|ten|ing)|wrote|print(ed)?|says?|said|read(s|ing)?)\b/i;
const SHOUTED = /\b(coach|shout\w*|yell\w*|scream\w*|holler\w*|chant\w*|call(s|ed|ing)?|football|footie|match|pitch|offside|referee|manager|team|teammates|bin ?men|mum|barista|coffee)\b/i;
const onSomething = (words: string) => WRITTEN.test(words) || propsIn(words).some((p) => p === "label" || p === "mug" || p === "tag");

export type Lesson = {
  step: Step; eyebrows: number; /** Names you've tried. */ tried: Name[];
  /** What you last said in your own words, and how many times running it wasn't what he needed. */ said?: string; missed: number;
  /** What to say over his head instead of the usual. */ nudge?: string;
};
export const BEGIN: Lesson = { step: "hello", eyebrows: 0, tried: [], missed: 0 };
/** On to the next bit. Eyebrows do what they'd do in the real game, but the third one never goes up in here. */
export const next = (now: Lesson, to: Step, said?: string): Lesson => ({ tried: now.tried, step: to, missed: 0, ...(said ? { said } : {}), eyebrows: Math.max(0, Math.min(2, now.eyebrows + (to === "blunt" || to === "blunter" || to === "second" ? 1 : to === "calm" ? -1 : 0))) });
export const guessName = (now: Lesson, name: Name): Lesson => (name === "Keith" ? next(now, "right") : { ...now, tried: [...now.tried.filter((n) => n !== name), name] });

/** They said it themselves. Close enough counts, asking outright gets what it gets, and the second miss moves on anyway. */
export function hears(now: Lesson, said: string): Lesson {
  const { step } = now, first = step === "hello" || step === "blunt";
  if (!canTalk(step)) return now;
  const on = first ? "clue" as const : "second" as const, blunt = BLUNT.test(said) || /\byour (first |real |full )?name\b/i.test(said);
  // "What's the name on your parcel?" has the word in it, and it's exactly the idea.
  if (first ? onSomething(said) && !BLUNT.test(said) : SHOUTED.test(said) && !BLUNT.test(said)) return next(now, on, said);
  if (blunt && (step === "hello" || step === "clue")) return next(now, first ? "blunt" : "blunter", said);
  if (now.missed) return { ...next(now, on, said), nudge: first ? "Let’s say you asked about his parcel. That’s a clue! Now, who shouts his name?" : "Let’s say you asked what his coach shouts. Another clue! Now chat, or he’ll wonder." };
  const nudge = blunt ? "He won’t fall for that. " : first && SHOUTED.test(said) ? "Good one, save it for next. " : !first && onSomething(said) ? "You’ve had that one. " : "Nice chat, but no clue in it. ";
  return { ...now, said, missed: 1, nudge: `${nudge}${first ? "Ask what’s on his parcel." : "Ask what his coach shouts."}` };
}
/** The line he's on. If he didn't follow you, he says so. */
export const lineOf = (now: Lesson): LineId => (now.missed ? "eh" : STEPS[now.step].line);
