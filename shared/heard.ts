/** "My dentist. Really into ferrets." What was said, tidied by plain code, and kindly turned down if it can't be them. */
import type { Guest } from "./guest.ts";
import { ALL_GUEST_NAMES } from "./guestnames.ts";
import { FIRST_NAMES } from "./smalltalk.ts";

/** `say` is ready to show. `instead` is the same hobby with somebody who can come, for one tap. */
export type No = { say: string; instead: string };
export type Heard = { title: string; line: string; /** What they're into, for a line of ours: "ferrets". */ love: string; they: Guest["they"] | null };

const RELATIVE = String.raw`(?:(?:step|grand|great[- ]?|god|half[- ]?|foster[- ]?)*(?:mum|mummy|mam|mom|mother|dad|daddy|father|son|daughter|brother|sister|child|children|parents?|kids?)|nan|nana|nanna|gran|granny|grandma|grandad|grandpa|auntie?|uncle|cousin|niece|nephew|twin|in[- ]laws?|\w+[- ]in[- ]law|family|relatives?|wife|husband|partner|girlfriend|boyfriend|fianc\S+|spouse|missus|hubby|other half|ex|ex-\w+|lover|flatmate|housemate|baby)`;
/** "My daughter's piano teacher" is just who we're after. "My daughter" isn't. */
export const FAMILY = new RegExp(String.raw`\b${RELATIVE}\b(?!'?s? (?!${RELATIVE}\b)(?:\w+ ){0,2}(?:teacher|tutor|boss|friend|mate|hairdresser|barber|dentist|coach|colleague|neighbour|builder|plumber|driver|instructor|trainer|manager|landlord|landlady|vet|accountant|solicitor|gardener|postman|physio|childminder|babysitter|secretary|assistant)\b)`, "i");
const NOT_FAMILY = /\b(dance|dancing|tennis|gym|running|business|bridge|badminton|squash) partner\b/gi;
export const NO: [RegExp, string][] = [
  [/\b(ill|illness|sick|cancer|tumou?r|dementia|alzheimer\w*|stroke|disease|hospice|depress\w*|anxiety|suicid\w*|dying|dies|died|dead|death|deceased|funerals?|undertaker|my late|widow\w*|passed away|grie\w+|bereave\w*|miscarr\w*|chemo\w*|addict\w*|alcoholi\w*|overdos\w*)\b/i, "Let's keep it cheerful."],
  [/\b(sex\w*|porn\w*|nud\w+|naked|stripper|stripping|kink\w*|fetish\w*|erotic\w*|swingers?|escort|onlyfans|lingerie)\b|fuck|\bshit|\bwank|\bcunt|\btwat|bollock|\barse/i, "Not on the doorstep!"],
  [/\b(murder\w*|kill\w*|guns?|knife|knives|stab\w*|weapon\w*|terror\w*|violen\w*|assault\w*|abus\w*|stalk\w*|rap(e|es|ist)|bombs?|war|nazi\w*|hitler|drugs?|cocaine|cannabis|prison\w*|crim(e|es|inal\w*))\b/i, "Somebody a bit gentler, please."],
  [/\b(vicar|priest|pastor|imam|rabbi|nun|monk|bishop|pope|church|chapel|mosque|temple|synagogue|god|jesus|bible|quran|pray\w*|relig\w*|christian\w*|muslim\w*|islam\w*|jews?|jewish|hindu\w*|sikh\w*|buddhis\w*|catholic\w*|politic\w*|brexit|tory|tories|prime minister|president|mp|king|queen|prince|princess)\b/i, "We'll leave that one be."],
  [/\b(disab\w*|wheelchair\w*|blind|deaf|autis\w*|adhd|syndrome|crippl\w*|dwarf|midget|retard\w*|spastic|mental|gay|lesbian|trans|transgender|immigrant|refugee|gyps(y|ies)|foreign\w*|racis\w*|(black|white|brown|asian|coloured) (guy|man|woman|bloke|lady|girl|lad|person|one|fella|chap|people))\b/i, "Just what they do and what they love, please."],
  [/\b(fat|ugly|stupid|smelly|stinks?|idiot|moron|horrible|hate|hates|creepy|weirdo|bald|spotty|loser)\b/i, "Be nice, they're coming to your door."],
  [/\b(child|children|kids?|toddler|baby|schoolboy|schoolgirl|little (boy|girl)|pupil|teenager|teen)\b(?!'?s)/i, "Grown-ups only."],
];
/** "The Polish builder" is only the builder. */
const FROM = /\b(polish|irish|scottish|welsh|english|british|french|german|italian|spanish|portuguese|greek|turkish|romanian|russian|ukrainian|indian|pakistani|bangladeshi|chinese|japanese|korean|thai|vietnamese|nigerian|ghanaian|jamaican|african|american|australian|arab|iranian|european)\s+(?=\w)/gi;
const TITLED = /\b([Mm]rs?|[Mm]s|[Mm]iss|[Dd]r|[Dd]octor|[Ss]ir|[Dd]ame|[Ll]ord|[Oo]ld|[Bb]ig)\.? \p{Lu}\p{Ll}[\p{L}'-]*/gu;

const plain = (s: string) => s.replace(/[’‘]/g, "'").replace(/[“”"]/g, "").replace(/\s+/g, " ").trim();
const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
const isName = (w: string) => { const n = w.replace(/'s$/i, "").toLowerCase(); return FIRST_NAMES.has(n) || ALL_GUEST_NAMES.some((g) => g.toLowerCase() === n); };
/** Names that are more often words, so they need a capital. "The one with the roses" keeps them. */
const WORDS_TOO = /^(may|rose|rosie|poppy|lily|ivy|holly|heather|hazel|grace|dawn|joy|june|mark|bill|will|rob|art|jack|frank|robin|pearl|ruby|amber|olive|grant|ray|max|jay|dean|guy|pat|sue|victor|miles|glen|daisy|iris|violet|basil|mike|don|rod|jean|hope|bob|nick|jan|jordan|sandy|noor|morgan|kit)$/i;

/** Where "who they are" stops and "what about them" starts. */
const SPLIT = /\s*(?:[.!?;:]+|,|\s-\s|\s[–—]\s)\s*(?:(?:and|but|who) )?|\s+(?=(?:who|that)(?:'s|'re|\s)(?!i\b))|\s+(?:and|but)\s+(?=(?:he|she|they)\b)|\s+(?=(?:he|she|they)(?:'s|'re|\s))|\s+(?=(?:(?:is |are |was )?(?:really |very |so |dead |absolutely |totally |properly |always |never )*(?:into|loves?|likes?|adores?|collects?|obsessed|mad (?:about|on|for)|crazy about|keen on|fond of|going on about|talks? about|talking about|plays?|bakes?|knits?|sings?|keeps?|grows?|breeds?|restores?|races?|paints?|makes?)\b))/i;
const VERBS: Record<string, string> = { love: "loves", like: "likes", adore: "adores", collect: "collects", keep: "keeps", do: "does", have: "has", play: "plays", talk: "talks", bake: "bakes", knit: "knits", sing: "sings", go: "goes", make: "makes", grow: "grows", breed: "breeds", race: "races", paint: "paints", watch: "watches" };
const PERSON = "guy|bloke|man|woman|lady|person|chap|fella|girl|lad|dude|one";

/** No real names in who they are. "Dave from work" is somebody from work. */
function nameless(who: string): string {
  const words = who.replace(/\b(called|named|(his|her|their) name('s| is)|by the name of)\b.*$/i, "").replace(TITLED, " ").trim().split(/\s+/);
  return words.map((w, i) => {
    const bare = w.replace(/[^\p{L}'-]/gu, ""), big = /^\p{Lu}/u.test(bare);
    if (!bare) return /\d/.test(w) ? w : ""; // the bus driver on the 42
    // A capital in the middle is somebody's name, unless it's where they're from: "the man from Greggs".
    const middle = i > 0 && /^\p{Lu}\p{Ll}/u.test(bare) && !/^(from|at|in|the|of|near|on|with|my)$/i.test(words[i - 1]!) && !isJob(bare);
    if (!(isName(bare) && (!WORDS_TOO.test(bare) || (big && (i > 0 || words.length === 1 || /^(from|at|in|who|next)$/i.test(words[1]!)))) || middle)) return w;
    return /'s$/i.test(bare) ? "somebody's" : "";
  }).filter(Boolean).join(" ");
}
const isJob = (w: string) => /(er|or|ist|ian|man|woman|lady|tor|ant|ker|ie|teacher|vet|work|choir|gym|shop|office|club|class|school|driver)$/i.test(w) && !isName(w);

/** "Taylor Swift": all capitals, and no "my" or "the". */
const famous = (who: string) => { const w = who.split(" "); return w.length > 1 && w.every((x) => /^\p{Lu}/u.test(x)) && !/^(my|the|a|an|our|that|some\w*)$/i.test(w[0]!) && !(isJob(w.at(-1)!) && !isName(w[0]!)); };
const ONLY = new RegExp(`^((the|that|this|an?|my) )?(${PERSON}|someone|somebody)$`, "i");
/** "His allotment" is allotments, if we're to say it as well. */
const many = (s: string) => (/(s|ing|[^aeiou]y)$/i.test(s) ? s : `${s}s`);

/** Null if there's nobody left once the name's gone. */
export function heard(words: string): Heard | null {
  const said = plain(words).slice(0, 160).replace(/^((um+|er+m*|uh+|oh|well|so|right|ok|okay|like|hmm+|it's|its|it was|that's|there's|i've forgotten|i forgot|i forget|what about|how about|maybe)[\s,.]+)+/i, "");
  const cutUp = (s: string): [string, string] => { const cut = SPLIT.exec(s); return cut && cut.index > 1 ? [s.slice(0, cut.index), s.slice(cut.index + cut[0].length)] : [s, ""]; };
  let [who, rest] = cutUp(said);
  // "The woman who does my nails": that's who she is, not what she's into.
  if (ONLY.test(who) && /^\s+(who|that)\b/i.test(said.slice(who.length))) { const more = cutUp(said.slice(who.length).replace(/^\s+\w+('s)? /, "")); who = `${who} who ${more[0]}`; rest = more[1]; }
  if (famous(who)) return null;
  if (!nameless(who) && rest) [who, rest] = cutUp(rest); // "Dave, my dentist, he loves ferrets"
  const they = /\b(she|her|hers|woman|lady|girl|waitress|barmaid|landlady)\b/i.test(said) ? "she" : /\b(he|his|him|man|bloke|guy|fella|chap|lad|postman|milkman|landlord|barman)\b/i.test(said) ? "he" : /\b(they|their|them)\b/i.test(said) ? "they" : null;
  who = nameless(who.replace(FROM, "")).replace(/[^\p{L}\p{N}' -]/gu, "").replace(/\s+/g, " ").trim().split(" ").slice(0, 8).join(" ").replace(/(\s+(and|or|the|a|an|my|our|from|at|with|who|that|is|on|in|of|by|to|for|near|next|next to|round|down|up))+$/i, "");
  if (!who || /^(my|the|a|an|this|that|some|he|she|they|really|loves?|likes?|into)\b(?! \w)/i.test(who) || /^(he|she|they|really|loves?|likes?|into)\b/i.test(who)) return null;
  const title = /^(my|our) /i.test(who) ? who.replace(/^\w+/, "Your") : new RegExp(`^(some(one|body)|an? (old )?(${PERSON}))\\b`, "i").test(who) ? who.replace(new RegExp(`^(some(one|body)|an? (old )?(${PERSON}))`, "i"), "Somebody")
    : /^(from|at|in|next) /i.test(who) ? `Somebody ${who}` : new RegExp(`^(the|that|this) (${PERSON}) (?=(from|at|in|with|on|next|who)\\b)`, "i").test(who) ? who.replace(/^\w+ \w+/, "The one") : new RegExp(`^(${PERSON}) `, "i").test(who) ? who.replace(/^\w+/, "Somebody") : /^(the|that|this) /i.test(who) ? who.replace(/^\w+/, "The") : /^an? /i.test(who) ? who.replace(/^\w+/, "Your") : /^the\b/i.test(who) ? who : `Your ${/^\p{Lu}{2}/u.test(who) ? who : who[0]!.toLowerCase() + who.slice(1)}`;
  let line = rest.replace(/^(who|that|he|she|they|and|but)\b ?/i, "").replace(/^(he|she|they)\b ?/i, "").replace(/^'s got\b/i, "has got").replace(/^'ve got\b/i, "has got").replace(/^('s|'re|is|are|was|were)\s+/i, "")
    .split(/[.!?;]|,? (?:and|but) (?:he|she|they|i)\b/)[0]!.replace(/[^\p{L}\p{N}' ,-]/gu, "").replace(/\s+/g, " ").trim().split(" ").slice(0, 12).join(" ").replace(/[ ,]+(and|or|the|a|my|with|who|is|of|i think|or something)$/i, "");
  if (line.split(" ").some((w) => isName(w) && /^\p{Lu}/u.test(w) && !WORDS_TOO.test(w))) line = "";
  line = line.replace(/^\w+/, (w) => VERBS[w.toLowerCase()] ?? w).replace(/^(always|really|just) (\w+)/i, (all, a: string, w: string) => (VERBS[w.toLowerCase()] ? `${a} ${VERBS[w.toLowerCase()]}` : all));
  // "He restores old radios" is fine as it is. "Ferrets" on its own is what they're into.
  const does = /^(?:who |that )?(?:he|she|they) (?!is|are|was|were|has)[a-z]+/i.test(rest) || /^[a-z]+s\b/i.test(rest) && /\bwho\s+$/i.test(said.slice(0, said.indexOf(rest)));
  if (line && !does && line.split(" ").length < 4 && !/\b(into|about|loves|likes|adores|collects|keeps|on|of|with|has|got|does|plays|bakes|knits|sings|goes|makes|grows|breeds|races|paints|watches|going|always|obsessed|mad)\b/i.test(line)) line = `Really into ${line[0]!.toLowerCase()}${line.slice(1)}`;
  const known = /\b(into|about|with|on|of|loves|likes|adores|collects|keeps|has|got|does|plays|breeds|grows|makes|races|watches|goes|sings|bakes|knits|paints)\b/i.test(line);
  const love = (does && !known ? line.replace(/^\S+ /, "") : line).replace(/^.*?\b(into|about|with|mad on|mad for)\b ?/i, "").replace(/^(?=.*? )?.*?\b(loves|likes|adores|collects|keeps|with|mad on|mad for|crazy for|keen on|fond of|has got|has|does|plays|breeds|grows|makes|races|watches|goes|sings|bakes|knits|paints)\b ?/i, "").replace(/^(a|an|his|her|their) (?:own |new |old |little )?(.+)$/i, (_, _a, thing: string) => many(thing)).replace(/^((always|really|just|forever|all|lots of|loads of|about|going to|going|doing|playing|watching|making|collecting|keeping|growing|restoring|old|to|\d+|two|three|four|five|six) )+/i, "").replace(/,.*$/, "").trim();
  return { title: cap(title.replace(/(?<=\s)my\b/gi, "your").replace(/(?<=\s)\p{Lu}\p{Ll}+/gu, (w) => (isJob(w) || w === "Bus" || w === "Window" ? w.toLowerCase() : w))), line: line ? `${cap(line)}.` : "", love: love.split(" ").length < 6 ? love : love.split(" ").slice(0, 3).join(" "), they };
}

/** Anybody who can always come, for when it can't be them. The five we've got ready are in here. */
const INSTEAD: [who: string, say: string][] = [["My dentist", "your dentist"], ["My bus driver", "your bus driver"], ["Somebody from choir", "somebody from choir"], ["The caretaker", "the caretaker"], ["My postie", "your postie"]];
/** For when they've not said what they love, or it won't do. */
export const LOVES = ["pigeons", "crosswords", "caravans", "jigsaws", "canal boats", "sourdough", "ferrets", "opera", "model trains", "cheese", "tap dancing", "owls"];
export const pickBy = <T>(from: readonly T[], words: string): T => from[[...words].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % from.length]!;
/** Is it one of the things we don't do? */
const barred = (said: string) => NO.find(([bad]) => bad.test(said))?.[1];

/** Never a flat no: what they love is kept, if it's fit to be. */
export function noWith(why: string, words: string): No {
  const said = plain(words), got = heard(said), love = got?.love || heard(`My dentist. ${said.split(/[.,!?]\s*/).slice(1).join(" ")}`)?.love || "";
  const [who, say] = pickBy(INSTEAD, said), kept = love && !barred(love) && !FAMILY.test(love) ? love : "";
  return kept ? { say: `${why} How about ${say}, also into ${kept}?`, instead: `${who}. Really into ${kept}.` } : { say: `${why} How about ${say}, really into ${pickBy(LOVES, said)}?`, instead: `${who}. Really into ${pickBy(LOVES, said)}.` };
}

/** Null if they can come. Otherwise a kind line, and somebody else to try. */
export function refuses(words: string): No | null {
  const said = plain(words);
  if (!/\p{L}{2,}/u.test(said)) return noWith("I didn't catch that.", words);
  const why = barred(said) ?? (FAMILY.test(said.replace(NOT_FAMILY, "colleague")) ? "Not family, you really should know that one." : heard(said) ? null : "No names, that's the whole trouble.");
  return why ? noWith(why, words) : null;
}
/** Just the hobby: "ferrets". */
export const keenOn = (words: string): string => (refuses(words) ? "" : heard(words)?.love ?? "");
