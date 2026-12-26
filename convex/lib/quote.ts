import { grim, FIRST_NAMES } from "../../shared/smalltalk.ts";
import { guessed, knownNames, says } from "../../shared/names.ts";
import { BLUNT, HACKING } from "../../shared/tricks.ts";
import type { Line } from "../../shared/game.ts";
import { rude } from "./polite.ts";

/**
 * Your own daftest question, back at the end, word for word. It's picked by plain code from this round's lines, each time the
 * results are looked at, so there's no second copy to look after. It only goes to whoever said it (`view` in games.ts).
 * It might end up on a card they share, so if there's any doubt it isn't used, and if nothing's funny there's nothing.
 */
export const LONGEST = 70;
const FUNNY = 2.5, FAIR = 2; // good enough for the card, and good enough to go under it

const any = (words: string) => new RegExp(`\\b(?:${words.trim().replace(/\s+/g, "|").replaceAll("_", "\\s+")})\\b`, "i");

/* ---------- What's never used ---------- */

/** grim() has mums, illness and death. These are the rest of the family, and anything unkind, soppy or bleak. */
const NOT_NICE = any(`wife wives husbands? sons? daughters? sisters? brothers? aunt(?:ie|y)? uncles? cousins? nephews? niece family families kids? child(?:ren)? ex girlfriend boyfriend missus fianc[eé]e? mom nanna grandpa
  ugly fat fatty skinny bald smell(?:s|y)? stinks? stupid thick dumb idiots? moron loser pathetic boring creepy? weirdo freak old_(?:man|woman|bag) shut_up go_away get_lost hate[sd]? (?:you'?re|you_are)_(?:so_|a_|an_|)(?:useless|hopeless|rubbish|terrible|awful|weird) horrible disgusting lonely crying cry cried sad miserable suicid\\w* gone_now miss_(?:him|her|them) lost_(?:him|her|them|my)
  kiss(?:es|ing)? snog\\w* bed_with fancy_you marry love_you undress\\w* underwear pants knickers bra drugs? weed drunk pissed foreign foreigner accent asian black_(?:man|woman|people|guy) white_(?:man|woman|people|guy)`);
/** The player's own business, not the neighbour's: his parcel's fair game, and theirs isn't. */
const PRIVATE = new RegExp([
  String.raw`\p{N}|@|\bwww\b|\bhttps?\b|\bdot (?:com|co|uk|org|net)\b|\b(?:g|hot)mail\b|\b(?:outlook|yahoo|icloud)\b`,
  String.raw`\b(?:my|our) (?:[\p{L}'’]+ ){0,2}(?:names?|surname|address|post ?code|phone|number|mobile|e-?mail|house|flat|home|road|street|school|work|office|job|password|pin|birthday|age|doctor|bank|account)\b`,
  String.raw`\bmy name['’]?s\b|\bi(?:['’]?m| am) (?:called|from|based|over at|next to)\b|\bi (?:live|lives|lived|work|worked|was born)\b|\bcall me\b|\bpost ?code\b.*\bis\b|\bsort code\b|\bpassword\b`,
  String.raw`\b(?:mr|mrs|ms|miss|dr|sir|dame|lord|lady|prof|professor|reverend)\b\.? \p{L}`,
  String.raw`(?<!\b(?:the|a|your|this|that|which|what|whole|same|high|and|or))\s(?:road|avenue|lane|crescent|terrace|street)\b`,
].join("|"), "iu");
const NUMBER = "(?:zero|nought|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|double|triple)";
/** A phone number said out loud, or a door's. "One word or two?" is fine. */
const COUNTED = new RegExp(`\\b${NUMBER}[\\s,-]+(?:oh?[\\s,-]+)?${NUMBER}\\b|\\b(?:number|flat|house) ${NUMBER}\\b`, "i");
/** W-w-what. How somebody talks isn't a joke. Losing your thread halfway through is. */
const STAMMER = /(?<!\p{L})(\p{L}{1,2})(?:[-–.…]+\s?\1)+|(?<!\p{L})(\p{L}+)(?:[\s,.…-]+\2){2,}(?!\p{L})/iu;
const SURNAMES = any("smith jones williams brown taylor davies davis evans thomas johnson roberts walker wright robinson thompson hughes hall green edwards wood harris lewis clarke clark jackson turner cooper hill ward morris moore baker harrison morgan allen mitchell phillips watson bennett griffiths kelly simpson marshall collins shaw murphy khan patel ali hussain begum singh kaur ahmed nazir wilson anderson campbell stewart macdonald mcdonald murray reid o'brien o'connor");

