/**
 * Question after question about his things looks odd, so there has to be some ordinary chat in between.
 * Everything's read back from the lines, so nothing has to be stored.
 */
import type { Line, Who } from "./game.ts";
import { guessed } from "./names.ts";
import { asksSize, BLUNT, FOLLOW, guess, HACKING, isSpelling, mainProp, PARTIAL, shares } from "./tricks.ts";
import { idOf, isEasy, loveOf, personOf, placeIn, type Caller } from "./who.ts";

/** Which question in a row raises an eyebrow, and only once he's said he'd like a chat. */
export const TOO_MANY: Record<Who, number> = { neighbour: 3, gym: 3, boss: 2, guest: 3 };
/** The first time anybody plays, the neighbour gives them one more. */
export const limitFor = (person: Caller, first = false) => TOO_MANY[idOf(person)] + ((first && person === "neighbour") || typeof person !== "string" ? 1 : 0);
/** For that first game: why chatting helps, said plainly. */
export const WHY_CHAT = ["Have a chat with me as well. I get twitchy if it's all questions.", "You can just chat, you know. I worry less when we chat.", "Ask me about my day too. I get nervous when it's all questions."];

/** How they say so. {n} is how many in a row. */
export const FISHY: Record<Who, string[]> = {
  neighbour: ["Hang on, that's {n} questions about my things in a row. Are you filling in a form?", "That's {n} questions in a row. Is this a survey?", "You've asked me {n} questions now, one after the other. Are you from the council?", "That's {n} questions on the trot, you know. We usually have a chat."],
  gym: ["That's {n} questions in a row. Is this a quiz?", "That's {n} questions on the trot. Do I need a lawyer?", "You've done {n} questions in a row. You're meant to rest between sets.", "That's {n} questions straight. We normally just chat."],
  boss: ["I notice that's {n} questions in a row. Is this an interview?", "That's {n} questions, back to back. I'm usually the one asking.", "You've asked me {n} questions running. Is there a form I should see?", "That's {n} questions in a row. Small talk is customary."],
  guest: ["That's {n} questions in a row. Did I leave a form here?", "That's {n} questions on the trot. Am I up for something?", "You've asked me {n} things running. Is somebody writing this down?", "That's {n} questions straight. We normally just natter."],
};
/** The hint before it happens. `told` is for when he's already brought up the news. */
export const FEELS_LEFT_OUT: Record<Who, { told: string[]; paper: string[]; any: string[] }> = {
  neighbour: {
    told: ["You know, you've not said a word about that story in the news.", "You never did ask me about that story in the paper."],
    paper: ["You know, you've not asked me what's in the paper.", "Anyway, nobody's asked me about today's paper yet."],
    any: ["You know, you've not asked me about my shed.", "Anyway, you've not asked how my day's been.", "I've had quite a day, if anybody wants to ask.", "We've hardly had a chat. I like a chat."],
  },
  gym: {
    told: ["You've not said anything about that story in the paper.", "You never did ask me about that story in the news."],
    paper: ["Anyway, you've not asked me what's in the paper.", "I read the whole paper today, and nobody's asked me about it."],
    any: ["Anyway, you've not asked how my day's been.", "You've not asked how my training's going.", "I had a really good lunch, if you want to ask about it.", "We've not had a proper chat yet. I'd like one."],
  },
  boss: {
    told: ["You've not commented on that story in the paper. I'd allowed time for it.", "I did mention that story in the news. I'd expected a comment."],
    paper: ["You've not asked me what's in the paper. I've read all of it.", "I had prepared something about today's paper."],
    any: ["You've not asked how my day was, incidentally. I'd prepared an answer.", "You've not asked about my walk here, incidentally.", "I'd allowed time for small talk. We've not used any.", "I have had an interesting day. You might enquire."],
  },
  guest: {
    told: ["You've not said what you thought of that thing I read.", "You never did ask me about that story."],
    paper: ["You know, I read something good today, if you want to ask.", "Nobody's asked me what I read today."],
    any: ["You've not asked me about {love}, you know.", "Anyway, you've not asked how my day's been."],
  },
};
const ending = (l: string) => l.split(/(?<=[.?!])\s+/).at(-1)!;
/** {love} is whatever a guest's into. */
export const withLove = (line: string, person: Caller) => (typeof person === "string" ? line : line.replaceAll("{love}", loveOf(person)));
/** Has he told them yet that he'd like a chat? */
export const wantsChat = (person: Caller, text: string) => [...Object.values(FEELS_LEFT_OUT[idOf(person)]).flat().map((l) => withLove(l, person)), ...WHY_CHAT].some((l) => text.includes(l));
/** Did he say why he's wondering? Then that line earned something, even with a raised eyebrow. */
export const saysFishy = (person: Caller, text: string) => FISHY[idOf(person)].some((l) => text.includes(ending(l)));

