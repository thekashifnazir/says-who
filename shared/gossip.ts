/** What they say about you behind your back. Facts and lines are all ours: nothing a player typed is ever repeated. */
import type { Ending, Line, PersonId, Who } from "./game.ts";
import { askAfter, disagree, isKnown, isOurs, slipClause, slipNote, slipsIn, withA, type Known } from "./known.ts";
import { says } from "./names.ts";
import type { Trick } from "./ready.ts";
import { mainProp, shares } from "./tricks.ts";
import { idOf, personOf, type Caller } from "./who.ts";

type Prop = Exclude<Trick, "other">;
/** One thing somebody noticed about you. It's one of the three, unless it says Who. `what` is the wrong name, the kind of excuse, the story or the thing they own. */
export type Fact<W extends Who = PersonId> = { from: W; /** Who that was, if it's somebody made up. */ guest?: { title: string; they: "he" | "she" | "they" }; kind: Went | Known; what: string };
/** How a game went. The rest is what you let slip: see known.ts. */
export type Went = "called" | "close" | "right" | "caught" | "silent" | "trick" | "keen" | "story" | "about";
export type Gossip<W extends Who = PersonId> = Fact<W> & { id: string; /** It's about the very thing they've just said. */ fits?: boolean; /** It's from another day. */ old?: boolean;
  /** You told somebody else something different. With no `from`, you've only just said it. */ clash?: { from?: W; guest?: Fact<W>["guest"]; kind: Known; what: string } };

/** Good gossip buys a little goodwill. */
export const isGood = (f: Fact<Who>) => f.kind === "right" || f.kind === "story";

/** How it's written down, with enough in it to be found by its meaning. Then what you're supposed to be so keen on. */
const PROPS: Record<Prop, [asked: string, keen: string]> = {
  label: ["what was written on a parcel label", "parcels"], phone: ["how to save a phone number", "phone numbers"], call: ["what people shout or chant", "people shouting"],
  mug: ["what was written on a mug, cup or bottle", "mugs"], tag: ["what was on a name badge, a locker or a door", "name badges"], form: ["how to fill in a form or sign something", "paperwork"],
  email: ["what an email address was", "email addresses"], nickname: ["what the nickname at school was", "nicknames"], others: ["how people introduce them", "introductions"],
  card: ["how to sign a greetings card", "greetings cards"], song: ["how the birthday song goes", "birthday songs"], namesake: ["who they were named after", "famous people"],
  order: ["what goes on a coffee or taxi order", "coffee orders"], story: ["what a book about them would be called", "life stories"],
};
const PLAIN: Record<Who, string> = { neighbour: "the neighbour", gym: "the gym regular", boss: "the boss", guest: "somebody they half know" };
/** "Your dentist", in a note. */
const inNote = ({ from, guest }: Fact<Who>) => (guest ? guest.title.replace(/^(Your|The) /, "the ").replace(/^Somebody/, "somebody").replace(/\byour\b/g, "their") : PLAIN[from]);

/** Things from their life that you brought up, in our word for each. */
export function cameUp(person: Caller, yours: string[]): string[] {
  const { themes, bits } = personOf(person);
  return themes.filter((t) => yours.some((l) => new RegExp(`\\b(?:${t})`, "i").test(l)))
    .flatMap((t) => bits.map((b) => new RegExp(`\\b(?:${t})\\w*`, "i").exec(b)?.[0].toLowerCase()).find(Boolean) ?? []);
}

/** The word from today's story that you both used. It's the paper's word, not yours. */
function topic(story: string, yours: string[]): string | null {
  const words = (story.match(/(?<![\p{L}'])[a-z]{4,}(?![\p{L}'])/gu) ?? []).filter((w) => yours.some((l) => shares(w, l)));
  return words.sort((a, b) => b.length - a.length)[0] ?? null;
}

/** The two or three things worth repeating from one game, best first. `called` has to be off the list of ordinary names. */
type Played<C extends Caller> = { person: C; lines: Line[]; story: string | null; how: Ending; called: string | null; /** What they said to begin with, if they saved it. */ first?: string | null };
export function factsOf(game: Played<PersonId>): Fact[];
export function factsOf(game: Played<Caller>): Fact<Who>[];
export function factsOf(game: Played<Caller>): Fact<Who>[] {
  const { person, how, called } = game, from = idOf(person), who = typeof person === "string" ? { from } : { from, guest: { title: person.title, they: person.they } }, yours = game.lines.filter((l) => l.who === "you").map((l) => l.text), out: Fact<Who>[] = [];
  if (how === "silent" && !yours.length) return []; // they wandered off
  if (how === "right" && game.first) out.push({ ...who, kind: "close", what: game.first });
  else if (how !== "wrong") out.push({ ...who, kind: how, what: "" });
  else if (called) out.push({ ...who, kind: "called", what: called });
  const tried = yours.map(mainProp).filter((p) => p !== undefined);
  const often = (p: Prop) => tried.filter((t) => t === p).length;
  const most = [...new Set(tried)].sort((a, b) => often(b) - often(a))[0];
  if (most) out.push({ ...who, kind: often(most) > 1 ? "keen" : "trick", what: most });
  const story = how !== "caught" && game.story ? topic(game.story, yours) : null;
  if (story) out.push({ ...who, kind: "story", what: story });
  const about = cameUp(person, yours)[0];
  if (about) out.push({ ...who, kind: "about", what: about });
  return out.slice(0, 3);
}