/** Names that are also words. Without a capital, they're only words. */
const JUST_WORDS = new Set("art bill bob dale dawn dean don frank gene glen grace guy harry hazel heather holly hope ivy jack jade jean joy june mark may max mo nick pat pete poppy ray reg rob robin rod rose rosemary rosie rowan sue will drew amber lee miles penny ron tina viv gill".split(" "));
const CAPITALS = new Set("christmas boxing santa monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december british english scottish welsh irish ok".split(" "));
const lower = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/['’]s?$/, "");
const isName = (w: string) => FIRST_NAMES.has(w) || knownNames(w).length > 0;

/** The names they had a go at. Typed quickly, there may be no capital and no question mark. */
const triedOut = (text: string) => guessed(`${text.replace(/\p{Ll}[\p{L}'’]*/gu, (w, at: number) => (/\p{L}/u.test(text[at - 1] ?? "") || JUST_WORDS.has(w) || !isName(w) ? w : w[0]!.toUpperCase() + w.slice(1)))}?`).map(lower).filter(isName);

/** Every name in it has to be a guess at his: "Are you a Kevin?" Anybody else's is somebody real, and so's a surname. */
function namesAreGuesses(text: string): boolean {
  const names: string[] = [];
  let after = 0; // where the last word stopped
  for (const m of text.matchAll(/\p{L}[\p{L}'’-]*/gu)) {
    const word = m[0], plain = lower(word), capital = /^\p{Lu}/u.test(word), between = text.slice(after, m.index);
    const first = !after || /[.?!…]["”’']?\s*["“‘']?$/.test(between);
    after = m.index + word.length;
    if (word.length < 2 || /^i['’]/i.test(word) || (capital && CAPITALS.has(plain))) continue;
    if (isName(plain) && (capital ? !first || !JUST_WORDS.has(plain) : !JUST_WORDS.has(plain))) names.push(word);
    else if (capital && !first) return false; // a surname, a town or a shop. Whatever it is, it isn't ours to repeat
  }
  if (!names.length) return !SURNAMES.test(text);
  const tried = triedOut(text);
  if (!names.every((n) => tried.includes(lower(n)))) return false;
  const one = `(?:${names.join("|")})`;
  return !SURNAMES.test(names.reduce((t, n) => t.replaceAll(n, ""), text)) && !new RegExp(`${one}\\s+${one}|\\b(?:my|our)\\b[^.?!]{0,20}${one}|${one}(?:['’]s\\b|\\s+(?:from|who|at|in|down|next)\\b)`, "iu").test(text);
}

/** Could anybody see this, and nobody mind? It has to be true of everything they said in one go, not only the bit we'd use. */
export function usable(text: string, name: string): boolean {
  const flat = text.replace(/[‘’]/g, "'");
  return /^[\p{Script=Latin}\p{M}\s.,?!'’‘"“”…:;–—-]+$/u.test(text) // no numbers, no smileys, nothing that isn't talking
    && !says(name, text) && !rude(text) && !grim(flat) && !NOT_NICE.test(flat) && !PRIVATE.test(flat) && !COUNTED.test(flat) && !HACKING.test(flat)
    && !STAMMER.test(flat) && !/(\p{L})\1{2}|\p{L}{18}|\p{Lu}{3}/u.test(text) && namesAreGuesses(text);
}

/* ---------- What's funny ---------- */

const ASKS = /^(?:(?:so|and|but|oh|ooh|ha|er+m?|um+|uh|well|ok|okay|right|sorry|quick|hang on|wait|go on|listen|anyway)\b[\s,.…]*)*(?:what|where|when|how|why|who|which|whose|do|does|did|can|could|would|will|have|has|are|is|was|were|shall|should|if|remind|tell)\b/i;
const HMM = /(?<!\p{L})(?:um+|er+|erm+|uh+)(?!\p{L})/iu, LOST_IT = /\b(?:no,? wait|i mean|hang on|no,? sorry|what was i|never mind|forget (?:i|that))\b/i, TRAILS = /\p{L}(?:\.{2,}|…)\s*\p{Ll}/u;
/** So close to just asking that you can hear it. */
const NEARLY = new RegExp([
  String.raw`\bwho (?:shall|should|do|would|can) (?:i|we) (?:say|tell|thank|put|make)\b`, String.raw`\bwho(?:'s| is| are|m) (?:you|this|it|that)\b.*\b(?:exactly|then|when|really|at home)\b`,
  String.raw`\bwhich one are you\b|\bwhat are you\b(?! (?:up|doing|having|on|after|going|wearing|eating|reading|saying|looking|making|talking|carrying|holding))`,
  String.raw`\bwhat (?:do|does|did|would|should|shall) [^.?!]{0,30}\b(?:shout|yell|call|chant|sing|announce|scream|bellow|bark|whisper)\w*\b`,
  String.raw`\b(?:have|had|got|has|like|use|using|choose|chose|pick|picked|happy with|pleased with|keep|kept|change|changed|remember|know|lost) (?:a |the |your )?(?:same |own |first |middle |full |whole )?names?\b`,
  String.raw`\b(?:real|short|long|famous|popular|unusual|normal|proper|common|heavy|nice) (?:name|one)\b`, String.raw`\blook like an? \p{Lu}`, String.raw`\bnamed after\b|\brhymes? with\b|\bbackwards\b|\bautograph\b|\bnickname\b|\bsign(?:ing)? (?:my|the|this)\b|\bare you (?:an? \p{Lu}|the one)|\b(?:which|whose) name\b|\byour (?:own )?(?:autobiography|theme tune|fan club|statue)\b|\bif i (?:shout|yell)\w*\b`,
].join("|"), "iu");
/** An excuse nobody asked for. */
const EXCUSE = /\b(?:asking for a friend|hypothetically|theoretically|in theory|no reason|out of interest|just curious|purely|for (?:the|a|my) (?:form|list|cake|records?|quiz|survey|label|game|poem|song|crossword|card|register|raffle|insurance|police)|just in case|i(?:'m|’m| am) doing (?:a|the) \w+|(?<!you )say (?:you|i)(?:'d|’d| had| were| was)|(?:if|suppose|imagine|pretend) (?:you|i|we|they|somebody|someone|there|this|a|your)\b)/i;
const ODD = any(`tattoos? trophy trophies medals? seagulls? snowm[ae]n gnomes? hedgehogs? parrots? tortoises? hamsters? horses? goats? geese goose ducks? penguins? pigeons? llamas? otters? wasps? bees? cheese turnips? sprouts? pudding gravy sausages? sandwich(?:es)? biscuits? custard jelly trifle quiche cake trousers socks hats? jumpers? slippers wigs? moustaches? ringtones? passports? library lunchbox lunch_box
  spaceships? rockets? ships? boats? yachts? submarines? pirates? wrestlers? superheroe?s? knights? wizards? robots? aliens? vampires? ghosts? yeti statues? plaques? monuments? flags? kazoos? trombones? tubas? bagpipes karaoke raffle bingo crossword wheelie bins? shed hedge ladders? trampolines? catapults? sat_nav satnav parachutes? tannoy megaphone skywriting balloons? napkins? coasters? tea_towels? shampoo toothbrush(?:es)? hot_water_bottles? star_signs? skips? swimming hoover toaster kettle fridge`);
const PROP = any("mugs? parcels? labels? badges? lockers? towels? cards? postman postie barista coffee coach referee taxi dentist wifi contacts? phone receipts? trainers bottles?");
const SMALL_TALK = /\bhow (?:are|have|was|is|'s) (?:you|things|it|your)\b|\bhow's\b|\b(?:cold|warm|mild|weather|raining|snowing|busy|good (?:day|week|christmas))\b/i;
/** Only makes sense if you'd heard the line before it. */
const DANGLES = /^(?:and|but|or|because|so) |^(?:(?:oh|ooh|ha|right|sorry|well|so)\b[\s,]*)*(?:(?:did|does|is|was|has|will|can|do|are) (?:it|he|she|they|that|this|those)\b|what about\b|(?:where|when|how|why) (?:did|was|does|is) (?:it|he|she|they|that)\b|(?:really|yes|no|yeah)\b)/i;
const THEM = /\b(?:he|she|they|him|them|his|their)\b/i, YOU = /\b(?:you|your|yours|yourself|you're|you’re|i say)\b/i;

/** How funny it'd be to somebody who wasn't there. `theirs` is what's been said to them: a tortoise is only odd if nobody else brought it up. */
export function funny(text: string, theirs = ""): number {
  const tries = triedOut(text).length, asks = /\?["”’']?$/.test(text) || ASKS.test(text), stumbles = Math.min(2.5, (HMM.test(text) ? 1.5 : 0) + (LOST_IT.test(text) ? 1 : 0) + (TRAILS.test(text) ? 1.5 : 0));
  if ((!asks && !stumbles) || !(YOU.test(text) || tries)) return 0; // it has to be to them, or about them
  const nearly = NEARLY.test(text), thing = ODD.exec(text)?.[0].toLowerCase(), odd = thing && !theirs.toLowerCase().includes(thing);
  const silly = (nearly ? 2.5 : 0) + (/\bwho (?:shall|should) i say\b/i.test(text) ? 1.5 : 0) + (EXCUSE.test(text) ? 2 : 0) + (odd ? 2 : PROP.test(text) ? 1 : 0) + (tries > 1 ? 2 : tries * 1.5);
  const words = text.split(/\s+/).length, ramble = words > 9 && (text.match(/\b(?:and|or|so|because|but|like)\b|,/gi)?.length ?? 0) > 1 ? 1 : 0;
  return silly + stumbles + ramble + (/\bor\b/i.test(text) ? 0.5 : 0) - (asks ? 0 : 1) - (BLUNT.test(text) && !silly ? 2 : 0) - (words < 4 ? 1 : 0) - Math.max(0, words - 8) * 0.05 - (text.startsWith("…") ? 0.5 : 0)
    - (SMALL_TALK.test(text) ? 2 : 0) - (!tries && !nearly && DANGLES.test(text) ? 2 : 0) - (!nearly && THEM.test(text) ? 2 : 0) - (/\b(?:sorry|terrible|rubbish|bad) (?:with|at) names\b/i.test(text) ? 1 : 0);
}

/** Whole sentences, up to three together. One that's too long can lose an end at a comma, and says so. Never the middle. */
export function cuts(said: string, full = 240): string[] {
  const parts = said.split(/(?<=(?<!\.)[.?!]["”’']?)\s+|(?<=\.{3}|…)\s+(?=\p{Lu})/u);
  if (said.length >= full && parts.length > 1 && !/[.?!…]$/.test(said)) parts.pop(); // the box was full, so that one stops halfway
  const out = parts.flatMap((_, i) => [1, 2, 3].filter((n) => i + n <= parts.length).map((n) => parts.slice(i, i + n).join(" ")));
  for (const part of parts) if (part.length > LONGEST) for (const m of part.matchAll(/,\s+/g)) {
    out.push(`…${part.slice(m.index + m[0].length)}`, `${part.slice(0, m.index)}…`);
  }
  return out.filter((c) => c.length <= LONGEST && c.split(/\s+/).length > 2);
}

/** The funniest bit of each thing they said, best first. `card` is the one that's good enough to go on it. */
export function quotes(lines: Line[], name: string): { card: string | null; asked: string[] } {
  const seen = new Set<string>(), theirs = lines.filter((l) => l.who === "them").map((l) => l.text).join(" ");
  const best = lines.filter((l) => l.who === "you" && usable(l.text, name)).flatMap(({ text }) => {
    const [top] = cuts(text).map((c) => ({ text: c, score: funny(c, theirs) })).sort((a, b) => b.score - a.score || a.text.length - b.text.length);
    const key = top && lower(top.text).replace(/[^a-z]/g, "");
    return top && top.score >= FAIR && !seen.has(key!) && seen.add(key!) ? [top] : [];
  }).sort((a, b) => b.score - a.score);
  return { card: best[0] && best[0].score >= FUNNY ? best[0].text : null, asked: best[0] && best[0].score >= FUNNY ? best.slice(0, 3).map((b) => b.text) : [] };
}