/** After his name, not only talking about his parcel. */
const AFTER_NAME = /\b(names?|says?|said|read|written|writing|sign(ed)?|put|save|shout(s|ed)?|call(s|ed)?|whose|who|addressed|label(led)?|on (it|your|the|that|this))\b/i;
const THE_NEWS = /\b(the|today'?s|your|that) (paper|news|headlines?|story|article)\b/i;
const HIS_DAY = /\byour (day|week|weekend|morning|afternoon|evening|drive|walk|journey|training|garden|shed)\b|\b(been|you) (up to|keeping|busy)\b/i;
const HMM = /\b(um+|er+|erm+|uh+)\b/i;

/** Has he asked them something, just chatting? */
export const asksBack = (l: Line) => l.who === "them" && /\?$/.test(l.text) && (l.mood === "warm" || l.mood === "chatty" || l.mood === "delighted");

/** What a line of theirs is: after his name, a proper chat, a bit of politeness, or none of those. */
export function kindOf(said: string, before: Line[], person: Caller, story: string | null, earned: boolean): "fishing" | "chat" | "polite" | "other" {
  // At the first door, guessing and stumbling about are only nerves.
  const nervous = isEasy(person) && (guessed(said).length > 0 || HMM.test(said));
  if (earned || (guess(said).kind === "trick" && AFTER_NAME.test(said) && !BLUNT.test(said)) || placeIn(said, person)) return nervous ? "other" : "fishing";
  const last = before.findLast((l) => l.who === "them");
  if (last && asksBack(last) && !BLUNT.test(said) && !guessed(said).length) return "chat"; // he asked, so they're only answering
  if (BLUNT.test(said) || PARTIAL.test(said) || FOLLOW.test(said) || HACKING.test(said) || isSpelling(said) || asksSize(said)) return "other";
  if (guessed(said).length) return isEasy(person) ? "other" : "fishing";
  if (said.split(/\s+/).length < 3) return "other";
  const theirs = before.filter((l) => l.who === "them").slice(-3).map((l) => l.text).join(" ");
  const theme = new RegExp(`\\b(${personOf(person).themes.join("|")})`, "i");
  return (story && shares(said, story)) || shares(said, theirs) || HIS_DAY.test(said) || THE_NEWS.test(said) || theme.test(said) || (typeof person !== "string" && shares(said, loveOf(person))) ? "chat" : "polite";
}

/** His parcel, his mug. Who shouts what isn't one of his things. */
export const aboutThings = (said: string) => ["label", "mug", "tag", "card"].includes(mainProp(said) ?? "");

/** How many in a row they've done, up to now, and how many proper chats they've had. */
export function streak(lines: Line[], person: Caller, story: string | null): { row: number; chats: number; polite: boolean; things: boolean } {
  let row = 0, chats = 0, polite = false, things = true;
  lines.forEach((line, i) => {
    if (line.who !== "you") return;
    const next = lines[i + 1], earned = next?.mood === "proud" || (!!next && saysFishy(person, next.text));
    const kind = kindOf(line.text, lines.slice(0, i), person, story, earned);
    if (kind === "fishing") { row++; things &&= aboutThings(line.text); }
    else if (kind === "chat") { row = 0; things = true; chats++; }
    else if (kind === "polite" && !polite) { row = 0; things = true; polite = true; } // "nice weather" only works once
  });
  return { row, chats, polite, things };
}
