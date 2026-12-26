import type { Mood } from "../shared/game";
import { BLUNT, propsIn } from "../shared/tricks";

/**
 * How to play, one idea at a time, by tapping or by saying it yourself. It's all written down here: no server, no clock and no AI, so it can't go
 * wrong. The only thing that ever leaves the page is your voice, on its way to being words.
 * He's always Keith. His lines are recorded in public/learn, by id, so change the words and that one needs recording again.
 */
export const LINES = {
  hello: { text: "Only me! Don't mind the parcel. I've grown attached to it.", mood: "warm", tag: "warmly" },
  blunt: { text: "Ha! Six years next door and you ask me that. You are funny.", mood: "suspicious", tag: "suspicious" },
  parcel: { text: "Just my initial, a big K. It saves on ink.", mood: "proud", tag: "proudly" },
  coach: { text: "My name! It sounds a bit like 'teeth' when it's loud.", mood: "proud", tag: "proudly" },
  // The second thing you ask, whichever it is. He's started to notice.
  "parcel-why": { text: "Just my initial, a big K. Why all the questions?", mood: "suspicious", tag: "suspicious" },
  "coach-why": { text: "My name! It sounds a bit like 'teeth'. Why all the questions?", mood: "suspicious", tag: "suspicious" },
  paper: { text: "A goose got on the number nine bus. It had the right change, and everything.", mood: "delighted", tag: "delighted" },
  eh: { text: "Sorry, I was admiring your doormat. What was that?", mood: "puzzled", tag: "puzzled" },
  "not-kevin": { text: "It's... not Kevin.", mood: "hurt", tag: "hurt, very still" },
  "not-kenneth": { text: "It's... not Kenneth.", mood: "hurt", tag: "hurt, very still" },
  keith: { text: "Keith! That's me! You remembered! I'm telling the gnome.", mood: "delighted", tag: "delighted" },
} as const satisfies Record<string, { text: string; mood: Mood; tag: string }>;
export type LineId = keyof typeof LINES;

export type Step = "door" | "coming" | "ask" | "more" | "calm" | "know" | "guess" | "right";
export type Name = "Kevin" | "Keith" | "Kenneth";
/** The two ways in we teach: something it's written on, and somebody who'd shout it. */
export type Way = "parcel" | "coach";
const CLUE: Record<Way, string> = { parcel: "Starts with K", coach: "Sounds a bit like teeth" }, SAY: Record<Way, string> = { parcel: "What’s on that parcel?", coach: "What does your coach shout?" };
const other = (way: Way): Way => (way === "parcel" ? "coach" : "parcel");

export type Lesson = {
  step: Step; eyebrows: number; /** What you've asked about, in order. */ asked: Way[]; /** Names you've tried. */ tried: Name[];
  /** You asked him straight out, and he's not over it. */ blunt?: true;
  /** How many times running it wasn't what he needed. */ missed: number; /** What to say instead of the usual. */ nudge?: string;
};
export const BEGIN: Lesson = { step: "door", eyebrows: 0, asked: [], tried: [], missed: 0 };

/** How far up the path your partner is. */
export const PARTNER: Record<Step, number> = { door: 0.12, coming: 0.42, ask: 0.48, more: 0.56, calm: 0.64, know: 0.76, guess: 1, right: 1 };
export const cluesOf = (now: Lesson) => now.asked.map((w) => CLUE[w]);
/** The one line of words there is: what you've got to know now, in ten words or so. */
export function tipOf({ step, asked, tried, blunt, nudge }: Lesson): string {
  if (nudge) return nudge;
  const shout = asked[0] === "parcel";
  switch (step) {
    case "door": return "You’ve forgotten his name, and it’s too late to admit it.";
    case "coming": return "Your partner’s nearly here. You’ll have to introduce him.";
    case "ask": return blunt ? "Too blunt! Ask what his name’s written on." : "Don’t ask his name. Ask what it’s written on.";
    case "more": return `${blunt ? "Too blunt!" : "A clue!"} Now ask ${shout ? "who’d shout his name" : "what it’s written on"}.`;
    case "calm": return "Too many questions make him suspicious. Chat to calm him.";
    case "know": return "Your clues add up. When you know, press the button.";
    case "guess": return tried.length ? "Wrong name, wrong move! Which one sounds like teeth?" : "Starts with K, sounds like teeth. Who is he?";
    case "right": return "You’ll get about two minutes.";
  }
}
/** The one thing to press, when it isn't the microphone. */
export const PRESS = { door: "Oh no", coming: "What do I do?", calm: "“What’s in the paper today?”" } as const satisfies Partial<Record<Step, string>>;
/** Small, under the microphone: things you could say, for tapping. */
export const examples = ({ step, asked }: Lesson): { say: string; way: Way }[] => (step === "ask" ? (["parcel", "coach"] as const) : step === "more" ? [other(asked[0]!)] : []).map((way) => ({ say: SAY[way], way }));

