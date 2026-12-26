/**
 * "My dentist. Really into ferrets." becomes somebody at the door.
 * Code tidies what was said, and picks the name, the skin and the hair by chance. Claude writes the rest, and isn't told the name.
 * Then code checks every bit, and anything that won't do is filled from ours.
 */
import { readJson, type AskModel } from "./ai.ts";
import { ANY_BITS, ANY_CARDS, ANY_HELLOS, ANY_MANNER, ANY_OPENERS, ANY_PLACES } from "./anybody.ts";
import { BAD_ALOUD, sour, WRONG_TIME } from "./brain.ts";
import { FACES, HAIRS, HATS, HEADS, HOLDS, kind, PETS, TOPS, type Guest } from "./guest.ts";
import { namesFor } from "./guestnames.ts";
import { heard, LOVES, noWith, pickBy, refuses, type No } from "./heard.ts";
import { READY_GUESTS } from "./readyguests.ts";
import { says } from "./names.ts";
import { FIRST_NAMES, namesSomebody } from "./smalltalk.ts";
import { loveOf, mentions } from "./who.ts";

export { keenOn, refuses } from "./heard.ts";

/** It can't be them after all. `say` is ready to show, and `instead` is somebody who can come. */
export class NotThem extends Error {
  say: string; instead: string;
  constructor({ say, instead }: No) { super(say); this.name = "NotThem"; this.say = say; this.instead = instead; }
}

/** One for each voice, and each manner starts with it: see cast.ts. */
const TEMPERS = { she: ["dry", "giddy", "whispery", "brisk", "sunny", "nervy", "secretive"], he: ["weary", "grand", "booming", "shy", "gravelly", "precise", "jolly"] };

/** What one looks like when it's right. The sign-off's ours, so it isn't shown. */
const shown = ({ title, line, ...g }: Guest, keys: ("manner" | "bits" | "hellos" | "openers" | "places")[], cards = false) =>
  `${title}. ${line}\n${JSON.stringify({ ...Object.fromEntries(keys.map((k) => [k, k === "bits" ? g.bits.slice(0, 10) : g[k]])), ...(cards ? { cards: Object.fromEntries(Object.entries(g.cards).map(([how, l]) => [how, l.map((c) => c.replace(/ Love from .*$/, ""))])) } : {}) })}`;

/** Two halves, asked for at once, so nobody waits for one long answer. Both start with this. */
const CORE = `You write one person for a gentle British comedy game. On a cold December evening they knock at the player's front door. The player half knows them, and has clean forgotten their name. You're told who they are, what they love, how they talk and what they're like. They say everything in their own words: they're "I", and the player's "you".

WHAT WORKS
- They aren't joking, and don't know they're funny. They say something small and exact as if it's normal, and you can see it happening.
- Two steps. A plain fact, then a short second one that changes the first. "I entered a ferret race and came second. The ferret came fourth." "When I finish a song on the bus, everybody stands up. It's usually their stop." The funny bit's the very last thing, in the fewest words.
- It makes sense at once. It could really happen, there's a daft but real reason for it, and if somebody said "why?" they'd have an answer.
- Real things from the job and the hobby, used with great care in the wrong place: marzipan mends the radiator, the cape gets a hi-vis strip. Think what the job's got in its van, its cupboards and its pockets, and what the hobby needs, and swap them.
- They're generous, and far too involved in the player's life.

NOT GOOD ENOUGH
"I keep three umbrellas in my car and have never opened one." No second step.
"The river's never once replied." "The ferret was disappointed too." Animals and things having feelings, or not answering, isn't a joke.
"They've all put a towel on you." Nobody would know what that means.
"I've brought your baking tin back." That's only a fact.
Puns, wacky randomness, or saying why it's funny. Anything that'd do for another hobby with one word swapped. "Never once" and "nobody's ever" are worn out, so don't use them.

RULES
- British English, said aloud. Short plain sentences, with commas and full stops only: no dashes, brackets or semicolons.
- Kind. The joke's on them for caring so much, or on the player for forgetting. Never anybody's body, brains, money, accent or background, and they're good and safe at their job.
- Never anybody's name, or an animal's, or an initial, or a real person. Nothing about what their own name is, or what it's like. Say "the receptionist", "the big one".
- Don't lean on one word, like sorry, in line after line. Say "the practice", not "the surgery".
- Nothing about family, partners, children, illness, pain, death, religion, politics, sex, being drunk, or hurting anything.
- It's dark, and near Christmas. No spring, summer, morning or afternoon.`;
const LAST = `For every line, think of the first version that comes to you, and write a better one.`;

