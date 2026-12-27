import { FIRST_NAMES } from "./firstnames.ts";
import { ALL_GUEST_NAMES } from "./guestnames.ts";
import { ORDER, PEOPLE } from "./people.ts";

/** Speech to text spells names its own way. First is the proper one, the rest are the same name. */
const SPELLINGS = [
  "keith keef keeth kieth", "clive klive", "trevor trever treva", "gordon gorden gordan", "winston winsten winstone", "desmond desmund dezmond",
  "vikram vickram vikrum", "stavros stavross stavrous", "omar omer umar", "derek derrick derick deric derrek", "leroy leeroy", "mehmet memet mehmed mehmett",
  "dougal dougall doogal dugal", "colin collin colyn", "kofi koffi cofi kofie", "jamal jamaal jamall gamal", "dylan dillon dillan dilan", "marcus markus",
  "callum calum kallum", "rhys reece reese rees rhees", "connor conor conner konnor", "diego deigo", "wayne wain wayn", "danny danni dannie dani",
  "femi femmy phemi femmi", "tyrone tyron tairone", "gareth garath garreth", "bruno broono", "margaret margret margarette margareth",
  "deborah debra debora", "helen hellen helin", "sunita suneeta sunitha", "monique moneek monik", "bridget brigit bridgette brigitte bridgit",
  "philippa phillipa philipa filippa phillippa", "carmen karmen carman", "beatrice beatriz beatris", "siobhan shivaun shevaun chevonne shivon shavon shevonne siobahn shivorn",
  "geraldine jeraldine", "leila layla laila leyla", "parveen parvin perveen", "thandi tandy tandi thandie tandie", "soraya suraya zoraya",
  "geoff jeff geof", "stephen steven stephan", "sean shaun shawn", "ann anne", "niamh neve neeve", "john jon", "catherine katherine kathryn katharine cathryn", "hugh hugh huw",
  "tamsin tamzin", "paulette paulet", "colette collette", "noreen norene norine", "nadine nadeen nadene", "rukhsana ruksana ruxana", "jules jools", "frankie franky franki", "charlie charley", "billie billy", "morgan morgen", "jordan jordon", "casey kasey kaycee", "noor nour nur",
].map((group) => group.split(" "));

