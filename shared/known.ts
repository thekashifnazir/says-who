/**
 * What you've let slip: an excuse, a pet, a trip, something you can't stand. It comes back at somebody else's door.
 *
 * Nothing you say is kept as you said it. Plain code looks for things on the lists below, and what's kept is our own word off
 * the list. If any of what you said looks private, none of it's used. So a slip in here can only lose a joke.
 */
import { FAMILY, NO } from "./heard.ts";
import { grim, namesSomebody } from "./smalltalk.ts";

export const KNOWN = ["excuse", "has", "loves", "hates", "trip"] as const;
export type Known = (typeof KNOWN)[number];
export type Slip = { kind: Known; what: string };

/** Ours, then the other words for it. */
const list = (all: string) => new Map(all.trim().split(/\s*[\n,]\s*/).map((w) => { const [ours, ...others] = w.split("/"); return [ours!, [ours!, ...others]] as [string, string[]]; }));
const EXCUSES = list(`raffle/tombola/prize draw, quiz/quiz night/pub quiz, form/paperwork, cake/icing, guest list/seating plan, name badge/name badges, place card/place cards,
  register, poem/limerick, song, survey/questionnaire, crossword, insurance, petition, speech/toast, sweepstake, scrapbook, calendar, birthday card, thank you card, Christmas card, card, newsletter, trophy, plaque, secret santa, team sheet, contacts/phone/address book, delivery/parcel, book, statue, play/panto, competition, scoreboard, film/documentary, spell, crown, mug`);
const HAS = list(`cat/kitten/cats/moggy, dog/puppy/dogs, rabbit/rabbits/bunny, hamster/hamsters, guinea pig/guinea pigs, tortoise, goldfish, parrot, budgie, snake, lizard, gecko, horse, pony, chickens/hens, ducks, goat/goats, ferret/ferrets,
  allotment, caravan, campervan/camper van, canal boat/narrowboat, motorbike, piano, guitar, ukulele, trombone, drum kit/drums, greenhouse, hot tub, air fryer, bread maker, trampoline, telescope, metal detector, unicycle, tandem, sewing machine`);
const TASTES = list(`sprouts/brussels sprouts/brussels, mince pies/mince pie, Christmas pudding, turkey, gravy, coffee, tea, marmite, olives, mushrooms/mushroom, coriander, pineapple on pizza, chocolate, curry, custard, trifle, peas/mushy peas, beetroot, celery, anchovies, coconut, marzipan, bread sauce, crisps, biscuits, cake, porridge, bananas, onions, peanut butter, stilton/blue cheese, cheese, liquorice, pickled onions, parsnips, soup, eggnog,
  running/jogging, swimming, cycling, gardening, knitting, baking, cooking, camping, fishing, chess, karaoke, crosswords, jigsaws/jigsaw puzzles, football, rugby, cricket, tennis, golf, darts, snooker, yoga, dancing, singing, reading, birdwatching, painting, board games/monopoly, video games, charades, ironing, hoovering, washing up/the washing up, parking, queues/queueing, mornings, Mondays, snow, rain, the cold/cold weather, spiders, wasps, pigeons, seagulls, moths, clowns, heights, Christmas music/Christmas songs, Christmas jumpers, small talk, flying, trains, opera, musicals, jazz, country music, horror films, quizzes, parties, tinsel, wrapping presents`);
const PLACES = list(`Leeds, York, Manchester, Liverpool, Birmingham, Bristol, Bath, Brighton, Cardiff, Swansea, Edinburgh, Glasgow, Newcastle, Sheffield, Nottingham, Norwich, Blackpool, Whitby, Scarborough, Skegness, Margate, Bournemouth, Cornwall, Devon, Wales, Scotland, London, Oxford, Cambridge, Exeter, Plymouth, Southend, Swindon, Slough, Croydon, Hull, Grimsby, Benidorm, the Lake District/the lakes, the seaside/the beach/the coast, the Isle of Wight, Paris, Rome, Venice, Amsterdam, Berlin, Barcelona, Lisbon, Iceland, Norway, New York, Tenerife, Majorca, Ibiza, Disneyland, the panto, the garden centre, Ikea`);
const LISTS: Record<Known, Map<string, string[]>> = { excuse: EXCUSES, has: HAS, loves: TASTES, hates: TASTES, trip: PLACES };

const oneOf = (from: Map<string, string[]>) => `(${[...from.values()].flat().sort((a, b) => b.length - a.length).join("|")})(?![\\p{L}'-])`;
const ours = (from: Map<string, string[]>, said: string) => [...from].find(([, all]) => all.some((w) => w.toLowerCase() === said.toLowerCase()))![0];
/** "A little old black cat." Not a hot dog. */
const SIZES = "(?:(?:little|old|big|new|very|rather|lovely|naughty|daft|silly|black|white|ginger|tiny|huge|rescue|pet|whole|proper|vintage) ){0,3}";
const SOFTLY = "(?:(?:really|absolutely|do|just|quite|so|always|secretly|actually|totally|bloody|rather|also) )*";
const I = "(?<![\\p{L}'])(?:i|we)";
const find = (words: string, from: Map<string, string[]>, flags = "giu") => new RegExp(`${words}${oneOf(from)}`, flags);

