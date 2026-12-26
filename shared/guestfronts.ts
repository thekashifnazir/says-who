/** Christmas cards from people you've made up. What they love goes in the title, joined on by plain code: nothing here's written by AI. */
import type { CardView, GuestSeen, Who } from "./game.ts";

/** Any card, whoever it's from. */
export type AnyCard = Omit<CardView, "person"> & { person: Who; guest?: GuestSeen };

/** For anything that won't go in a title, or shouldn't. */
export const PLAIN_TITLE = "Love from the Doorstep";
/** One by the tree, one in a wreath, one with fireworks. */
export const GUEST_FRONTS = 3;
const LONGEST = 24; // any longer, and it's too small to read across a room

const RUDE = /fuck|cunt|wank|twat|bollock|hitler|porn|masturbat|nigg|paki(?!stan)|shag(?!gy)/;
const NOT_HERE = /^(shits?|shite|arses?|ass|asses|bums?|bastards?|bitch(es)?|sluts?|whores?|cocks?|dicks?|knobs?|tits?|boobs?|bottoms?|willy|willies|penis(es)?|vaginas?|poos?|poop|piss|turds?|crap|sex|sexy|nudes?|nudity|nudism|naked|kink|strip|strippers?|drugs?|weed|cocaine|cannabis|heroin|guns?|knife|knives|bombs?|weapons?|wars?|murders?|killing|death|dead|dying|funerals?|graves?|graveyards?|cemetery|cemeteries|corpses?|taxidermy|cancer|illness|hospitals?|suicide|nazis?|god|jesus|christ|christmas|bible|church|churches|prayer|religion|politics|brexit|blood|torture|hunting|gambling|grandmas?|mamas?|nans?|mums?|dads?|babies|baby|children|kids?|girls?|boys?|women|men|feet|foot)$/;
const SMALL = new Set("a an and at by for from in of on or the to with".split(" "));
/** Baking comes from bake, but knitting doesn't come from knite. There's no rule for it, so here they are. */
const ENDS_IN_E = new Set("bak hik cycl danc skat rid driv div juggl writ rac bik wrestl carv fenc whittl tim puzzl gam doodl voic trampolin glid kit".split(" "));
const IE = new Set("movies cookies pies ties selfies brownies hoodies zombies smoothies collies veggies calories budgies genies pixies wellies birdies".split(" "));
/** They look like more than one of something, and aren't. */
const ONE = new Set("chess bus gas tennis maths physics gymnastics athletics aerobics pilates news billiards cactus octopus platypus moss glass brass grass bass lens canvas dress electronics ceramics economics mathematics robotics texas paris".split(" "));
const ODD: Record<string, string> = { darts: "dart", bagpipes: "bagpipe", dominoes: "domino", wolves: "wolf", potatoes: "potato", tomatoes: "tomato", geese: "goose", mice: "mouse", caving: "cave", sculpting: "sculpt" };

/** "Ferrets" to "ferret", "baking" to "bake": the bit that goes in front of "mas". */
export function stem(word: string): string {
  const w = word.toLowerCase();
  if (Object.hasOwn(ODD, w)) return ODD[w]!;
  if (w.length > 5 && w.endsWith("ing") && !/^(string|spring|wellbeing|viking|bling|starling|sterling|pudding|wedding|duckling)$/.test(w)) {
    const base = w.slice(0, -3);
    return ENDS_IN_E.has(base) ? `${base}e` : /([bdgmnprt])\1$/.test(base) ? base.slice(0, -1) : /[aeiouy]/.test(base) ? base : w;
  }
  if (ONE.has(w) || !w.endsWith("s") || w.length < 4 || /(ss|us|is)$/.test(w)) return w;
  if (w.endsWith("ies")) return IE.has(w) ? w.slice(0, -1) : `${w.slice(0, -3)}y`;
  return /(ches|shes|sses|xes|zzes|buses)$/.test(w) ? w.slice(0, -2) : w.slice(0, -1);
}

const shouted = (w: string) => /^\p{Lu}{2,}$/u.test(w);
const cap = (w: string, i: number) => (shouted(w) ? w : i && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w.replace(/^\p{Ll}/u, (l) => l.toUpperCase()));
const fine = (text: string) => { const words = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/[a-z]+/g) ?? []; return words.length > 0 && !RUDE.test(words.join("")) && !words.some((w) => NOT_HERE.test(w)); };

/** What they love, in words that'll go on a card. None, if it won't. */
export function loved(love: string | undefined): string[] {
  const text = (love ?? "").replace(/[’‘`]/g, "'").replace(/[.!,;:]+$/g, "").replace(/\s+/g, " ").trim();
  return text.length <= 40 && /^[\p{Script=Latin}\d][\p{Script=Latin}\d '&-]*$/u.test(text) && /\p{L}/u.test(text) && !/(^| )\p{L} (.* )?\p{L}( |$)/u.test(text) && fine(text) ? text.split(" ") : [];
}

/** The title, from what they love and which of the three it is. */
export function guestTitle(love: string | undefined, front: number): string {
  const words = loved(love), last = words.at(-1) ?? "", which = front % GUEST_FRONTS;
  if (!last || SMALL.has(last.toLowerCase())) return PLAIN_TITLE;
  const could = which ? [words.map(cap).join(" "), cap(last, 0)].map((w) => `${which === 1 ? "Season’s" : "Happy New"} ${w}`) : /\p{L}$/u.test(last) ? [`Merry ${shouted(last) ? last : cap(stem(last), 0)}mas`] : [];
  // Stuck together, two harmless halves can make something else, so it's looked at again.
  return could.map((t) => t.replace(/'/g, "’")).find((t) => t.length <= LONGEST && fine(t.replace(/^(Merry|Season’s|Happy New) /, ""))) ?? PLAIN_TITLE;
}

/** For anybody who can't see it. */
export function guestSays({ title, look, they }: GuestSeen, front: number): string {
  const what = loved(look.love).join(" ") || "good cheer", them = they === "he" ? "him" : they === "she" ? "her" : "them";
  return [`${title} next to a Christmas tree, all about ${what}`, `${title} looking out of a Christmas wreath, with ${what} all round ${them}`, `${title} in the snow, under fireworks for ${what}`][front % GUEST_FRONTS]!;
}

/** Never the one they had last time, whoever that was from. `had` is newest first. */
export function nextGuestFront(had: number[], random: () => number): number {
  const from = Array.from({ length: GUEST_FRONTS }, (_, i) => i).filter((i) => i !== had[0]);
  return from[Math.floor(random() * from.length)]!;
}
