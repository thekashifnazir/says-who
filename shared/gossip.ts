/** What they say about you behind your back. Facts and lines are all ours: nothing a player typed is ever repeated. */
import type { Ending, Line, PersonId } from "./game.ts";
import { says } from "./names.ts";
import { PEOPLE } from "./people.ts";
import type { Trick } from "./ready.ts";
import { mainProp, shares } from "./tricks.ts";

type Prop = Exclude<Trick, "other">;
/** One thing somebody noticed about you. `what` is the wrong name, the kind of excuse, the story or the thing they own. */
export type Fact = { from: PersonId; kind: "called" | "close" | "right" | "caught" | "silent" | "trick" | "keen" | "story" | "about"; what: string };
export type Gossip = Fact & { id: string; /** It's about the very thing they've just said. */ fits?: boolean };

/** Good gossip buys a little goodwill. */
export const isGood = (f: Fact) => f.kind === "right" || f.kind === "story";

/** How it's written down, with enough in it to be found by its meaning. Then what you're supposed to be so keen on. */
const PROPS: Record<Prop, [asked: string, keen: string]> = {
  label: ["what was written on a parcel label", "parcels"], phone: ["how to save a phone number", "phone numbers"], call: ["what people shout or chant", "people shouting"],
  mug: ["what was written on a mug, cup or bottle", "mugs"], tag: ["what was on a name badge, a locker or a door", "name badges"], form: ["how to fill in a form or sign something", "paperwork"],
  email: ["what an email address was", "email addresses"], nickname: ["what the nickname at school was", "nicknames"], others: ["how people introduce them", "introductions"],
  card: ["how to sign a greetings card", "greetings cards"], song: ["how the birthday song goes", "birthday songs"], namesake: ["who they were named after", "famous people"],
  order: ["what goes on a coffee or taxi order", "coffee orders"], story: ["what a book about them would be called", "life stories"],
};
const PLAIN: Record<PersonId, string> = { neighbour: "the neighbour", gym: "the gym regular", boss: "the boss" };

/** Things from their life that you brought up, in our word for each. */
export function cameUp(person: PersonId, yours: string[]): string[] {
  const { themes, bits } = PEOPLE[person];
  return themes.filter((t) => yours.some((l) => new RegExp(`\\b(?:${t})`, "i").test(l)))
    .flatMap((t) => bits.map((b) => new RegExp(`\\b(?:${t})\\w*`, "i").exec(b)?.[0].toLowerCase()).find(Boolean) ?? []);
}

/** The word from today's story that you both used. It's the paper's word, not yours. */
function topic(story: string, yours: string[]): string | null {
  const words = (story.match(/(?<![\p{L}'])[a-z]{4,}(?![\p{L}'])/gu) ?? []).filter((w) => yours.some((l) => shares(w, l)));
  return words.sort((a, b) => b.length - a.length)[0] ?? null;
}

/** The two or three things worth repeating from one game, best first. `called` has to be off the list of ordinary names. */
export function factsOf(game: { person: PersonId; lines: Line[]; story: string | null; how: Ending; called: string | null; /** What they said to begin with, if they saved it. */ first?: string | null }): Fact[] {
  const { person: from, how, called } = game, yours = game.lines.filter((l) => l.who === "you").map((l) => l.text), out: Fact[] = [];
  if (how === "silent" && !yours.length) return []; // they wandered off
  if (how === "right" && game.first) out.push({ from, kind: "close", what: game.first });
  else if (how !== "wrong") out.push({ from, kind: how, what: "" });
  else if (called) out.push({ from, kind: "called", what: called });
  const tried = yours.map(mainProp).filter((p) => p !== undefined);
  const often = (p: Prop) => tried.filter((t) => t === p).length;
  const most = [...new Set(tried)].sort((a, b) => often(b) - often(a))[0];
  if (most) out.push({ from, kind: often(most) > 1 ? "keen" : "trick", what: most });
  const story = how !== "caught" && game.story ? topic(game.story, yours) : null;
  if (story) out.push({ from, kind: "story", what: story });
  const about = cameUp(from, yours)[0];
  if (about) out.push({ from, kind: "about", what: about });
  return out.slice(0, 3);
}

/** The note that's kept, one plain sentence: "They asked the neighbour what was written on a parcel label." */
export function noteFor({ from, kind, what }: Fact): string {
  const who = PLAIN[from];
  switch (kind) {
    case "called": return `They introduced ${who} by the wrong name, ${what}.`;
    case "close": return `They nearly called ${who} ${what}, then got the name right.`;
    case "right": return `They remembered the name of ${who} in the end.`;
    case "caught": return `They were found out by ${who} for forgetting the name.`;
    case "silent": return `They went quiet and said nothing when it was time to introduce ${who}.`;
    case "trick": return `They asked ${who} ${PROPS[what as Prop][0]}.`;
    case "keen": return `They asked ${who} ${PROPS[what as Prop][0]}, more than once.`;
    case "story": return `They got on well with ${who}, chatting about the ${what} story in the news.`;
    case "about": return `They asked ${who} about the ${what}.`;
  }
}