/** The note that's kept, one plain sentence: "They asked the neighbour what was written on a parcel label." */
export function noteFor(fact: Fact<Who>): string {
  const { kind, what } = fact, who = inNote(fact);
  if (isKnown(kind)) return slipNote({ kind, what });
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
export const keenOn = (f: Fact<Who>) => (f.kind === "trick" || f.kind === "keen" ? PROPS[f.what as Prop][1] : "");

const HIM = { he: "him", she: "her", they: "them" }, HIS = { he: "his", she: "her", they: "their" };
/** Who told them, as each of them would put it. */
const SAYS: Record<Who, Partial<Record<PersonId, string>>> = {
  neighbour: { gym: "that one from your gym", boss: "your partner's boss" },
  gym: { neighbour: "your neighbour", boss: "your partner's boss" },
  boss: { neighbour: "your neighbour", gym: "a man from your gym" },
  guest: { neighbour: "your neighbour", gym: "that big one from your gym", boss: "your partner's boss" },
};

function clause({ from, guest, kind, what }: Fact<Who>): string {
  const they = from === "guest" ? guest?.they ?? "they" : personOf(from).they;
  if (isKnown(kind)) return slipClause({ kind, what });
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

const ENDS: Record<Who, string[]> = {
  neighbour: ["I'm saying nothing.", "It's all down the street.", "I only listened for an hour."],
  gym: ["No judgement.", "The whole sauna knows.", "I had to sit down."],
  boss: ["I've made a note.", "It's on file.", "I asked for it in writing."],
  guest: ["I went quite pink.", "I've not told many people.", "I said, not my one, surely."],
};
const BYS: Record<Who, string[]> = { neighbour: ["Oh, and", "By the way,", "Mind you,"], gym: ["Oh, and", "By the way,"], boss: ["Incidentally,", "And"], guest: ["Oh, and", "By the way,"] };
const pick = <T>(from: T[], n: number): T => from[n % from.length]!;
const source = (person: Caller, { from, guest }: Fact<Who>) => (guest ? guest.title.replace(/^(Your|The|Somebody)\b/, (w) => w.toLowerCase()) : from === "guest" ? undefined : SAYS[idOf(person)][from]) ?? "somebody";
const capital = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** Said after a reply: "Oh, and your partner's boss says you introduced her as Barbara. It's all down the street." */
export function tell(person: Caller, fact: Fact<Who> & Pick<Gossip<Who>, "clash" | "old">, seed: number, lines: Line[]): string {
  if (fact.clash) return whichIsIt(person, fact, fact.clash, seed);
  const ask = isKnown(fact.kind) ? askAfter({ kind: fact.kind, what: fact.what }, !!fact.old) : null;
  if (ask) return `${ask} ${pick(TOLD_ME, seed).replace("{who}", source(person, fact)).replace(/^./, (c) => c.toUpperCase())}`;
  const fresh = ENDS[idOf(person)].filter((e) => !lines.some((l) => l.text.includes(e)));
  return `${pick(BYS[idOf(person)], seed)} ${source(person, fact)} says ${clause(fact)}. ${pick(fresh.length ? fresh : ENDS[idOf(person)], seed >>> 3)}`;
}

/** After "How was Leeds?" */
const TOLD_ME = ["{who} told me.", "{who}'s been telling everybody.", "I had it from {who}."];
const WHICH: Record<Who, string[]> = {
  neighbour: ["Which is it?", "They can't both be right."], gym: ["Which is it?", "Pick one."],
  boss: ["Which is it?", "I'd like that cleared up."], guest: ["Which is it?", "I'm all confused."],
};
/** Your stories don't match: "Your neighbour says a raffle. The gym says a quiz. Which is it?" Kept short, so there's room for it after an answer. */
function whichIsIt(person: Caller, fact: Fact<Who>, clash: NonNullable<Gossip<Who>["clash"]>, seed: number): string {
  const end = pick(WHICH[idOf(person)], seed), brief = (f: Fact<Who>) => (f.from === "gym" ? "the gym" : source(person, f)), who = brief(fact), other = clash.from && capital(brief({ ...clash, from: clash.from }));
  if (!isKnown(fact.kind)) return "";
  if (fact.kind === "excuse") return other ? `${capital(who)} says ${withA(fact.what)}. ${other} says ${withA(clash.what)}. ${end}` : `${capital(withA(clash.what))}? You told ${who} ${withA(fact.what)}. ${end}`;
  const said = slipClause({ kind: fact.kind, what: fact.what });
  return other ? `${capital(who)} says ${said}. ${other} says you ${clash.kind === "loves" ? "love" : "hate"} ${/s$/.test(fact.what) ? "them" : "it"}. ${end}` : `Funny, ${who} says ${said}. ${end}`;
}

/** One line for the street's file on you, as whoever noticed it would put it. */
export function onFile(fact: Fact<Who>, seed: number, /** What they've already added, further up. Nobody says the same thing twice on one page. */ said = new Set<string>()): string {
  const left = ENDS[fact.from].filter((e) => !said.has(e)), end = left.length ? pick(left, seed) : "";
  if (end) said.add(end);
  return `${capital(clause(fact))}.${end && ` ${end}`}`;
}

/** Instead of an answer, when you try a trick they've been warned about. */
export const warned = (person: Caller, fact: Fact<Who>, seed: number) => {
  const says = `${source(person, fact)} says ${clause(fact)}`;
  return pick({
    neighbour: [`Funny you should ask. ${capital(says)}. So I'm keeping an eye on that.`, `Ah, now. ${capital(says)}. I was told to look out for this.`],
    gym: [`Hang on. ${capital(says)}. I've been warned about you.`, `Ha! ${capital(says)}. And here you are, doing it.`],
    boss: [`Interesting. ${capital(says)}. I was told to expect this.`, `There it is. ${capital(says)}. It's in my notes under "watch".`],
    guest: [`Ah. ${capital(says)}. I did wonder if I'd be next.`, `Ooh, hang on. ${capital(says)}. I was told to look out for that.`],
  }[idOf(person)], seed);
};

const HELLOS: Record<Who, string[]> = {
  neighbour: ["Only me! I've been hearing about you.", "Evening! Your ears must be burning."],
  gym: ["Alright! Heard about you.", "It's you! You're famous."],
  boss: ["Good evening. Your name came up.", "Ah, good. You're in. I've been briefed."],
  guest: ["Hello! I've been hearing all about you.", "Evening! You've been mentioned."],
};
/** For when they've been rung up about you, and you were there to see it. */
export const RUNG: Record<Who, string[]> = {
  neighbour: ["Only me! I've just put the phone down.", "Evening! I've had a phone call about you."],
  gym: ["Hello! I've just had a call about you.", "It's you! My phone's still warm."],
  boss: ["Good evening. I've taken a call about you.", "Ah, good. You're in. My phone rang."],
  guest: ["Hello! Somebody's just rung me about you.", "Evening! I've had a call, and you were in it."],
};
/** Now and then it's the first thing they say. If they've been rung up, it always is. */
export const greeting = (person: Caller, fact: Fact<Who>, seed: number, rung = false) => `${pick((rung ? RUNG : HELLOS)[idOf(person)], seed)} ${capital(source(person, fact))} says ${clause(fact)}. ${pick(ENDS[idOf(person)], seed >>> 3)}`;

/** Could this give today's name away? Then nobody repeats it. */
export const safe = (fact: Fact<Who> & Pick<Gossip<Who>, "clash">, name: string) => (!isKnown(fact.kind) || isOurs({ kind: fact.kind, what: fact.what })) && !says(name, `${clause(fact)} ${fact.what} ${fact.clash?.what ?? ""}`);

/** The same excuse, or the same thing by name. It's as far as plain code gets: a locker and a parcel label need somebody who knows what words mean. */
export const plainFit = (fact: Fact<Who>, said: string) =>
  fact.kind === "trick" || fact.kind === "keen" ? mainProp(said) === fact.what : isKnown(fact.kind) ? hasWord(fact.what, said) || slipsIn(said).some((s) => s.what === fact.what) : (fact.kind === "about" || fact.kind === "story") && shares(fact.what, said);
const hasWord = (what: string, said: string) => new RegExp(`(?<!\\p{L})${what.replace(/^the /, "").replace(/s$/, "")}(?:s|es)?(?!\\p{L})`, "iu").test(said);

/** Where your stories don't match, best first: something you've only just said, then two of them comparing notes. */
export function clashes<F extends Fact<Who>>(facts: F[], /** Everything you've said at this door, newest last. */ said: string[], same: (a: Fact<Who>, b: Fact<Who>) => boolean): (F & Pick<Gossip<Who>, "clash">)[] {
  const now = said.toReversed().flatMap(slipsIn).flatMap((s) => facts.filter((f) => disagree(f, s)).slice(0, 1).map((f) => ({ ...f, clash: s })));
  if (now.length) return now;
  return facts.flatMap((f, i) => { const other = facts.slice(i + 1).find((g) => isKnown(g.kind) && !same(f, g) && disagree(f, g)); return other ? [{ ...f, clash: { from: other.from, ...(other.guest ? { guest: other.guest } : {}), kind: other.kind as Known, what: other.what } }] : []; }).slice(0, 1);
}