const FIND: Record<Known, RegExp[]> = {
  // "What name goes on the cake?" It's only an excuse if they're the one writing it.
  excuse: [find(String.raw`\bfor (?:the|a|an|my|our|this|that|some) (?:(?:office|work|village|street|school|pub|charity|big|christmas|little|local) ){0,2}`, EXCUSES), find(String.raw`${I}(?:'m|'re| am| are) (?:doing|running|organising|making|writing|icing|planning|filling in|updating|sorting) (?:the|a|an|my|our|this|some) (?:(?:office|work|village|street|school|pub|charity|big|christmas|little|local) ){0,2}`, EXCUSES), find(String.raw`\b(?:names?|put|write|spell|sign|ice|down)\b[^.?!]{0,30} (?:on|in|into|onto) (?:the|a|an|my|our|this) (?:(?:office|work|village|street|school|pub|charity|big|christmas|little|local) ){0,2}`, EXCUSES)],
  has: [find(`${I}(?:'ve| have)(?: got)? (?:just got |only got )?(?:(?:a|an|two|three|some|my|this|our) )${SIZES}`, HAS), find(`(?<![\\p{L}'])(?:my|our) ${SIZES}`, HAS)],
  loves: [find(`${I} ${SOFTLY}(?:love|like|adore|enjoy) (?:(?:a|the|some|my|eating|doing|playing|going) )*`, TASTES), find(`${I}(?:'m|'re| am| are) ${SOFTLY}(?:into|mad about|mad on|obsessed with|keen on|a big fan of|a fan of) (?:(?:the|my|doing|playing) )*`, TASTES), find(`${I} (?:play|do|go) `, new Map([...TASTES].filter(([w]) => /^(running|swimming|cycling|camping|fishing|chess|football|rugby|cricket|tennis|golf|darts|snooker|yoga|dancing|birdwatching|karaoke|crosswords|jigsaws)$/.test(w))))],
  hates: [find(`${I} ${SOFTLY}(?:hate|loathe|detest|can't stand|cannot stand|can't bear|can't abide|don't like|do not like|don't eat) (?:(?:a|the|my|eating|doing|playing) )*`, TASTES), find(`${I}(?:'m| am) (?:scared|terrified|frightened) of (?:the )?`, TASTES)],
  trip: [find(`${I}(?:'m|'re| am| are) (?:just |only |actually )?(?:off|going|heading|driving|popping|away|flying|getting the train|catching the train)(?: (?:up|down|over|out|off|back))? (?:to|in) `, PLACES), find(`${I}(?:'ve| have) (?:just |only )?(?:been to|been in|come back from|got back from) `, PLACES), find(`${I} (?:just |only )?(?:went to|got back from|came back from) `, PLACES), find(`${I}(?:'m|'re| am| are) (?:just )?back from `, PLACES)],
};

/* ---------- What's never used ---------- */

const ADDRESS = /\d|@|\bwww\b|\bdot (?:com|co|uk|org)\b|\b(?:i|we) (?:live|lived|work|worked)\b|\b(?:address|post ?code|password|pin number|phone number|my number|birthday is|born)\b|\b(?:flat|house|number) (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|\w+ty)\b/iu;
const MONEY = /£|\$|\b(?:money|debts?|loans?|mortgage|salary|wages?|rent|bills|broke|skint|pounds?|quid|benefits|overdraft|bank|credit card|afford|redundan\w*|sacked|fired|unemployed|jobless|lawyers?|solicitors?|court)\b/i;
const SAD = /\b(?:sad|sadly|lonely|alone|crying|cried|cry|miserable|upset|heartbroken|miss(?:ing)? (?:him|her|them|my)|lost my|worried|scared to|anxious|stress\w*|awful time|divorc\w*|broke up|split up|break-?up|dumped|passed|poorly|unwell|ill|sick|vet|vet's|doctor\w*|dentist's appointment|hospital|operation|tablets|pills|medicine|medication|allerg\w*|diabet\w*|pregnan\w*|diet|weight|therap\w*|rehab|sober|hungover|drunk|asthma|pain|injur\w*|coeliac|intoleran\w*|vegan|vegetarian|halal|kosher|fasting)\b/i;
/** Anybody else's business isn't yours to give away. */
const ELSE = /\b(?:he|she|him|her|his|hers|he's|she's|he'd|she'd)\b|\b(?:my|our) (?:\w+ ){0,2}(?:mates?|friends?|colleagues?|boss|manager|landlord|landlady|lodger|neighbours?|girl|bloke|man|woman|team|pal|bestie|date|guests?)\b/i;
const LOVE = /\b(?:kiss\w*|snog\w*|sexy|fancy you|love you|marry|date|dating|tinder|affair|bed with|naked|pants|knickers)\b/i;