/** What a question about something makes them think you're keen on: "parcels". */
export const keenOn = (f: Fact) => (f.kind === "trick" || f.kind === "keen" ? PROPS[f.what as Prop][1] : "");

const HIM = { he: "him", she: "her" }, HIS = { he: "his", she: "her" };
/** Who told them, as each of them would put it. */
const SAYS: Record<PersonId, Partial<Record<PersonId, string>>> = {
  neighbour: { gym: "that one from your gym", boss: "your partner's boss" },
  gym: { neighbour: "your neighbour", boss: "your partner's boss" },
  boss: { neighbour: "your neighbour", gym: "a man from your gym" },
};

function clause({ from, kind, what }: Fact): string {
  const { they } = PEOPLE[from];
  switch (kind) {
    case "called": return `you introduced ${HIM[they]} as ${what}`;
    case "close": return `you nearly called ${HIM[they]} ${what}`;
    case "right": return `you got ${HIS[they]} name right in the end`;
    case "caught": return `you forgot ${HIS[they]} name, and it showed`;
    case "silent": return `you just pointed at ${HIM[they]} and said nothing`;
    case "trick": return `you're very interested in ${PROPS[what as Prop][1]}`;
    case "keen": return `you wouldn't stop asking about ${PROPS[what as Prop][1]}`;
    case "story": return `you were lovely about the ${what} story`;
    case "about": return `you asked after ${HIS[they]} ${what}`;
  }
}

const ENDS: Record<PersonId, string[]> = {
  neighbour: ["I'm saying nothing.", "It's all down the street.", "I only listened for an hour."],
  gym: ["No judgement.", "The whole sauna knows.", "I had to sit down."],
  boss: ["I've made a note.", "It's on file.", "I asked for it in writing."],
};
const BYS: Record<PersonId, string[]> = { neighbour: ["Oh, and", "By the way,", "Mind you,"], gym: ["Oh, and", "By the way,"], boss: ["Incidentally,", "And"] };
const pick = <T>(from: T[], n: number): T => from[n % from.length]!;
const source = (person: PersonId, from: PersonId) => SAYS[person][from] ?? "somebody";
const capital = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** Said after a reply: "Oh, and your partner's boss says you introduced her as Barbara. It's all down the street." */
export function tell(person: PersonId, fact: Fact, seed: number, lines: Line[]): string {
  const fresh = ENDS[person].filter((e) => !lines.some((l) => l.text.includes(e)));
  return `${pick(BYS[person], seed)} ${source(person, fact.from)} says ${clause(fact)}. ${pick(fresh.length ? fresh : ENDS[person], seed >>> 3)}`;
}

/** Instead of an answer, when you try a trick they've been warned about. */
export const warned = (person: PersonId, fact: Fact, seed: number) => {
  const says = `${source(person, fact.from)} says ${clause(fact)}`;
  return pick({
    neighbour: [`Funny you should ask. ${capital(says)}. So I'm keeping an eye on that.`, `Ah, now. ${capital(says)}. I was told to look out for this.`],
    gym: [`Hang on. ${capital(says)}. I've been warned about you.`, `Ha! ${capital(says)}. And here you are, doing it.`],
    boss: [`Interesting. ${capital(says)}. I was told to expect this.`, `There it is. ${capital(says)}. It's in my notes under "watch".`],
  }[person], seed);
};

const HELLOS: Record<PersonId, string[]> = {
  neighbour: ["Only me! I've been hearing about you.", "Evening! Your ears must be burning."],
  gym: ["Alright! Heard about you.", "It's you! You're famous."],
  boss: ["Good evening. Your name came up.", "Ah, good. You're in. I've been briefed."],
};
/** For when they've been rung up about you, and you were there to see it. */
export const RUNG: Record<PersonId, string[]> = {
  neighbour: ["Only me! I've just put the phone down.", "Evening! I've had a phone call about you."],
  gym: ["Hello! I've just had a call about you.", "It's you! My phone's still warm."],
  boss: ["Good evening. I've taken a call about you.", "Ah, good. You're in. My phone rang."],
};
/** Now and then it's the first thing they say. If they've been rung up, it always is. */
export const greeting = (person: PersonId, fact: Fact, seed: number, rung = false) => `${pick((rung ? RUNG : HELLOS)[person], seed)} ${capital(source(person, fact.from))} says ${clause(fact)}. ${pick(ENDS[person], seed >>> 3)}`;

/** Could this give today's name away? Then nobody repeats it. */
export const safe = (fact: Fact, name: string) => !says(name, `${clause(fact)} ${fact.what}`);

/** The same excuse, or the same thing by name. It's as far as plain code gets: a locker and a parcel label need somebody who knows what words mean. */
export const plainFit = (fact: Fact, said: string) =>
  fact.kind === "trick" || fact.kind === "keen" ? mainProp(said) === fact.what : (fact.kind === "about" || fact.kind === "story") && shares(fact.what, said);