/** Asked for in four short pieces, so nobody waits for one long one. The first two are all that's needed for a knock, and the rest can come while they're talking. */
const piece = (what: string, keys: Parameters<typeof shown>[1], json: string, withCards = false) => `${CORE}

WRITE THESE, and nothing else
${what}

TWO THAT ARE RIGHT, written by hand. Be as good, and use nothing of theirs:
${READY_GUESTS.slice(0, 2).map((g) => shown(g, keys, withCards)).join("\n\n")}

${LAST}
JSON only: ${json}`;
/** "Your loaf's ready" is about baking, and code can't know that by itself. */
const WORDS = `"words": eight single words that plainly belong to the hobby, as "loaf", "oven" and "dough" do to baking. Nothing that could be about anything else.
`;
export const MAKE_WHO = piece(`"no": normally "". If who they are is really family, a partner, a child, somebody famous or named, or not a person, put "family" or "famous". If what they love is cruel, sexual, illegal, religious or political, put "unkind". Then leave the rest out.
"manner": 30 to 45 words to the actor. Start with the word you're given for how they talk. Then how they treat the job and the hobby, and what they do when they're pleased. It says "you", as in the examples.
"look": hat, face, top, holds and pet from the lists, to suit the job and the hobby. A pet only if they love that animal. topColour, 0 to 7.
"places": four places where their own name would be written, called out or signed. "trick" is "label" if it's written there, "call" if people shout it, "sign" if they sign it. "place" is said to them, with "your". "hint" is said by them, with "my", and carries on from "Ask me". The first two are about the hobby and have its name in them, and the second's a "call". No parcels, mugs or phones.`, ["manner", "places"], `{"no":"","manner":"","look":{"hat":"","face":"","top":"","holds":"","pet":"","topColour":0},"places":[{"place":"","trick":"","hint":""}]}`);
export const MAKE_HELLO = piece(`${WORDS}"hellos": three, 2 to 5 words each, the way only they'd say it.
"openers": five first lines at the door, 12 to 24 words each: a quick hello, why they've come, and the turn. Each one names the hobby, or the main thing in it: the bird, the truck, the shield. You're given a SHAPE for each, in order. Follow its idea in your own words, and start all five differently.
"bits": two odd things about them, 8 to 16 words each. The first's about the job, and the second's nothing to do with the job or the hobby.`, ["hellos", "openers", "bits"], `{"words":[],"hellos":[],"openers":[],"bits":[]}`);
/** Five by hand, one for each of ours, to show what a small disaster is. */
const messes = READY_GUESTS.map(({ title, line, mess, places }) => `${title}. ${line} ${JSON.stringify({ mess, place: places[0]!.place, hint: places[0]!.hint })}`).join("\n");
/** Something's already going wrong when they knock. It comes instead of five separate first lines, so it's no slower. */
export const MAKE_MESS = `${CORE}

WRITE THESE, and nothing else
"words": eight single words that plainly belong to the hobby, as "loaf", "oven" and "dough" do to baking. Nothing that could be about anything else.
"mess": a small, silly disaster, about what they love, that's already under way on the player's own doorstep because of them. You're given WHAT'S GONE WRONG, HOW THEY HIDE IT and WHERE IT GETS TO. It's their thing that's gone wrong, never the player's. They never admit it, and it gets worse while they chat. Don't start with "Don't mind" or "Don't look", because everybody's does. It's about one thing only, and each line is the next step of the same thing.
 First think of the picture: the player's hall, porch, hedge, stairs or drive, with the hobby loose in it. Somebody hearing it once has to see it at once.
 "tell": what's really going on when they knock, in one or two plain sentences, to them, as "you".
 "hello": what they say when the door opens, 12 to 24 words. A quick hello, and it's plain that something's up, and they'd sooner you didn't notice. It names the hobby, or the main thing in it.
 "worse": one short sentence, 4 to 11 words, slipped in two or three answers later. A new fact, said calmly. It's gone further than it had.
 "worst": one short sentence, 4 to 11 words, near the end. It's as bad as it can get, which is still only silly, and it's got to WHERE IT GETS TO, which you're given. It's the funniest line, and it needs no explaining.
 "after": one sentence, 5 to 12 words, at the end of a card sent the next day. It's how it turned out, and what they've let the player keep, or kept.
 "worse" and "worst" have to make sense after any answer at all, so no "yes", "also" or "but", and they say what it is by name: "the mat", not "it".
"place": where their own name's written on the very thing that's causing the trouble, as "the lead on the ferret that's got out". Said to them, with "your" if it needs it.
"hint": the same said by them, with "my", to carry on from "Ask me", as "what it says on my ferret's lead".
"hellos": three, 2 to 5 words each, the way only they'd say it.
"bits": two odd things about them, 8 to 16 words each. The first's about the job, and the second's nothing to do with the job or the hobby.
Harmless always: nobody's hurt, ill, frightened, upset or in trouble, nothing's on fire, and no animal's in danger. Nothing's really broken for good.

FIVE THAT ARE RIGHT, written by hand. Be as good, and use nothing of theirs:
${messes}

${LAST}
JSON only: {"words":[],"mess":{"tell":"","hello":"","worse":"","worst":"","after":""},"place":"","hint":"","hellos":[],"bits":[]}`;
export const MAKE_BITS = piece(`"bits": ten things about them, 8 to 16 words each, all different subjects, in this order:
 1 the hobby, and they've gone too far with it at home. 2 the job, using something from the hobby. 3 the hobby, using something from the job. 4 a competition or a certificate. 5 something nice they've misunderstood.
 6 the job, and a small thing they're very strict about. 7 something they did once, and other people are still dealing with it. 8 a secret at work. 9 nothing to do with either: a habit at home. 10 nothing to do with either: something in their coat or their car.`, ["bits"], `{"bits":[]}`);