/** Everyday words it gets misheard as. Fine for "this is...", but no use for spotting a slip: coffee isn't Kofi. */
const MISHEARD: Record<string, string> = {
  coffee: "kofi", coffey: "kofi", column: "callum", corner: "connor", wane: "wayne", femme: "femi", flipper: "philippa", keys: "keith", teeth: "keith",
  rice: "rhys", common: "carmen", helmet: "mehmet", villain: "dylan", tango: "dougal", oma: "omar",
};
const PROPER = new Map(SPELLINGS.flatMap((group) => group.map((s) => [s, group[0]!] as const)));

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const wordsIn = (s: string): string[] => plain(s).replace(/['’]s\b/g, "").match(/[a-z]+/g) ?? [];

/** Roughly how a name sounds, so different spellings land in the same place. */
function sound(word: string): string {
  const proper = PROPER.get(word);
  if (proper) return proper;
  return word
    .replace(/^geo/, "je").replace(/ph/g, "f").replace(/ch/g, "X").replace(/ck/g, "k").replace(/c(?=[eiy])/g, "s").replace(/[cq]/g, "k")
    .replace(/th$/, "f").replace(/th/g, "t").replace(/z/g, "s").replace(/^rh/, "r").replace(/wh/g, "w")
    .replace(/h(?=[^aeiouy]|$)/g, "").replace(/([^aeiou])\1e$/, "$1E").replace(/e$/, "")
    .replace(/ee|ea|ie|ei/g, "i").replace(/a[yi]/g, "e").replace(/y/g, "i").replace(/oo|ou/g, "u").replace(/(.)\1+/g, "$1");
}

/** One vowel out in a long name is a mishearing, not a different name. */
function vowelOut(a: string, b: string): boolean {
  if (a.length < 6 || a.length !== b.length) return false;
  const off = [...a].flatMap((c, i) => (c === b[i] ? [] : [c + b[i]!]));
  return off.length === 1 && /^[aeiou]{2}$/.test(off[0]!) && a[0] === b[0] && a.at(-1) === b.at(-1);
}

export function sameName(heard: string, name: string): boolean {
  const want = wordsIn(name).join("");
  const words = wordsIn(heard);
  if (!want || words.length === 0) return false;
  const match = (got: string) => {
    const a = sound(got), b = sound(want);
    return a === b || MISHEARD[got] === PROPER.get(want) && got in MISHEARD || vowelOut(a, b);
  };
  if (match(words.join(""))) return true; // "Lee Roy"
  return words.length > 1 && match(plain(nameIn(heard)));
}

/** Does this give the name away? Spelt properly, spelt oddly, spelt out, or backwards. */
export function says(name: string, text: string): boolean {
  const want = wordsIn(name).join("");
  if (!want) return false;
  const all = SPELLINGS.find((g) => g.includes(want)) ?? [want];
  const words = wordsIn(text);
  if (words.some((w) => all.includes(w) || (want.length > 3 && w.startsWith(want)))) return true;
  const joined = words.map((w) => (w.length === 1 ? w : ` ${w} `)).join(""); // k-e-i-t-h becomes keith
  const back = [...want].reverse().join("");
  return joined.split(" ").some((run) => run.includes(want)) || words.includes(back);
}

const KNOWN = new Set([...PROPER.keys(), ...ORDER.flatMap((id) => PEOPLE[id].names.map(plain)), ...ALL_GUEST_NAMES.map(plain)]);
/** Every name we'd recognise in there, each once. */
export const knownNames = (text: string) => [...new Set(wordsIn(text).filter((w) => KNOWN.has(w)).map((w) => PROPER.get(w) ?? w))];

const FILLER = new Set(
  ("a an the this that these is it its it's was i i'm im am me my mine you your you're we us our he she him her they them who what whats " +
    "and or so but well oh ah er erm um uh umm hmm like just very really of course obviously to from with at in on up out for by as " +
    "say says said saying hello hi hey meet called call name name's names here here's there introduce introducing introduction known everyone everybody " +
    "mate friend pal neighbour neighbor boss gym next door old good dear lovely best favourite wonderful brilliant only one lad man woman guy person bloke darling love " +
    "isn't isnt innit right think maybe probably possibly definitely sure sorry no not yes yeah yep ok okay wait actually mean meant know don't dont can can't remember forgot forgotten " +
    "do does did have has had been be are let please finally partner works work lives live over across road street years thing knew course must got get go going").split(" "),
);

/** The name in "er this is my mate, um, Keith isn't it". Empty if there isn't one. */
export function nameIn(heard: string): string {
  // Whatever comes after "no, I mean" is what they settled on.
  const parts = heard.split(/\b(?:no wait|no sorry|i mean|i meant|sorry|actually|wait|no)\b/i).reverse();
  for (const part of parts) {
    const words = part.match(/[\p{L}][\p{L}'’-]*/gu)?.map((w) => w.replace(/['’]s$/, "").replace(/^['’-]+|['’-]+$/g, "")) ?? [];
    const pair = words.findIndex((w, i) => i + 1 < words.length && KNOWN.has(plain(w + words[i + 1])));
    if (pair >= 0) {
      const both = plain(words[pair]! + words[pair + 1]!);
      return title(PROPER.get(both) ?? both);
    }
    const real = words.filter((w) => w.length > 1 && !FILLER.has(plain(w).replace("’", "'")));
    const pick = real.find((w) => KNOWN.has(plain(w))) ?? real.find((w) => /^\p{Lu}\p{Ll}/u.test(w)) ?? real[0];
    if (pick) return title(pick);
  }
  return "";
}
const CORRECTS = /\b(no|not|i mean|i meant|sorry|actually|wait)\b/i;
/** Whatever they changed it to after `first`: "This is Barry... I mean Brian!" Empty if they didn't. `known` is for the ones who don't say "I mean". */
export function changedTo(heard: string, first: string, known: (name: string) => boolean): string {
  const at = [...heard.matchAll(/\p{L}[\p{L}'’-]*/gu)].findLast((w) => sameName(w[0], first));
  if (!at) return "";
  const rest = heard.slice(at.index + at[0].length), name = nameIn(rest);
  return name && (CORRECTS.test(rest) || known(name)) ? name : "";
}
/** Still asking questions when it's time to say the name: "What is on your bottle?" Trying a name out ("Is it Keith?") isn't that. */
export function asksInstead(heard: string): boolean {
  if (knownNames(heard).length) return false;
  const said = heard.trim().replace(/^((so|and|but|oh|er+|erm+|um+|uh|well|ok|okay|right|sorry|hang on|wait)[\s,.…]+)+/i, "").replace(/’/g, "'");
  return /^(what|where|when|how|why|who|which|whose)('s|'re|'d)? (?!about )\S+ \S/i.test(said)
    || /^(who|where|what)('s| is| are) (that|this|it|you|he|she)\W*$/i.test(said)
    || /^(do|does|did|can|could|would|will|have|has|are|were|shall|should|may) (you|your|i|we|they|he|she|it|the|that|this|my)\b/i.test(said)
    || /^is (there|your|the|that) \S+ \S/i.test(said)
    || /^(tell|remind|give|show) (me|us) (your|what|how|who|where|again|a)\b/i.test(said);
}

const title = (w: string) => (w[0]!.toUpperCase() + w.slice(1)).slice(0, 24);

const NOT_NAMES = new Set("christmas boxing santa monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december tesco starbucks costa english british scottish welsh irish maybe honestly anyway still what where when how why who did does are was were would could should shall will sounds something someone anything nothing lovely merry happy right quick fair ooh oooh ahh hiya blimey gosh bless cheers thanks thank plain read tell give come pop sign spell say put let look have has can could you your they that this there then here some any all rhyl mind well just looks from".split(" "));
const CUES = new Set("is it it's its was be like for not or maybe perhaps um er erm called a you're be, and".split(" "));
/** Names that are words as well, so they need their capital: "Is it may?", "Hi, will you be long?" */
const WORDS_TOO = new Set("art bill bob dale dawn dean drew faith frank gene grace grant guy harry hazel heather holly hope ivy jack jean joy june lily mark max may miles nick olive pat penny poppy ray rich rob robin rose sandy sky sue summer victor will".split(" "));
const isFirst = (word: string) => { const w = plain(word); return (FIRST_NAMES.has(w) || KNOWN.has(w)) && !NOT_NAMES.has(w) && (/^\p{Lu}/u.test(word) || !WORDS_TOO.has(w)); };
const NAME = String.raw`([\p{L}]{3,})(?![\p{L}'])`;
const ASKED_IF = new RegExp(String.raw`(?<![\p{L}'])(?:(?:is|isn't) (?:it|your name)|it's|your name(?:'s| is)|(?:are|aren't) you|you're|you are)(?: (?:called|not|really|maybe|perhaps|actually))?,? ${NAME}(?=\s*(?:$|[,.?!]|(?:isn't|then|or|and|right|by any|maybe|no|yeah|innit|again|mate)(?![\p{L}])))`, "giu");
const HELLO = new RegExp(String.raw`^\W*(?:hi|hiya|hello|hey|(?:good )?(?:morning|evening|afternoon)|alright|all right|thanks|thank you|cheers|bye|(?:merry|happy) christmas)(?: there)?[, ]+${NAME}`, "iu");
const HOW_ARE_YOU = new RegExp(String.raw`\b(?:how(?: are|'re)? (?:we|you|things)|how have you been|how's (?:it going|things|tricks|life|your \w+)|(?:are )?you (?:alright|all right|ok|okay|well)|(?:nice|good|lovely) to see you|see you)(?:,? [\p{L}']+){0,3}?(?<!\b(?:and|with|for|about|to|from|of|is|was|like|see|seen|my|your))[, ]+${NAME}\W*$`, "iu");
/** What they've called him in passing, typed any old how: "how are we today pete". Not somebody they're only talking about. */
export function calledHim(said: string): string | null {
  const t = said.replace(/’/g, "'").trim(), n = HELLO.exec(t)?.[1] ?? HOW_ARE_YOU.exec(t)?.[1] ?? new RegExp(`^\\W*${NAME}\\W*$`, "u").exec(t)?.[1];
  return n && isFirst(n) ? title(n) : null;
}

/** The names they're trying out: "Is it Mark, or Martin?" Only when it sounds like a guess. */
export function guessed(said: string): string[] {
  const straight = [...said.replace(/’/g, "'").matchAll(ASKED_IF)].map((m) => m[1]!).filter(isFirst).map(title);
  return [...new Set([...straight, ...listed(said)])];
}
function listed(said: string): string[] {
  if (!/\?|\bis it\b|\bit's\b/i.test(said)) return [];
  const out: string[] = [];
  let run = -9;
  for (const m of said.matchAll(/(?<![\p{L}'])(\p{Lu}\p{Ll}{2,})(?![\p{L}'])/gu)) {
    const word = m[1]!, before = said.slice(0, m.index).trimEnd(), cue = before.split(/\s+/).at(-1)?.toLowerCase().replace(/[.,!?…]+$/, "") ?? "";
    if (FILLER.has(plain(word)) || NOT_NAMES.has(plain(word))) continue;
    const follows = said.slice(m.index + word.length), near = m.index - run < 9; // the next in a list
    const alone = before.split(/[.?!]/).at(-1)!.trim().split(/\s+/).length <= 3; // "No, sorry, Kirsty?", but not "Did it get to Leeds?"
    if (/\b(seen|see|know|met|meet|with|about|for|from|to|and)$/i.test(before) && !out.length) continue; // "Have you seen Dave?" is about somebody else
    if (CUES.has(cue) || (alone && /^\s*\?/.test(follows)) || near) { out.push(word); run = m.index + word.length; }
  }
  return [...new Set(out)];
}
