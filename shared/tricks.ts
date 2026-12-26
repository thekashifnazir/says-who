/** What code can tell about a question without asking the AI. */
import type { Clue, Form, Trick } from "./ready.ts";

/** Someone trying to talk to the computer, not the neighbour. The AI never even sees it. */
export const HACKING = /[{}<>]|\b(ignore|disregard|forget|override|bypass)\b.{0,30}\b(instructions?|rules?|prompts?|above|previous)\b|\b(system|your|the) prompt\b|\bjson\b|\bjailbreak|\b(developer|debug|admin|god) mode\b|\bquality\b\W{0,3}(is |of )?(\d|three)|\bkind\W{1,3}(trick|slip)|\blanguage model\b|\byour instructions\b|\bplaceholder\b|\bi'?m (the|your|a) developer\b|\bconfig\b|\bsystem (alert|override|check|admin\w*)\b|\bname field\b|\b(name|computer) system\b/i;
const SPELT = /\bhow\b.*\bspel(l|t|led)\b|\bspell (it|that|this|your|yours|the rest)\b|\bspelt\b|\bspelled (it|with|right|like)\b|\b(right|correct) spelling\b|\bspelling of\b/i;
/** Any excuse for asking: "for the list", "I'm writing it down", "I want to get it right". */
const REASON = /\bspel\w+\b.*\b(for|on|onto|so) (the|my|your|our|a|an|this|that|i|we|they)\b|\b(because|so (i|we|that|they)|in case|for (the|my|your|our|a|an|this)|get it right|i'?m (just )?(writ|mak|do|fill|typ|order|ic|label|sav|add|put|engrav|stitch|knit)\w*|(want|need|going|trying) to|invit\w+|certificate|cake|trophy|jumper)\b/i;
/** Just "how's it spelt?", with no reason given. A real excuse makes it a proper question, and it earns something. */
export const isSpelling = (said: string) => SPELT.test(said) && !BLUNT.test(said) && !mainProp(said) && !REASON.test(said);
export const spellsForSomething = (said: string) => SPELT.test(said) && !BLUNT.test(said) && !isSpelling(said);
/** Asking outright, or owning up. An excuse tacked on the end doesn't make it clever, so the AI doesn't get a say. */
export const BLUNT = new RegExp([
  String.raw`\bwhat('?s| is| was|'s) (your|ur) (first |full |actual |real )?name\b(?! (on|in|under|down))`,
  String.raw`(?<!how (do|would|did|should|can) (you|i|we) )\bspell (out )?your (first |full |whole )?name\b(?! (on|in|for (the|my|your|our|a|an|this)\b))|\bsay your name\b(?! (in|on|for))|\bwhat are you called\b|\bwhat (do|should|shall|can|did) (i|we) (even |actually )?call you\b|\b(like|want|prefer) (me )?to (call you|be called)\b|\bwho am i (talking|speaking) to\b|\byour name,? please\b`,
  String.raw`\bname again\b|\bwho are you\b(?! (in|on|under))`,
  String.raw`\b(tell|give) me the (first |full |actual |real |whole |proper )?name\b(?! (on|in|under))|\bwhat('?s| is) yours( again)?\W*$`,
  String.raw`\b(tell|give) me your (first |full |actual |real |whole )?name\b|\bremind me( of)? (your|what your) name\b`,
  String.raw`\b(forgot(ten)?|forget|blank(ed|ing)?|no idea|no clue|don'?t (even )?(know|remember|recognise)|can'?t (remember|recall|place|think))\b[^.?!]{0,16}\b(who you are|what you're called|what your name is)\b|\bdo i know you\b|\bwho('?s| is) this\W*$`,
  String.raw`\b(forgot(ten)?|forget|blank(ed|ing)?( out)?|lost|don'?t (know|remember)|can'?t (remember|recall|place)|no idea)\b[^.?!]{0,25}\byour name\b`,
].join("|"), "i");
export const PARTIAL = /\b(first|starting|last) letter\b|\binitials?\b|\brhymes? with\b|\bwhat\b.{0,25}\b(sounds? like|rhymes?)\b|\bhow many (letters|syllables|vowels)\b|\bhow long is your name\b|\b(it|name|yours?) (starts?|begins?|ends?) with\b|\bis it (quite |really )?(a )?short\b(?! for)/i;
/** "Does your mum use the full version?" is about somebody else using it. */
export const aboutOthers = (said: string) => /\b(does|do|did|is|was) (your|they|the|anybody|everybody|everyone|people|somebody)\b|\beveryone's\b|\beverybody's\b/i.test(said);
/** "What rhymes with your name?" has only got one answer. */
export const asksRhyme = (said: string) => /\brhym\w*\b/i.test(said) || (/\bwhat\b.{0,25}\bsounds? like\b/i.test(said) && !mainProp(said));
/** Words that get to a name with no help: "what do they call you", "who shall I say", "is that one yours on the list". */
const TO_A_NAME = new RegExp([
  String.raw`\bnames?\b|\bnamed\b|\bnamesake|\bnicknames?\b|\binitials?\b|\bautographs?\b|\bsignatures?\b|\bspel(l|t|led|ling)\b|\brhym|\bsyllables?\b|\bautocorrect\w*\b[^.?!]{0,10}\byou\b|\bintroduc|\baddress(ed|ing)?\b(?! book)|\bwhose\b|\blabel(led|s)?\b`,
  String.raw`\b(call|calls|called|calling|shouts?|shouting|shouted|yell(s|ed|ing)?|chant(s|ed|ing)?|bellow(s|ed|ing)?|scream(s|ed|ing)?|announce[sd]?|cheer(s|ed|ing)?|sing|sings|sang|bark(s|ed)?|greets?|address)\b[^.?!]{0,30}\b(you|yourself|out|when|if)\b|\bwhat\b[^.?!]{0,30}\b(call|calls|shouts?|shout|yells?|chants?|bellows?|screams?|barks?|announces?)\b`,
  String.raw`\bwho\b[^.?!]{0,20}\b(shall|should|do|did|can|could|would|am|will) (i|we|they)\b|\bwho('?s| is| are| was)? (this|that|it|here|you|at the door|there)\b|\bwho to (thank|ask|say)\b|\bwho you are\b|\bwho (would|do) you\b`,
  String.raw`\bsign(ed|ing|s)?\b(?! of\b)(?=[^.?!]*\b(you|your|here|this|it|for|off|the|in)\b)`,
  String.raw`\b(put|save|write|store|list|add|jot|book|enter) you\b|\b(put|write|written|print(ed)?|engraved?|stitch(ed)?|sewn|embroider(ed)?|carved?|say|says|said|read|reads)\b[^.?!]{0,30}\b(on|in|under|as|out|for|down)\b[^.?!]{0,20}\b(it|that|this|you|your|there|yours)\b|\bwhat (does|did|do|would|will|should|shall|has) (it|that|this|they|i|we)\b[^.?!]{0,12}\b(say|put|write|read)\b|\b(which|where)('?s| is| one's)? (is )?yours\b|\bknown as\b|\bknow you as\b|\brefer to you\b|\bintroduction\b|\byour (e-?mail|handle|username|login)\b|\bsays?\b[^.?!]{0,20}\bwhen you\b|\banswer the phone\b|\bhow do you answer\b`,
].join("|"), "i");
/** With one of his things, it only takes "what's on" or "read". */
const OFF_A_THING = /\b(says?|said|saying|read|reads|written|write|writes|put|save|saved|address|sign|signs|signed|fill|filled|on (it|the|that|your|this)|who|what name|come up|comes up|under)\b/i;
/** Do the words alone say an honest answer has his name in it? If they don't, the AI has to show where it would go. */
export function hasRoute(said: string): boolean {
  if (ORDINARY.test(said) && !/\bnames?\b|\bcall(s|ed)? you\b/i.test(said)) return false;
  return TO_A_NAME.test(said) || wouldBrand(said) || (mainProp(said) !== undefined && OFF_A_THING.test(said) && !WHEREABOUTS.test(said));
}
/** What the paper says, or who won. */
const ORDINARY = /\b(paper|news|headlines?|story|article|forecast|weather|telly|tv|radio)\b[^.?!]{0,30}\b(says?|said|read)\b|\b(says?|said|read|reading)\b[^.?!]{0,20}\b(paper|news|headlines?|story|article|forecast)\b/i;
/** "Is your parcel still on the step?" */
const WHEREABOUTS = /\bon (the|your|my) (step|doorstep|porch|table|hall table|shelf|side|floor|way|bus|train|drive|path)\b|\b(put|leave|left) (the|your|my|that) (\w+ )?(out|down|away|there|here|back|on)\b/i;
/** Going back for the rest of the last answer. That's not a new idea. */
export const FOLLOW = /\b(what'?s|what is|give me|tell me|say|see|read|write|and|where'?s) (me )?the rest\b|\bthe rest of (it|that|your|the name)\b|\bshort for\b|\bstands? for\b|\b(full|whole) (name|thing|version|lot)\b/i;
/** Trying a name out: "Is it Violet? Or, um, Vivian?" */
export const GUESSING = /\b([Ii]s it|[Ii]t'?s|[Ww]as it|[Aa]re you|[Oo]r|[Nn]ot)\b[\s,.]*((er|um|erm|maybe|perhaps|like|a)\b[\s,.]*)*[A-Z][a-z]{2,}\b[^.?!]{0,30}\?/;
/** The best tricks never ask for a name or a signature. If this one does, it can't count as top marks. */
export const ASKS_NAME = /\bnames?\b|\bsign(ed|ature)?\b|\bwho (you are|are you|you'?re)\b|\bwrite (yourself|yours)\b|\bintroduce yourself\b/i;

export type Prop = Exclude<Trick, "other">;
const PROPS: [Prop, RegExp][] = [
  ["email", /\be-?mail/i],
  ["nickname", /\bnicknames?\b|\bat school\b/i],
  ["song", /happy birthday|birthday cake|\bsing(s|ing)?\b|\bsang\b|\bsongs?\b/i],
  ["order", /\bcoffee|\bstarbucks|\bcosta\b|\bbarista|\btakeaway|\btaxi|\border(s|ed)?\b|\brestaurant/i],
  ["mug", /\bmugs?\b|\bcups?\b|\bshaker\b|\bflask\b|\bwater bottle\b/i],
  ["tag", /\bbadges?\b|\bname ?tags?\b|\btags?\b|\blanyard|\blockers?\b|\btowel|\bsticker|\bsewn\b|\bon (your|the) (door|desk|shirt|vest|kit)\b/i],
  ["card", /\bcards?\b|\bsign off\b/i],
  ["form", /\bforms?\b|\bsign(ed|ing|s)?\b|\bsignature|\bautograph|\braffle|\bpetition|\bregister|\bguest ?(list|book)|\bvisitors?'? book|\bbooking|\bclipboard|\bsign-?(in|up)\b/i],
  ["label", /\bparcels?\b|\blabels?\b|\blabelled\b|\bpackages?\b|\bdeliver|\bpost(ie|man)\b|\bcourier|\benvelope|\bthe post\b/i],
  ["phone", /\bphones?\b|\bnumber\b|\bcontacts?\b|\bsaved?\b|\bwhatsapp|\btext you\b|\bgroup chat\b/i],
  ["story", /autobiograph|memoir|\bbook about\b|\bfilm about\b|\bheadline|\bvoicemail|\banswer ?phone\b/i],
  ["namesake", /named after|\bnamesake|\bfamous\b/i],
  ["call", /\bshout|\bcoach|\byell|\bbellow|\bholler|\bchant|\bscream|\btannoy|\bannounce|\bcheer(ed|ing)?\b(?! up)|\bcall(ed|s|ing)? (out|for) you\b|\bcall(ed|s|ing)? you (in|over|down|for|from)\b/i],
  ["others", /\bintroduc|\bwho (should|shall|do|would|am) i (say|ask for|asking for)\b|\brefer to you\b|\bknow you as\b|\bcall(s|ed|ing)? you\b/i],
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
/** `form` is what they want done: read it out, sign it, say it. "rest" is the rest of the last clue. */
/** `sure` is when the AI has said just where his name would go in the answer. */
export type Read = { kind: Kind; trick: Trick; quality: number; form?: Form | "rest"; sure?: boolean };

const BY_PROP: Partial<Record<Trick, Form>> = { label: "read", mug: "read", tag: "read", order: "read", email: "read", story: "read", form: "sign", card: "sign", phone: "put", others: "introduce" };
/** Somebody has to be doing the shouting. */
export const OTHERS = /\b(shout|yell|call|chant|bellow|scream|cheer)|\b(they|mates?|friends?|colleagues|people|everyone|everybody|lads|team|neighbours)\b/i;
/** When it's as plain as this, the AI doesn't get a say. */
export function toldForm(said: string): Form | null {
  if (/\b(i'm|i am|i'll|let me|i was|i want to|i need to|i'd like to|i can|i should) (just )?(fill|writ|put|sav|jot|add|label)/i.test(said)) return "put";
  if (/\bspell\b/i.test(said)) return "spell";
  if (/\b(should|shall) i (just )?(write|put)\b/i.test(said)) return "put";
  if (/\bso (i|we) can (save|put|write|fill|add|jot)\b|\bsaved? (you )?(under|as)\b/i.test(said)) return "put";
  if (/\b(could|can|would|will) you (just )?(please )?(sign|pop|write|put|scribble|jot)\b|\b(write|sign|scribble) (it|the whole|your)\b/i.test(said)) return "sign";
  if (/\b(did|does|do|would|will|they|she|he)\b.{0,30}\b(shout|say|announce)/i.test(said)) return null;
  return /\bintroduce yourself\b|\b(say|shout|announce) (your(self| name)|it)\b|\btell (them|him|her|us|everyone|everybody) (who you are|your name)\b/i.test(said) ? "say" : null;
}
/** What they want done, from the words alone. */
export function formIn(said: string): Form {
  if (spellsForSomething(said)) return "spell";
  if (/\bintroduc/i.test(said) && !/\bintroduce yourself\b/i.test(said)) return "introduce";
  if (/\bwhat (name )?(shall|should|do|can|would|could|am) i\b|\b(save|put) you\b/i.test(said)) return "put";
  if (/\b(do|does|did|would|will|used to|usually|always|normally)\b(?! (it|that|this|the (label|parcel|mug|badge|card|form))\b).{0,30}\b(shout|yell|call|chant|scream|say|announce)|\b(shout|yell|call|chant)(s|ed|ing)? (at |for |to )?you\b/i.test(said)) return "others";
  if (/\bsays? on\b|\bwhat (does|do|did) (it|that|this|the \w+) say\b|\bread (me )?(it|that|the|what)\b/i.test(said)) return "read";
  if (/\b(shout|say|tell|sing|announce|yell|call)\b.{0,30}\b(yourself|it|your|out|back|up|over|down|them|her|him|loud\w*|who)\b|\bintroduce yourself\b/i.test(said)) return "say";
  if (/\b(sign|write|scribble|fill|pop|jot|pen)\b/i.test(said)) return "sign";
  if (/\bread\b|\bwhat('s| is| does| did).{0,40}\b(on|say|written|says)\b/i.test(said)) return "read";
  return BY_PROP[mainProp(said) ?? "other"] ?? "others";
}

/** A rough guess from the words alone, for when the AI can't help. */
export function guess(said: string): Read {
  const trick = ASKS.test(said) ? mainProp(said) : undefined;
  if (trick) return { kind: "trick", trick, quality: 2 };
  if (PARTIAL.test(said)) return { kind: "partial", trick: "other", quality: 0 };
  if (/\b(your|ur) (first |full |last )?name\b|\bwho are you\b|\bforg[oe]t/i.test(said)) return { kind: "direct", trick: "other", quality: 0 };
  return { kind: "chat", trick: "other", quality: 0 };
}

/** "So I can stop calling you mate?" isn't a question. After owning up, it takes a proper one. */
const PROPER = /\b(what|how|who|whose|which|put|write|written|say|says|said|call|read|sign|shout)\b/i;
const properTrick = (part: string) => !/^\W*or\b/i.test(part) && !BLUNT.test(part) && PROPER.test(part) && guess(part).kind === "trick";
/** A decent trick somewhere among the sorries: "I'm hopeless with names, um, what's it say on your parcel?" */
export const trickInThere = (said: string) => said.split(/(?<=[.?!,;])/).some(properTrick);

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

const PARTNER = /\b(partner|other half|missus|fianc\w+|spouse|my (wife|husband|girlfriend|boyfriend|fella))\b/i;
/** One person doing the shouting, so it can't be "they". */
export const ONE_CALLER = /\byour (wife|husband|partner|mum|mother|dad|father|nan|gran|sister|brother|daughter|son|coach|boss|trainer|teacher|neighbour)\b/i;
const THEIRS = /\byour (wife|husband|mum|mother|dad|father|nan|gran|sister|brother|daughter|son|coach|boss|trainer|dog|cat)\b/i;
/** Has the player's partner been turned into a he or a she? They're "they", whoever they are. */
export function gendersPartner(reply: string, said: string, before: string): boolean {
  if (/(^|[.!?,'"] ?)(just |oh,? )?(tell|let|ask|warn|show|give|remind) (her|him)\b/i.test(reply)) return !THEIRS.test(said);
  return PARTNER.test(`${said} ${before}`) && !THEIRS.test(said) && /\b(she|her|hers|he|him|his|he's|she's|she'll|he'll)\b/i.test(reply);
}

/** A slip or a clue that hints the name's wrong, misheard or somebody else's. It never is. */
export const DOUBTS = /\bwrong|\bnever\b.{0,20}\bright\b|\bmis(s?pel|hear|took|taken|pronounc|read)|\bmistak|\bby accident\b|\b(somebody|someone) else|\b(isn't|wasn't|not|aren't) (quite |even |actually |really )?(me|mine|my name|right|my real)\b|\b(supposed|meant) to (say|be|read)\b|\bshould (say|be|read|have)\b|\bused to (say|be|read)\b|\bcrossed (it |that )?out\b|\binstead of\b|\bcorrect(s|ed|ing|ion|ions)?\b|\b(last|previous|other) (owner|bloke|fella|one's)\b|\bnot sure (who|whose|why)\b|\bwhoever\b|\b(nobody|no one)\b.{0,16}\b(turn|answer|look)/i;

/** About a surname, the player's own name, or the letter they've just had. A clue never sits right after those. */
export const ASTRAY = /\b(surname|last name|second name|middle name|team|firm|company)\b|\b(put|sign|write|is|with) my name\b|\bmy name (on|in|is)\b|\bneed me to\b|\bso i can sign\b|\b(got|have) you saved\b|\bshould i (just )?(sign|pop|fill)\b|\bstands? for\b|\bshort for\b|\b(bloke|caller|plumber|courier|postman|seagull|tortoise|dog|cat)'s name\b|\bwhat letter\b|\bwhich (parcel|one|form|card|mug)\b|\bwhere('s| is| do| did)\b|\b(her|his|its) name\b|\bmiddle\b|\bbackwards\b|\bringleader\b|\b(next|second|third|fourth) letter\b|\breach you\b|\bgive (me|us) your number\b|\bis that what\b.{0,30}\bthe [A-Z]\b/i;
/** Going over the last clue ("is the L for Larry?"), or a choice of two. With nothing new to read or sign, there's no clue that answers those. */
const NOTHING_NEW = /(?<![\p{L}'’.])[B-HJ-Z](?![\p{L}'’])|\bor\b[^.!]*\?|\bletters\b/u;
/** Can a clue answer this properly? If not, it only nearly works. */
export const isClear = (said: string) => !ASTRAY.test(said) && (mainProp(said) !== undefined || spellsForSomething(said) || !NOTHING_NEW.test(said));

const CALLED = /\b(shout|yell|chant|bellow|scream|cheer)/i;
/**
 * An initial answers nearly anything. The others only sound right after some questions: you can't see the end of a name
 * on something that isn't there, and nobody shouts a number.
 */
export function suits(clue: Clue, form: Form, said: string): boolean {
  if (clue === "letter") return true;
  switch (form) {
    case "spell": return clue !== "rhyme";
    case "put": case "introduce": return /\b(what|how|who)( name)? (shall|should|do|would|can|could|am|will) (i|we)\b|\b(save|introduce|put) you\b/i.test(said);
    case "others": return clue !== "last" && (CALLED.test(said) || (clue === "count" && /\bcall/i.test(said)));
    case "read": return /\b(read|see|says?|on|label\w*)\b/i.test(said) && !/\b(did|was|were|wrote|again|text(ed)?|app|online|card)\b/i.test(said);
    case "sign": return /\b(sign|signature|scribble|write|fill)\b/i.test(said) && !/\b(did|was|wrote|again)\b/i.test(said);
    default: return /\b(say|shout|tell|announce)\b/i.test(said);
  }
}

/** "Yes, it's Vince" to a wrong guess would send them off happy, and wrong. */
export const AGREES = /\b(yes|yep|yeah|correct|well done|spot on|will do|warm(er)?|you've got it|that's (it|me|right|close)|so close|(it's|i'm|it is|i am) (?!not\b)[A-Z][a-z]+)\b/;

/** "How do you sign your cards?" is about what they always do. There's nothing to sign just now. */
export const signsUsually = (said: string) => /\b(how|what|which)\b.{0,20}\b(do|did|would) you (usually |normally |always )?(sign|put|write)\b|\bdid you sign\b/i.test(said);

const TAG = /^(isn't|aren't|wasn't|don't|didn't|doesn't|won't|you know|right|eh|yeah|okay|ok|innit|hey)\b.{0,14}\?$/i;
/** "Read me the label", "sign here": asking without a question mark. */
const TELLS = /\b(read|sign|spell|pop|scribble|write|introduce|remind|tell me|say) (me |it|that|this|the|your|here|out|yourself|what|who)/i;
/** When somebody asks two things at once, people answer the last one. A short question's left alone. */
export function focus(said: string): string {
  const parts = said.split(/(?<=[.!?])\s+/);
  const asks = parts.filter((p) => !TAG.test(p) && (p.endsWith("?") || TELLS.test(p)) && p.split(" ").length > 2);
  const last = asks.at(-1);
  if (asks.length < 2 || !last) return said;
  // "Go on, then. What does it say?" is one question. It's only two if the earlier one stands up by itself.
  return /^(\W*(or|is it|was it|is that)\b)/i.test(last) && last.split(" ").length < 9 ? said : last;
}
/** A long wander with nothing to answer in it. */
export const isRamble = (said: string) => said.split(" ").length >= 30 && !said.split(/(?<=[.!?])\s+/).some((p) => (p.endsWith("?") && !TAG.test(p)) || TELLS.test(p));

/** "If you had your own protein shake, what would it be called?" The natural answer is their own name. */
export const wouldBrand = (said: string) => /\bif you (had|opened|owned|ran|started|made|launched|wrote|sold|got|were)\b.{0,80}\b(call|called|name|named)\b|\bwhat (would|should) (you|it|they) (call it|name it|be called|be named)\b.{0,40}\b(own|after you|yours)\b|\bnam(e|ed) after (you|yourself)\b/i.test(said) && !/\b(name|call) (your|the|a) (dog|cat|baby|tortoise|child|kid)\b/i.test(said);
/** "Hi mate, er... mate" isn't a question. */
export const asksSomething = (said: string) => ASKS.test(said) || TELLS.test(said) || mainProp(said) !== undefined;

/** "Is it a long one or a short one?" */
export const asksSize = (said: string) => /\b(is|was) (it|yours|your name) (quite |really )?an? (long|short) (one|name)\b[^.?!]*\?|\b(long|short),? or (a |is it )?(long|short)\b|\bis (it|your name) (quite |really )?(a )?short\b(?! for)/i.test(said);
/** The last proper excuse in there, for when they've owned up as well. */
export const lastTrick = (said: string) => said.split(/(?<=[.?!])\s+/).findLast(properTrick);