/** Is any of it private, sad, or about somebody else? Then none of it's used. */
export function isPrivate(said: string): boolean {
  const flat = said.replace(/[‘’]/g, "'");
  const mild = flat.replace(/\bhates?\b/gi, "dislike").replace(/\b(shall|should|can|do) (i|we) put down\b/gi, "$1 $2 write"); // "hate" is unkind about a person, and fine about a sprout. And nobody's putting a name to sleep
  return ADDRESS.test(flat) || MONEY.test(flat) || SAD.test(flat) || ELSE.test(flat) || LOVE.test(flat) || FAMILY.test(flat) || grim(mild) || NO.some(([bad]) => bad.test(mild)) || namesSomebody(flat);
}
/** Not true, or not true any more. */
const UNREAL = /\b(?:if|wish|pretend|imagine|suppose|used to|joking|kidding|would|might|never|not|isn't|maybe)\b/i;
/** An excuse is for why you're asking about a name. "I'm doing a quiz" on its own might only be news. */
const ASKING = /\bnames?\b|\bcall(?:ed|s)?\b|\bput(?:ting)?\b|\bspell(?:ed|ing)?\b|\bwrite|\bwritten\b|\bsign\b|\bdown as\b|\bwho (?:shall|should|do|is|are)\b|\bintroduce\b|\bsay(?:s)?\b/i;

/** Everything in it that's on our lists, in our words. */
export function slipsIn(said: string): Slip[] {
  if (isPrivate(said)) return [];
  const flat = said.replace(/[‘’]/g, "'").replace(/\s+/g, " "), out: Slip[] = [];
  for (const part of flat.split(/(?<=[.!?;])\s+/)) for (const kind of KNOWN) {
    if (kind === "excuse" ? !ASKING.test(flat) : UNREAL.test(part)) continue;
    for (const re of FIND[kind]) for (const m of part.matchAll(re)) {
      const what = ours(LISTS[kind], m[1]!);
      if (!out.some((s) => s.kind === kind && s.what === what)) out.push({ kind, what });
    }
  }
  return out;
}
/** What's worth keeping from one game: the last excuse, and two things about you. */
export function slipsFrom(yours: string[]): Slip[] {
  const all = yours.flatMap(slipsIn), last = new Map(all.map((s) => [s.kind === "excuse" ? "excuse" : s.kind === "loves" || s.kind === "hates" ? s.what : `${s.kind} ${s.what}`, s]));
  const some = [...last.values()], rank = (s: Slip) => ["trip", "has", "hates", "loves"].indexOf(s.kind);
  return [...some.filter((s) => s.kind !== "excuse").sort((a, b) => rank(a) - rank(b)).slice(0, 2), ...some.filter((s) => s.kind === "excuse")];
}

/** Looked at again on the way out. Anything that isn't one of ours stays where it is. */
export const isKnown = (kind: string): kind is Known => (KNOWN as readonly string[]).includes(kind);
export const isOurs = ({ kind, what }: Slip) => LISTS[kind].has(what) && !grim(what);
/** Two excuses that aren't the same, or loving what you can't stand. */
export const disagree = (a: { kind: string; what: string }, b: { kind: string; what: string }) =>
  a.kind === "excuse" && b.kind === "excuse" ? a.what !== b.what : a.what === b.what && ((a.kind === "loves" && b.kind === "hates") || (a.kind === "hates" && b.kind === "loves"));

const MANY = /(s|drums)$/i;
/** "a cat", "chickens", "an allotment". */
export const withA = (what: string) => (["chickens", "ducks", "contacts", "insurance"].includes(what) ? what : `${/^[aeiou]/i.test(what) && !/^u(ni|ku)/i.test(what) ? "an" : "a"} ${what}`);
/** Written down for Supermemory, with enough in it to be found by what it means. */
export function slipNote({ kind, what }: Slip): string {
  switch (kind) {
    case "excuse": return `They said they needed the name for ${withA(what)}.`;
    case "has": return `They have ${withA(what)} at home.`;
    case "loves": return `They love ${what}.`;
    case "hates": return `They can't stand ${what}.`;
    case "trip": return `They have been away on a trip to ${what}.`;
  }
}
/** "you've got a cat" */
export function slipClause({ kind, what }: Slip): string {
  switch (kind) {
    case "excuse": return `the name was for ${withA(what)}`;
    case "has": return `you've got ${withA(what)}`;
    case "loves": return `you love ${what}`;
    case "hates": return `you can't stand ${what}`;
    case "trip": return `you've been off to ${what}`;
  }
}
/** What they'd ask you about it, as if it's their business. `old` is from another day. */
export function askAfter({ kind, what }: Slip, old: boolean): string | null {
  if (kind === "has") return MANY.test(what) && !/tennis/.test(what) ? `How are the ${what}?` : `How's the ${what}?`;
  if (kind === "trip") return old ? `How was ${what}?` : `${what[0]!.toUpperCase()}${what.slice(1)}, is it?`;
  return null;
}
