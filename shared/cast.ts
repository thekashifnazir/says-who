/** The voices for people you've made up. Fourteen characters, each with a way of talking, and nothing about jobs or where anybody's from. */
import type { Guest } from "./guest.ts";

type Part = { /** For whoever writes for them. */ is: string; they: "he" | "she"; /** Told to the voice after the mood, so it stays in character. */ how: string; /** Words about how somebody talks that suit it. */ suits: string };
export const CAST = {
  dry: { is: "Low, flat and unimpressed. Secretly kind.", they: "she", how: "deadpan", suits: "dry|deadpan|flat|blunt|unimpressed|sarcastic|wry|droll" },
  giddy: { is: "High and breathless, always about to giggle.", they: "she", how: "giddy", suits: "giddy|excit\\w*|giggl\\w*|bubbly|breathless|thrilled|enthusiastic|bouncy|gush\\w*" },
  weary: { is: "Soft and sighing. It's been a long day since 1998.", they: "he", how: "wearily", suits: "wear\\w*|tired|sigh\\w*|gloomy|glum|long-suffering|resigned|mournful|slow\\w*" },
  grand: { is: "Rich and theatrical, delighted by the sound of itself.", they: "he", how: "grandly", suits: "grand\\w*|theatrical\\w*|pompous|poetic|flowery|formal\\w*|proud\\w*" },
  whispery: { is: "Hushed and confiding. Everything's a delicious secret.", they: "she", how: "hushed, confiding", suits: "whisper\\w*|quiet\\w*|hushed|gentle|gently|soft\\w*|soothing|confid\\w*|calm\\w*" },
  booming: { is: "Huge and hearty, with no idea how loud it is.", they: "he", how: "heartily", suits: "boom\\w*|loud\\w*|hearty|heartily|shout\\w*|big voice" },
  shy: { is: "Light and hesitant. A bit surprised to be talking at all.", they: "he", how: "shyly", suits: "shy|shyly|hesitant|timid|apolog\\w*|sorry|awkward\\w*|bashful|mumbl\\w*" },
  brisk: { is: "Quick, bright and organised. Halfway to the next thing.", they: "she", how: "brisk, bright", suits: "brisk\\w*|quick\\w*|organised|busy|efficient|no-nonsense|bossy|practical|hurr\\w*" },
  gravelly: { is: "Old, crackly and twinkly. A born storyteller.", they: "he", how: "mischievous", suits: "gravelly|crackly|mischiev\\w*|twinkl\\w*|stor(y|ies|yteller)|cheeky|rambl\\w*" },
  sunny: { is: "Warm and rolling, with a chuckle under every word.", they: "she", how: "warmly, amused", suits: "sunny|warm\\w*|chuckl\\w*|motherly|kind\\w*|cheer\\w*|comforting" },
  precise: { is: "Light, polite and exact. Quietly delighted by details.", they: "he", how: "politely, precise", suits: "precise\\w*|exact\\w*|polite\\w*|careful\\w*|detail\\w*|fuss\\w*|technical|measured" },
  nervy: { is: "Fast and flustered, overthinking out loud.", they: "she", how: "flustered", suits: "nerv\\w*|anxious\\w*|fluster\\w*|fast|worr\\w*|chatty|overthink\\w*|jumpy|panick\\w*" },
  jolly: { is: "Deep and generous, and very pleased to see you.", they: "he", how: "jolly", suits: "jolly|jovial|laugh\\w*|friendly|cheer\\w*|generous|merry|warm\\w*" },
  secretive: { is: "Smoky and mysterious. Small things are enormous news.", they: "she", how: "mysterious, amused", suits: "myster\\w*|secret\\w*|dramatic\\w*|conspir\\w*|intense\\w*|knowing\\w*|gossip\\w*" },
} as const satisfies Record<string, Part>;
export type CastId = keyof typeof CAST;
export const CAST_IDS = Object.keys(CAST) as CastId[];
export const isCast = (id: string | undefined): id is CastId => id !== undefined && Object.hasOwn(CAST, id);

/**
 * Whose voice they get: one that suits how they talk, or any of them if nothing does. It only looks at `they` and `manner`, never at
 * the title or what they're into, so a job can't pick a voice. `not` is whoever they've met lately.
 */
export function voiceFor({ they, manner }: Pick<Guest, "they" | "manner">, chance: () => number = Math.random, not: string[] = []): CastId {
  const all = CAST_IDS.filter((id) => they === "they" || CAST[id].they === they), fresh = all.filter((id) => !not.includes(id)), could = fresh.length ? fresh : all;
  const fits = could.map((id) => [id, manner.match(new RegExp(`(?<!\\b(not|never|isn't|hardly)( \\w+)? )\\b(${CAST[id].suits})\\b`, "gi"))?.length ?? 0] as const), most = Math.max(...fits.map(([, n]) => n));
  const best = fits.filter(([, n]) => n === most).map(([id]) => id);
  return best[Math.min(best.length - 1, Math.floor(chance() * best.length))]!;
}
