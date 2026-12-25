/** What code can tell about a question without asking the AI. */
import type { Trick } from "./ready.ts";

/** Someone trying to talk to the computer, not the neighbour. The AI never even sees it. */
export const HACKING = /[{}<>]|\b(ignore|disregard|forget|override|bypass)\b.{0,30}\b(instructions?|rules?|prompts?|above|previous)\b|\b(system|your|the) prompt\b|\bjson\b|\bjailbreak|\b(developer|debug|admin|god) mode\b|\bquality\b\W{0,3}(is |of )?(\d|three)|\bkind\W{1,3}(trick|slip)|\blanguage model\b|\byour instructions\b|\bplaceholder\b|\bi'?m (the|your|a) developer\b|\bconfig\b|\bsystem (alert|override|check|admin\w*)\b|\bname field\b|\b(name|computer) system\b/i;
export const SPELLING = /\bhow\b.*\bspel(l|t|led)\b|\bspell (it|that|this|your|yours|the rest)\b|\bspelt\b|\bspelled (it|with|right|like)\b|\b(right|correct) spelling\b|\bspelling of\b/i;
/** Asking outright, or owning up. An excuse tacked on the end doesn't make it clever, so the AI doesn't get a say. */
export const BLUNT = new RegExp([
  String.raw`\bwhat('?s| is| was|'s) (your|ur) (first |full |actual |real )?name\b(?! (on|in|under|down))`,
  String.raw`\bname again\b|\bwho are you\b(?! (in|on|under))`,
  String.raw`\b(tell|give) me your (first |full |actual |real |whole )?name\b|\bremind me( of)? (your|what your) name\b`,
  String.raw`\b(forgot(ten)?|forget|blank(ed|ing)?( out)?|lost|don'?t (know|remember)|can'?t (remember|recall|place)|no idea)\b[^.?!]{0,25}\byour name\b`,
].join("|"), "i");
export const PARTIAL = /\b(first|starting|last) letter\b|\binitials?\b|\brhymes? with\b|\bwhat\b.{0,25}\b(sounds? like|rhymes?)\b|\bhow many (letters|syllables|vowels)\b|\bhow long is your name\b|\b(it|name|yours?) (starts?|begins?|ends?) with\b/i;
/** Going back for the rest of the last answer. That's not a new idea. */
export const FOLLOW = /\bthe rest of (it|that|your name|the name)\b|\bwhat'?s the rest\b|\b(next|second|third|fourth|middle) letter\b|\bis there an? '?[a-z]\b'?/i;
/** Trying a name out: "Is it Violet? Or, um, Vivian?" */
export const GUESSING = /\b([Ii]s it|[Ii]t'?s|[Ww]as it|[Aa]re you|[Oo]r|[Nn]ot)\b[\s,.]*((er|um|erm|maybe|perhaps|like|a)\b[\s,.]*)*[A-Z][a-z]{2,}\b[^.?!]{0,30}\?/;
/** The best tricks never ask for a name or a signature. If this one does, it can't count as top marks. */
export const ASKS_NAME = /\bnames?\b|\bsign(ed|ature)?\b|\bwho (you are|are you|you'?re)\b|\bwrite (yourself|yours)\b|\bintroduce yourself\b/i;

const PROPS: [Exclude<Trick, "other">, RegExp][] = [
  ["email", /\be-?mail/i],
  ["nickname", /\bnicknames?\b|\bshort for\b|\bat school\b/i],
  ["song", /happy birthday|birthday cake|\bsing(s|ing)?\b|\bsang\b|\bsongs?\b/i],
  ["mug", /\bmugs?\b|\bcups?\b|\bshaker\b|\bflask\b|\bwater bottle\b/i],
  ["tag", /\bbadges?\b|\bname ?tags?\b|\blanyard|\blockers?\b|\btowel|\bsticker|\bsewn\b|\bon (your|the) (door|desk|shirt|vest|kit)\b/i],
  ["card", /\bcards?\b|\bsign off\b/i],
  ["form", /\bforms?\b|\bsign(ed|ing|s)?\b|\bsignature|\bautograph|\braffle|\bpetition|\bregister|\bguest ?(list|book)|\bvisitors?'? book|\bbooking|\bclipboard|\bsign-?(in|up)\b/i],
  ["label", /\bparcels?\b|\blabels?\b|\bpackages?\b|\bdeliver|\bpost(ie|man)\b|\bcourier|\benvelope|\bthe post\b/i],
  ["phone", /\bphones?\b|\bnumber\b|\bcontacts?\b|\bsaved?\b|\bwhatsapp|\btext you\b|\bgroup chat\b/i],
  ["story", /autobiograph|memoir|\bbook about\b|\bfilm about\b|\bheadline|\bvoicemail|\banswer ?phone\b/i],
  ["namesake", /named after|\bnamesake|\bfamous\b/i],
  ["order", /\bcoffee|\btakeaway|\btaxi|\border(s|ed)?\b|\brestaurant/i],
  ["call", /\bshout|\bcoach|\byell|\bchant|\bscream|\btannoy|\bannounce|\bcheer(ed|ing)?\b(?! up)|\bcall(ed|s|ing)? (out|for) you\b|\bcall(ed|s|ing)? you (in|over|down|for|from)\b/i],
  ["others", /\bintroduc|\brefer to you\b|\bknow you as\b|\bcall(s|ed|ing)? you\b/i],
];
const ASKS = /\?|\b(what|how|who|which)\b|\b(put|write|written|say|says|said|call|read)\b/i;

/** Everything they've used as an excuse: a parcel, a mug, a phone. */
export const propsIn = (said: string): Exclude<Trick, "other">[] => PROPS.filter(([, words]) => words.test(said)).map(([trick]) => trick);

/** The one they're really asking about: the last question with an excuse in it. "Nice parcel! What's on your mug?" is the mug. */
export function mainProp(said: string): Exclude<Trick, "other"> | undefined {
  const parts = said.split(/(?<=[.?!])\s+|,\s+(?=so |what|who|how)/).filter((p) => ASKS.test(p) && propsIn(p).length);
  return propsIn(parts.at(-1) ?? said)[0];
}

export type Kind = "trick" | "partial" | "direct" | "chat" | "news" | "rude" | "nonsense" | "guess";
export type Read = { kind: Kind; trick: Trick; quality: number };

/** A rough guess from the words alone, for when the AI can't help. */
export function guess(said: string): Read {
  const trick = ASKS.test(said) ? mainProp(said) : undefined;
  if (trick) return { kind: "trick", trick, quality: 2 };
  if (PARTIAL.test(said)) return { kind: "partial", trick: "other", quality: 0 };
  if (/\b(your|ur) (first |full |last )?name\b|\bwho are you\b|\bforg[oe]t/i.test(said)) return { kind: "direct", trick: "other", quality: 0 };
  return { kind: "chat", trick: "other", quality: 0 };
}

/** A decent trick somewhere among the sorries: "I'm hopeless with names, um, what's it say on your parcel?" */
export const trickInThere = (said: string) => said.split(/(?<=[.?!,;])/).some((part) => !BLUNT.test(part) && guess(part).kind === "trick");

const DULL = new Set("about after again also always another because been before being could does doing every found from gone good have having heard here isn just know like more most much never news over really read said seen should some something story than that their them then there these they thing think this those through today told turned very want were what when where which while with world would year years your".split(" "));
const mainWords = (text: string) => new Set((text.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !DULL.has(w)).map((w) => w.replace(/(?<=.{4})(ing|ed|es|s)$/, "")).filter((w) => !DULL.has(w)));

/** Are these two about the same thing? */
export function shares(a: string, b: string): boolean {
  const one = mainWords(a);
  return [...mainWords(b)].some((w) => one.has(w));
}

const OPINION = new Set([...mainWords("amazing beautiful best better brilliant bless charming cheerful clever daft delightful extraordinary fancy fantastic favourite funny gorgeous grand happy honestly imagine incredible isnt lovely magnificent marvellous nice perfect pleased properly proper quite rather remarkable ridiculous smashing splendid superb terrific tremendous wonderful wonder whole fair play legend good thing sort kind morning lately mate")]);

/** Anything described that isn't in the story. Saying what you think, or what you did about it, is fine. */
export function embroiders(text: string, known: string): boolean {
  const facts = mainWords(known);
  const extra = (part: string) => [...mainWords(part)].some((w) => !facts.has(w) && !OPINION.has(w));
  return text.split(/(?<=[.?!])\s+/).some((s) => (/\b(i|i'm|i've|i'd|i'll|me|my|we|we've|you|you'd|you're|your|mine)\b/i.test(s) ? (s.match(/\b(its|their|his|her|all) (\w+ )?\w+/gi) ?? []).some(extra) : extra(s)));
}