export const NAMES: Name[] = ["Kevin", "Keith", "Kenneth"];
/** For anybody who gets it first time, because it's the best bit. */
export const AND_IF = "And if you’d said Kevin?";

const NEXT: Partial<Record<Step, Step>> = { door: "coming", coming: "ask", calm: "know", know: "guess" };
/** On to the next bit, by its one button. */
export const press = (now: Lesson): Lesson => ({ step: NEXT[now.step] ?? now.step, eyebrows: now.step === "calm" ? 0 : now.eyebrows, asked: now.asked, tried: now.tried, missed: 0 });
/** A question that works. The second one running puts an eyebrow up, and the third one never goes up in here. */
export function ask(now: Lesson, way: Way): Lesson {
  if ((now.step !== "ask" && now.step !== "more") || now.asked.includes(way)) return now;
  const second = now.step === "more";
  return { step: second ? "calm" : "more", eyebrows: Math.min(2, now.eyebrows + (second ? 1 : 0)), asked: [...now.asked, way], tried: now.tried, missed: 0 };
}
export const guessName = (now: Lesson, name: Name): Lesson => (name === "Keith" ? { ...now, step: "right", nudge: undefined } : { ...now, nudge: undefined, tried: [...now.tried.filter((n) => n !== name), name] });

/** The two ways in. Near enough's good enough: they're talking to a phone, for the first time. */
const WRITTEN = /\b(parcel|package|pack(ing|et)|box|post(ed|age|man|ie)?|deliver\w*|labels?|address\w*|envelope|letters?|mug|cup|badge|tag|writ(e|ten|ing)|wrote|print(ed)?|says?|said|read(s|ing)?)\b/i;
const SHOUTED = /\b(coach|shout\w*|yell\w*|scream\w*|holler\w*|chant\w*|call(s|ed|ing)?|football|footie|match|pitch|offside|referee|manager|team|teammates|bin ?men|mum|barista|coffee)\b/i;
const onSomething = (words: string) => WRITTEN.test(words) || propsIn(words).some((p) => p === "label" || p === "mug" || p === "tag");
const SOUNDS: [RegExp, Name][] = [[/\bkei?th\b|\bkeef\b|\bteeth\b/i, "Keith"], [/\bkev(in|an|yn)?\b/i, "Kevin"], [/\bken(neth|ny)?\b/i, "Kenneth"]];

/** Where you can say it in your own words, as well as tap it. */
export const canTalk = (step: Step) => step === "ask" || step === "more" || step === "guess";
/** They said it themselves. Close enough counts, asking outright gets what it gets, and the second miss moves on anyway. */
export function hears(now: Lesson, said: string): Lesson {
  if (!canTalk(now.step)) return now;
  if (now.step === "guess") { const name = SOUNDS.find(([r]) => r.test(said))?.[1]; return name ? guessName(now, name) : { ...now, nudge: "Didn’t catch that. Kevin, Keith or Kenneth?" }; }
  const outright = BLUNT.test(said) || /\byour (first |real |full )?name\b/i.test(said), written = onSomething(said), shouted = SHOUTED.test(said);
  // "What's the name on your parcel?" has the word in it, and it's exactly the idea.
  const way = BLUNT.test(said) ? null : written && !now.asked.includes("parcel") ? "parcel" as const : shouted && !now.asked.includes("coach") ? "coach" as const : null;
  if (way) return ask(now, way);
  if (outright && !now.blunt) return { ...now, blunt: true, missed: 0, nudge: undefined, eyebrows: Math.min(2, now.eyebrows + 1) };
  const want = now.asked[0] ? other(now.asked[0]) : "parcel";
  if (now.missed || outright) { const on = ask(now, want); return on.step === "calm" ? on : { ...on, nudge: `Let’s say you asked about his parcel. A clue! Now, who’d shout his name?` }; }
  return { ...now, missed: 1, blunt: undefined, nudge: `No clue in that. Ask ${want === "parcel" ? "what’s on his parcel" : "what his coach shouts"}.` };
}
/** The line he's on. If he didn't follow you, he says so. */
export function lineOf({ step, asked, blunt, missed }: Lesson): LineId {
  if (missed) return "eh";
  if (blunt) return "blunt";
  if (step === "door" || step === "coming" || step === "ask") return "hello";
  if (step === "more") return asked[0]!;
  return step === "calm" ? `${asked[1]!}-why` : step === "right" ? "keith" : "paper";
}