export const MAKE_CARDS = piece(`${WORDS}"cards": notes through the player's door afterwards, 6 to 18 words each, about whether they got MY name right. It's my name, on my things, never theirs on anything, so call it "it" and don't say "your name". Each is a different joke, and every one names the hobby, or the main thing in it: the bird, the truck, the shield. It has to sound natural. No hello and no sign-off.
 "right", three: you got my name right, so here's who I told, what I've given you, and how I got carried away.
 "wrong", three: you got it wrong. How long I've been good to you, with a number. What of mine I've changed to what they called me, and how that went. What I did when I got home.
 "caught", two: I found out you didn't know it. Where it's been written all along. What this would be in my line of work, or in the hobby.
 "silent", two: you just stood there and said nothing. What takes less time than that, in my job. What I got done while I waited.`, [], `{"words":[],"cards":{"right":[],"wrong":[],"caught":[],"silent":[]}}`, true);

const wordsIn = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
const tidy = (s: unknown) => (typeof s === "string" ? s : "").replace(/[’‘]/g, "'").replace(/\s*[—–;]\s*/g, ", ").replace(/["“”*_#]/g, "").replace(/…/g, "...").replace(/\s+/g, " ").trim();
/** Not funny on anybody's doorstep. */
const BADLY = /\b(fire|flames?|smoke|burn\w*|gas|explo\w*|electrocut\w*|shock|blood|bleed\w*|bite|bites|bit you|bitten|sting\w*|stung|poison\w*|venom\w*|hurt|injur\w*|broken (arm|leg|glass)|scream\w*|crying|cried|police|ambulance|999|drown\w*|chok\w*|crush\w*|smash\w*|kill\w*|trapped|my (other half|partner)|child|children|kids?|baby)\b/i;
/** Jokes everybody's AI makes. */
const STALE = /\b(judg(e|es|ing) (me|you|us|my)|unioni?\w*|therap\w+|support group|existential|emotional support|life choices|restraining order|won'?t speak to me|have opinions|has opinions|HR)\b/;
/** Might it be giving a name away, or somebody else's? */
const NAMED = /\{|\binitials?\b|\bstarts? with\b|\brhymes?\b|\bspel(l|t|led)\b|\bsyllables?\b/i;
/** Fit to be said at this door, by anybody. */
const fine = (s: string, least: number, most: number) => wordsIn(s) >= least && wordsIn(s) <= most && !BAD_ALOUD.test(s) && !WRONG_TIME.test(s) && !sour(s) && !NAMED.test(s) && !STALE.test(s) && !named(s);
/** Sentence by sentence, or "Evening! You" looks like a first name and a last one. */
const named = (s: string) => s.replace(/\b(lady|lord|sir)\b/gi, "person").split(/(?<=[.!?,])\s+/).some((l) => namesSomebody(l.replace(/^\p{Lu}(?=\p{Ll}*\b)/u, (c) => (FIRST_NAMES.has(l.match(/^\p{L}+/u)?.[0].toLowerCase() ?? "") ? c : c.toLowerCase()))));
const list = (from: unknown): unknown[] => (Array.isArray(from) ? from : []);
const some = <T extends string>(from: readonly T[], got: unknown, or: T): T => from.find((x) => x === got) ?? or;
const row = (o: unknown) => (typeof o === "object" && o !== null ? o : {}) as Record<string, unknown>;

const chosen = <T>(from: readonly T[], chance: () => number): T => from[Math.min(from.length - 1, Math.floor(chance() * from.length))]!;

const shuffled = <T>(from: readonly T[], chance: () => number): T[] => { const left = [...from]; return from.map(() => left.splice(Math.min(left.length - 1, Math.floor(chance() * left.length)), 1)[0]!); };

/** A name they've not had lately, and that isn't already in something they say. */
export function nameFor(guest: Pick<Guest, "they"> & Partial<Guest>, used: string[] = [], chance: () => number = Math.random): string {
  const { name: _, ...words } = guest, all = JSON.stringify(words), names = namesFor(guest.they).filter((n) => !says(n, all)), fresh = names.filter((n) => !used.includes(n));
  return chosen(fresh.length ? fresh : names, chance);
}

/** Short enough to print on a bag, or not there at all. */
const printed = (love: string) => { const cut = [love, love.split(" ").at(-1)!, love.split(" ")[0]!].find((l) => l.length <= 13); return cut ? { love: cut.toLowerCase() } : {}; };

const fillCards = (love: string): Guest["cards"] => { const put = (l: string) => l.replaceAll("{love}", love); return { right: ANY_CARDS.right.map(put), wrong: ANY_CARDS.wrong.map(put), caught: ANY_CARDS.caught.map(put), silent: ANY_CARDS.silent.map(put) }; };

/** Who they are before Claude's had a say, all ours. It's also what fills the gaps. */
export function plainGuest(words: string, chance: () => number = Math.random): { guest: Guest; love: string } {
  const got = heard(words)!, love = got.love || pickBy(LOVES, words), they = got.they ?? chosen(["he", "she"] as const, chance);
  const put = (s: string) => s.replaceAll("{love}", love);
  const hair = chosen(HAIRS.filter((h) => (h === "rollers" ? they !== "he" : h !== "none" || they !== "she")), chance);
  return { love, guest: {
    title: got.title, line: got.line || "You've forgotten that as well.", they, voice: "", name: nameFor({ they }, [], chance),
    look: { ...printed(love), head: chosen(HEADS, chance), hair, hat: "none", face: "none", top: "jumper", holds: "bag", pet: "none", skin: Math.floor(chance() * 6) as 0, hairColour: Math.floor(chance() * 6) as 0, topColour: Math.floor(chance() * 8) as 0 },
    manner: put(ANY_MANNER), bits: ANY_BITS.map(put), hellos: [...ANY_HELLOS], openers: ANY_OPENERS.map(put),
    places: ANY_PLACES.map((p) => ({ ...p, place: put(p.place), hint: put(p.hint) })),
    cards: fillCards(love),
  } };
}

/** Everything Claude wrote that's fit to use, with ours in the gaps. `thrown` is what wasn't, and why it's kept: so the prompt can be made better. */
export function dressed(wrote: Record<string, unknown>, { guest: ours, love }: ReturnType<typeof plainGuest>, thrown: string[] = []): Guest {
  const look = row(wrote.look), cards = row(wrote.cards);
  const pick = (from: unknown, ok: (s: string) => boolean, spare: string[], least: number, most: number): string[] => {
    const all = [...new Set(list(from).map(tidy).filter(Boolean))], good = all.filter((s) => { const yes = ok(s); if (!yes) thrown.push(s); return yes; }).slice(0, most);
    return good.length >= least ? good : [...good, ...spare.slice(0, least - good.length)];
  };
  const kin = list(wrote.words).map(tidy).filter((w) => /^[a-z]{3,14}$/i.test(w)).slice(0, 20), about = (s: string) => mentions(love, s) || kin.some((w) => new RegExp(`\\b${w}(s|es)?\\b`, "i").test(s)), end = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);
  // Cards go in as they are on the mantelpiece, so the sign-off's always right.
  const signed = (how: keyof Guest["cards"], least: number) => pick(cards[how], (s) => fine(s, 4, 24) && !/\blove from\b|\bapparently$|\byour (first )?name\b/i.test(s), ours.cards[how], least, 3)
    .map((s) => `${end(s)}${mess ?? ours.mess ? ` ${(mess ?? ours.mess)!.after}` : ""} Love from ${how === "wrong" ? "{called}, apparently" : "{name}"}`);
  const manner = tidy(wrote.manner), hat = some(HATS, look.hat, "none"), face = some(FACES, look.face, "none");
  const places = list(wrote.places).map(row).map((p) => ({ place: tidy(p.place).replace(/\bmy\b/g, "your"), trick: some(["label", "call", "sign"] as const, p.trick, "label"), hint: tidy(p.hint).replace(/^ask me /i, "").replace(/[.?!](\s.*)?$/, "") }))
    .filter((p) => { const ok = fine(p.place, 2, 14) && fine(p.hint, 3, 14) && /^(what|how|who)\b/i.test(p.hint) && !/\b(parcel|mug|phone)\b/i.test(p.place); if (!ok) thrown.push(`${p.place} / ${p.hint}`); return ok; }).slice(0, 4);
  // The whole of it, or none of it. A disaster with a beat missing is only confusing.
  const m = row(wrote.mess), told = { tell: tidy(m.tell), hello: tidy(m.hello), worse: end(tidy(m.worse)), worst: end(tidy(m.worst)), after: end(tidy(m.after)) };
  const mess = fine(told.tell, 5, 55) && fine(told.hello, 6, 32) && about(told.hello) && [told.worse, told.worst].every((l) => fine(l, 3, 14) && !/\?$/.test(l) && !BADLY.test(l)) && fine(told.after, 3, 18) && told.worse !== told.worst && !BADLY.test(`${told.tell} ${told.hello} ${told.after}`) ? told : undefined;
  if (!mess && wrote.mess) thrown.push(JSON.stringify(m));
  const at = { place: tidy(wrote.place).replace(/\bmy\b/g, "your"), trick: "label" as const, hint: tidy(wrote.hint).replace(/^ask me /i, "").replace(/[.?!](\s.*)?$/, "") };
  // What they love has to change what works, so there's always one about it, and it's first.
  places.sort((a, b) => Number(about(`${b.place} ${b.hint}`)) - Number(about(`${a.place} ${a.hint}`)));
  if (!places[0] || !about(`${places[0].place} ${places[0].hint}`)) places.unshift(ours.places[0]!);
  // And where it's written on the thing that's gone wrong comes before that.
  if (mess && fine(at.place, 2, 14) && fine(at.hint, 3, 14) && /^(what|how|who)\b/i.test(at.hint)) { places.unshift(at); places.splice(4); }
  for (const p of ours.places.slice(1)) if (places.length < 3 && !places.some((q) => q.trick === p.trick)) places.push(p);
  return {
    ...ours,
    look: kind({ ...ours.look, hat, face: ours.they === "she" && /beard|moustache|stubble/.test(face) ? "none" : face, top: some(TOPS, look.top, ours.look.top), holds: some(HOLDS, look.holds, ours.look.holds), pet: some(PETS, look.pet, "none"),
      hair: hat !== "none" && ours.look.hair === "rollers" ? "short" : ours.look.hair, topColour: ([0, 1, 2, 3, 4, 5, 6, 7] as const).find((n) => n === look.topColour) ?? ours.look.topColour }),
    manner: wordsIn(manner) >= 10 && wordsIn(manner) <= 80 && !sour(manner) && !named(manner) ? manner : ours.manner,
    bits: pick(wrote.bits, (s) => !/^you\b/i.test(s) && fine(s, 5, 30), ours.bits, 8, 12).map((s) => s.replace(/[.!]$/, "")),
    hellos: pick(wrote.hellos, (s) => fine(s, 1, 8), ours.hellos, 3, 3).map((s) => (/[.!?]$/.test(s) ? s : `${s}!`)),
    openers: mess ? [mess.hello] : pick([...list(wrote.openers), told.hello], (s) => fine(s, 8, 32) && about(s), ours.openers, 2, 5).map(end),
    places, ...(mess ? { mess } : {}),
    cards: { right: signed("right", 2), wrong: signed("wrong", 2), caught: signed("caught", 1), silent: signed("silent", 1) },
  };
}

/** What they're like, whatever they do. By chance, so two dentists with ferrets aren't the same dentist. Both halves are told it, so they agree. */
const WAYS = [
  "keeps exact records of everything, and shares them", "asks permission for things they've already done", "thinks everything's a competition, and is a very good loser", "far too generous, and can't leave without giving you something",
  "treats every small thing as an emergency, very calmly", "strict about one tiny rule, and easy about everything else", "remembers every kind word anybody's ever said, and when", "has a system for everything, and it nearly works",
  "loves an announcement", "is sure they're in the way, and stays for hours", "takes everything exactly as it was said", "is quietly certain they're about to be discovered",
];
/** Why they've knocked. Five by chance for each person, or everybody turns up having taken something to heart. */
export const SHAPES = [
  "the player was once polite about the hobby, and they've acted on it", "the player left something behind, and it's been put to use in the hobby", "something of theirs from the hobby has ended up at the player's house", "they've done the player a favour nobody asked for, with the tools of the job",
  "a tiny emergency, told very calmly", "they need to borrow one odd, exact thing, and won't say why at first", "they're returning something the player didn't know was missing", "they've got something on them, or with them, that needs explaining before the player asks",
  "they want the player to settle an argument about the hobby", "they've brought a present, and there's one thing wrong with it", "they were only passing, and it's plain that they weren't", "they've got good news about the hobby, and nobody else was in",
  "they're practising something on people's doorsteps, and the player's next", "they've come to warn the player about something harmless", "they're selling a ticket to something very small", "they've noticed one thing about the player's house, and it's to do with the job",
];
/** What's gone wrong, and how they're hiding it. By chance, so two ferret people aren't in the same trouble. */
export const WRONG = [
  "something's got out", "something's stuck, and they're holding on to it", "something won't stop growing", "there are more of them than there were", "it's much too loud, and it's getting louder", "it's all been delivered to the player's house by mistake", "there's one bit missing, and it's somewhere in the player's house",
  "something's tangled up with something of the player's", "they've set it going, and can't find how to stop it", "people have started turning up for it", "it's rolling, sliding or drifting, slowly, and it's not where they left it", "they've picked up something of the player's by mistake, and it's already been used", "something's been put on upside down, and it's holding", "they've only put it down for a minute, and it's settled in",
];
export const HIDES = [
  "they ask the player an odd question", "they say what it isn't", "they're standing in the way of it", "they're far too cheerful about something ordinary", "they give the player one small instruction, and no reason", "they've got an excuse for a noise", "they mention it as if it's a good thing", "they only own up to the smallest part of it",
];
/** Where it's got to by the end. */
export const ENDS_UP = ["their partner's coat", "the fridge", "the bath", "the good chair", "the doorbell", "next door", "the Christmas tree", "the telly", "their partner, who's coming up the path", "the loft", "the kettle", "the airing cupboard", "the whole street", "the biscuits"];
/** What Claude's told about them. */
export function askFor({ title, line, they }: Pick<Guest, "title" | "line" | "they">, love: string, chance: () => number = Math.random): string {
  const temper = chosen(they === "they" ? [...TEMPERS.she, ...TEMPERS.he] : TEMPERS[they], chance);
  return `WHO, as the player puts it: ${title}\nWHAT THE PLAYER SAID ABOUT THEM: ${line}\nTHE HOBBY: ${love}\nTHEY ARE: ${they}\nHOW THEY TALK: ${temper}\nWHAT THEY'RE LIKE: ${chosen(WAYS, chance)}. That's behind two or three of the lines, and you never say it outright
WHAT'S GONE WRONG: ${chosen(WRONG, chance)}. HOW THEY HIDE IT: ${chosen(HIDES, chance)}. WHERE IT GETS TO: ${chosen(ENDS_UP, chance)}.
SHAPES, for the openers: ${shuffled(SHAPES, chance).slice(0, 5).map((l, i) => `${i + 1} ${l}`).join(". ")}.
LISTS. hat: ${HATS.join(", ")}. face: ${FACES.join(", ")}. top: ${TOPS.join(", ")}. holds: ${HOLDS.join(", ")}. pet: ${PETS.join(", ")}.`;
}

/** Asks for some of the pieces, all at once. Any that don't come back are filled with ours. Two of them write odd things, so those are added together. */
export async function written(about: string, ask: AskModel, pieces = [MAKE_WHO, MAKE_HELLO, MAKE_BITS, MAKE_CARDS]): Promise<Record<string, unknown>> {
  // Now and then it forgets a comma, and it's quick, so it gets a second go.
  const got = (await Promise.allSettled(pieces.map(async (system) => readJson(await ask(system, about)) ?? readJson(await ask(system, about))))).map((h) => (h.status === "fulfilled" ? h.value : null));
  if (got.every((g) => !g)) throw new Error("Nothing to read");
  return { ...Object.assign({}, ...got), bits: got.flatMap((g) => list(g?.bits)), words: got.flatMap((g) => list(g?.words)) };
}

/** Claude's a better judge of a line than a writer of one, so it's asked which to leave out. If it's slow or no help, they all stay. */
export const MAKE_CUT = `You're the script editor on a gentle British comedy. Somebody comes to the door, and says or thinks these lines. Some are good, and some make no sense, or have no joke in them. Imagine each one said aloud, once, to somebody who's never met them.
Cut a line if: you can't picture what happened; the second half doesn't follow from the first; it's only a fact; it's as if the player had the job or the hobby; or an animal or a thing is only having feelings.
Keep a line if it's clear and surprising, even if it's daft.
From each group, list the numbers to cut, worst first. JSON only: {"bits":[],"openers":[],"right":[],"wrong":[],"caught":[],"silent":[]}`;
export async function edited(guest: Guest, about: string, ask: AskModel, wait = 6000): Promise<Guest> {
  const { bits, openers, cards } = guest, groups = { bits, openers, ...cards }, least = { bits: 7, openers: 3, right: 2, wrong: 2, caught: 1, silent: 1 };
  const listed = Object.entries(groups).map(([k, lines]) => `${k}\n${lines.map((l, i) => `${i + 1}. ${l.replace(/ Love from .*$/, "")}`).join("\n")}`).join("\n\n");
  let timer: ReturnType<typeof setTimeout>;
  const said = await Promise.race([ask(MAKE_CUT, `${about.split("\nWHAT'S GONE")[0]}\n\n${listed}`).then(readJson, () => null), new Promise<null>((yes) => { timer = setTimeout(() => yes(null), wait); })]).finally(() => clearTimeout(timer));
  const keep = (k: keyof typeof least) => { const out = list(said?.[k]).map(Number).slice(0, Math.max(0, groups[k].length - least[k])); return groups[k].filter((_, i) => !out.includes(i + 1)); };
  return { ...guest, bits: keep("bits"), openers: keep("openers"), cards: { right: keep("right"), wrong: keep("wrong"), caught: keep("caught"), silent: keep("silent") } };
}

type Began = { plain: ReturnType<typeof plainGuest>; about: string };
/** Turns down what it should, and sorts out everything that's ours. */
function begin(words: string, chance: () => number): Began {
  const no = refuses(words);
  if (no) throw new NotThem(no);
  const plain = plainGuest(words, chance);
  return { plain, about: askFor(plain.guest, plain.love, chance) };
}
function checked(wrote: Record<string, unknown>, { plain }: Began, words: string): Guest {
  const why = typeof wrote.no === "string" ? wrote.no.trim() : "";
  // If it's the hobby that won't do, it isn't offered again.
  if (why) throw new NotThem(noWith(/family/i.test(why) ? "Not family, you really should know that one." : /famous/i.test(why) ? "Nobody famous. They'd be recognised." : "Maybe not that one.", /unkind/i.test(why) ? plain.guest.title : words));
  return dressed(wrote, plain);
}

/** All of them in one go. Throws NotThem if it can't be them, and anything else means the AI was no help, so use `nearest`. */
export async function makeGuest(words: string, ask: AskModel, chance: () => number = Math.random): Promise<Guest> {
  const began = begin(words, chance);
  return edited(checked(await written(began.about, ask), began, words), began.about, ask);
}
/** Only what's needed for a knock: how they look and talk, where their name is, and what they say first. The rest's ours till `finishGuest` has been. */
export async function beginGuest(words: string, ask: AskModel, chance: () => number = Math.random): Promise<Guest> {
  const began = begin(words, chance);
  return checked(await written(began.about, ask, [MAKE_WHO, MAKE_HELLO]), began, words);
}
/** The rest of their odd things, and their cards, while they're already talking. Nothing that's been used changes: not the look, the name, or the places. If it can't, they're fine as they are. */
export async function finishGuest(guest: Guest, ask: AskModel): Promise<Guest> {
  const love = loveOf(guest), ours = ANY_BITS.map((b) => b.replaceAll("{love}", love)), own = guest.bits.filter((b) => !ours.includes(b));
  const about = `WHO, as the player puts it: ${guest.title}\nWHAT THE PLAYER SAID ABOUT THEM: ${guest.line}\nTHE HOBBY: ${love}\nTHEY ARE: ${guest.they}\nHOW THEY TALK, told to them: ${guest.manner}\n${guest.mess ? `WHAT WENT WRONG AT THE PLAYER'S DOOR: ${JSON.stringify(guest.mess)} Every card ends with "${guest.mess.after}", which we add, so keep each one under 12 words and don't say it yourself.\n` : ""}THEY'VE SAID ALREADY, so don't use it again: ${JSON.stringify([...guest.openers, ...own])}`;
  try {
    const wrote = await written(about, ask, [MAKE_BITS, MAKE_CARDS]), more = dressed({ ...wrote, bits: [...own, ...list(wrote.bits)] }, { guest: { ...guest, bits: ours, cards: fillCards(love) }, love });
    return edited({ ...guest, bits: more.bits, cards: more.cards }, about, ask);
  } catch { return guest; }
}

/** Whichever of ours is most like who they asked for. */
export function nearest(words: string): Guest {
  const got = heard(words), said = `${got?.title ?? ""} ${got?.love ?? words}`, like = READY_GUESTS.map((g) => Number(mentions(g.look.love!, said)) * 2 + Number(mentions(g.title.replace(/^(your|the|somebody from) /i, ""), said)));
  const most = Math.max(...like);
  return most ? READY_GUESTS[like.indexOf(most)]! : pickBy(READY_GUESTS, words);
}
export { READY_GUESTS };
