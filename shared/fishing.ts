/**
 * Question after question about his things looks odd, so there has to be some ordinary chat in between.
 * Everything's read back from the lines, so nothing has to be stored.
 */
import type { Line, PersonId } from "./game.ts";
import { guessed } from "./names.ts";
import { PEOPLE } from "./people.ts";
import { asksSize, BLUNT, FOLLOW, guess, HACKING, isSpelling, mainProp, PARTIAL, shares } from "./tricks.ts";

/** Which question in a row raises an eyebrow. */
export const TOO_MANY: Record<PersonId, number> = { neighbour: 3, gym: 3, boss: 2 };

/** How they say so. {n} is how many in a row. */
export const FISHY: Record<PersonId, string[]> = {
  neighbour: ["Hang on, that's {n} questions about my things in a row. Are you filling in a form?", "Hang on, that's {n} questions in a row. Is this a survey?", "You've asked me {n} questions now, one after the other. Are you from the council?", "That's {n} questions on the trot, you know. We usually have a chat."],
  gym: ["Hang on, that's {n} questions in a row, mate. Is this a quiz?", "That's {n} questions on the trot, mate. Do I need a lawyer?", "You've done {n} questions in a row, mate. You're meant to rest between sets.", "Hang on, mate, that's {n} questions straight. We normally just chat."],
  boss: ["I notice that's {n} questions in a row. Is this an interview?", "That's {n} questions, back to back. I normally ask those.", "You've asked me {n} questions running. Is there a form I should see?", "That's {n} questions in a row. Small talk is customary."],
};
/** The hint before it happens. `told` is for when he's already brought up the news. */
export const FEELS_LEFT_OUT: Record<PersonId, { told: string[]; paper: string[]; any: string[] }> = {
  neighbour: {
    told: ["You know, you've not said a word about that story in the news.", "You never did ask me about that story in the paper."],
    paper: ["You know, you've not asked me what's in the paper.", "Anyway, nobody's asked me about today's paper yet."],
    any: ["You know, you've not asked me about my shed.", "Anyway, you've not asked how my day's been."],
  },
  gym: {
    told: ["You've not said anything about that story in the paper, mate.", "You never did ask me about that story in the news, mate."],
    paper: ["Anyway, mate, you've not asked me what's in the paper.", "I read the whole paper today, mate, and nobody's asked me about it."],
    any: ["Anyway, mate, you've not asked how my day's been.", "You've not asked how my training's going, mate."],
  },
  boss: {
    told: ["You've not commented on that story in the paper. I'd allowed time for it.", "I did mention that story in the news. I'd expected a comment."],
    paper: ["You've not asked me what's in the paper. I've read all of it.", "I had prepared something about today's paper."],
    any: ["You've not asked how my day was, incidentally. I'd prepared an answer.", "You've not asked about my walk here, incidentally."],
  },
};
const ending = (l: string) => l.split(/(?<=[.?!])\s+/).at(-1)!;
/** Did he say why he's wondering? Then that line earned something, even with a raised eyebrow. */
export const saysFishy = (person: PersonId, text: string) => FISHY[person].some((l) => text.includes(ending(l)));

/** After his name, not only talking about his parcel. */
const AFTER_NAME = /\b(names?|says?|said|read|written|writing|sign(ed)?|put|save|shout(s|ed)?|call(s|ed)?|whose|who|addressed|label(led)?|on (it|your|the|that|this))\b/i;
const THE_NEWS = /\b(the|today'?s|your|that) (paper|news|headlines?|story|article)\b/i;
const HIS_DAY = /\byour (day|week|weekend|morning|afternoon|evening|drive|walk|journey|training|garden|shed)\b|\b(been|you) (up to|keeping|busy)\b/i;
const HMM = /\b(um+|er+|erm+|uh+)\b/i;

/** Has he asked them something, just chatting? */
export const asksBack = (l: Line) => l.who === "them" && /\?$/.test(l.text) && (l.mood === "warm" || l.mood === "chatty" || l.mood === "delighted");

/** What a line of theirs is: after his name, a proper chat, a bit of politeness, or none of those. */
export function kindOf(said: string, before: Line[], person: PersonId, story: string | null, earned: boolean): "fishing" | "chat" | "polite" | "other" {
  // At the first door, guessing and stumbling about are only nerves.
  const nervous = person === "neighbour" && (guessed(said).length > 0 || HMM.test(said));
  if (earned || (guess(said).kind === "trick" && AFTER_NAME.test(said) && !BLUNT.test(said))) return nervous ? "other" : "fishing";
  const last = before.findLast((l) => l.who === "them");
  if (last && asksBack(last) && !BLUNT.test(said) && !guessed(said).length) return "chat"; // he asked, so they're only answering
  if (BLUNT.test(said) || PARTIAL.test(said) || FOLLOW.test(said) || HACKING.test(said) || isSpelling(said) || asksSize(said)) return "other";
  if (guessed(said).length) return person === "neighbour" ? "other" : "fishing";
  if (said.split(/\s+/).length < 3) return "other";
  const theirs = before.filter((l) => l.who === "them").slice(-3).map((l) => l.text).join(" ");
  const theme = new RegExp(`\\b(${PEOPLE[person].themes.join("|")})`, "i");
  return (story && shares(said, story)) || shares(said, theirs) || HIS_DAY.test(said) || THE_NEWS.test(said) || theme.test(said) ? "chat" : "polite";
}

/** His parcel, his mug. Who shouts what isn't one of his things. */
export const aboutThings = (said: string) => ["label", "mug", "tag", "card"].includes(mainProp(said) ?? "");

/** How many in a row they've done, up to now, and how many proper chats they've had. */
export function streak(lines: Line[], person: PersonId, story: string | null): { row: number; chats: number; polite: boolean; things: boolean } {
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
