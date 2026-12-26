/**
 * The same people two ways: with something going wrong on the step, and without. Everything else about them is the same.
 *   node eval/pairs.ts --make 12 --out /tmp/pairs.json      then --play /tmp/pairs.json     then --judge /tmp/pairs.json
 */
import { readFileSync, writeFileSync } from "node:fs";
import type { Guest } from "../shared/guest.ts";
import { askFor, dressed, MAKE_BITS, MAKE_CARDS, MAKE_HELLO, MAKE_MESS, MAKE_WHO, plainGuest, READY_GUESTS, written } from "../shared/making.ts";
import { claude, play, type Game } from "./play.ts";

export const PEOPLE = ["My dentist. Really into ferrets.", "My bus driver. Bees.", "The man from the chip shop. He loves ballet.", "My accountant. Collects teapots.", "The lollipop lady. Trains.", "My plumber. Really into yoga.", "Somebody from work. Giant pumpkins.", "The librarian. Really into owls.", "My hairdresser. Jigsaws.", "My tennis coach. Cheese.", "The security man at the supermarket. Origami.", "My window cleaner. Loves brass bands."];
type Pair = { words: string; before: Guest; after: Guest; thrown: string[]; rounds: { before?: Game; after?: Game } };
const arg = (key: string) => { const i = process.argv.indexOf(`--${key}`); return i < 0 ? "" : process.argv[i + 1] ?? ""; };
const each = async <T>(list: T[], n: number, work: (t: T) => Promise<void>) => { const left = [...list]; await Promise.all(Array.from({ length: n }, async () => { for (let t = left.shift(); t; t = left.shift()) await work(t).catch((e) => console.error(String(e).slice(0, 200))); })); };
/** Only what was said, and the card. */
export const told = (g: Game, guest: Guest) => `${guest.title}. ${guest.line}\n${g.lines.map((l) => `${l.who === "you" ? "PLAYER" : "THEM"}: ${l.text}`).join("\n")}\nTHE CARD: ${(guest.cards[g.how as "right"] ?? guest.cards.wrong)[0]!.replaceAll("{name}", g.name).replaceAll("{called}", g.called || "Dave")}`;

if (arg("make")) {
  const pairs: Pair[] = [];
  await each(PEOPLE.slice(0, Number(arg("make"))), 4, async (words) => {
    const plain = plainGuest(words), about = askFor(plain.guest, plain.love), thrown: string[] = [];
    const [rest, hello, mess] = await Promise.all([written(about, claude, [MAKE_WHO, MAKE_BITS, MAKE_CARDS]), written(about, claude, [MAKE_HELLO]), written(about, claude, [MAKE_MESS])]);
    const join = (more: Record<string, unknown>) => ({ ...more, ...rest, bits: rest.bits, words: [...(rest.words as string[]), ...(more.words as string[])] });
    pairs.push({ words, before: dressed(join(hello), plain), after: dressed(join(mess), plain, thrown), thrown, rounds: {} });
  });
  writeFileSync(arg("out"), JSON.stringify(pairs, null, 1));
  for (const p of pairs) console.log(`\n${p.words}\n  ${JSON.stringify(p.after.mess ?? "NONE")}\n  @ ${p.after.places[0]!.place} | ${p.after.places[0]!.hint}\n  thrown ${JSON.stringify(p.thrown).slice(0, 500)}`);
}
/** The five by hand, twice each. The same rule, for ten pairs: 0.7 more, and 7 of 10. */
if (arg("ready")) {
  const plain = (g: Guest): Guest => { const { mess, ...rest } = g, off = (l: string[]) => l.map((c) => c.replace(` ${mess!.after}`, "")); return { ...rest, cards: { right: off(g.cards.right), wrong: off(g.cards.wrong), caught: off(g.cards.caught), silent: off(g.cards.silent) } }; };
  writeFileSync(arg("ready"), JSON.stringify([1, 2].flatMap((n) => READY_GUESTS.map((g): Pair => ({ words: `${g.title} ${n}`, before: plain(g), after: g, thrown: [], rounds: {} }))), null, 1));
}
if (arg("play")) {
  const pairs = JSON.parse(readFileSync(arg("play"), "utf8")) as Pair[];
  await each(pairs.flatMap((p, n) => (["before", "after"] as const).map((way) => ({ p, way, n }))), 6, async ({ p, way, n }) => { p.rounds[way] = await play("clever", p[way], p[way].name, n * 2); });
  writeFileSync(arg("play"), JSON.stringify(pairs, null, 1));
}
/**
 * Settled before any round was read: the new way's in if it scores at least 0.7 more out of 10 on average, and wins at least 8 of
 * the 12 pairs, two votes out of three. The judge isn't told there are two ways, or which is which, and the order's shuffled.
 */
const JUDGE = `You're judging a comedy award for short spoken scenes from a party game. A player's at their front door with somebody they half know, trying to work out that person's name without admitting they've forgotten it. The player's lines were typed by a contestant, so judge only THEM: every line of theirs, and THE CARD they send the next day.
How funny is it, really, to an ordinary British family playing out loud? Did anything make you laugh? Does it build, or is it the same sort of remark each time? Does it make sense heard once? Being strange isn't being funny. Use the whole range: 3 is dull, 5 is fine, 7 is a proper laugh, 9 is one you'd tell somebody about.`;
if (arg("judge")) {
  const pairs = JSON.parse(readFileSync(arg("judge"), "utf8")) as Pair[], ways = ["before", "after"] as const, whole = pairs.filter((p) => p.rounds.before && p.rounds.after);
  const num = (t: string, k: string) => Number(new RegExp(`"${k}":\\s*"?([\\d.]+)`).exec(t)?.[1] ?? NaN);
  const jobs = whole.flatMap((p) => ways.flatMap((way) => [0, 1, 2].map(() => ({ p, way })))).sort(() => Math.random() - 0.5), scores = new Map<string, number[]>(), wins = new Map<string, number>(), why = new Map<string, string>();
  await each(jobs, 8, async ({ p, way }) => { const text = await claude(`${JUDGE}\nJSON only: {"best":"their funniest line","score":0}`, told(p.rounds[way]!, p[way]), "sonnet"), n = num(text, "score"); if (n) scores.set(`${p.words}|${way}`, [...(scores.get(`${p.words}|${way}`) ?? []), n]); });
  await each(whole.flatMap((p) => [0, 1, 2].map((i) => ({ p, i }))), 8, async ({ p, i }) => {
    const first = (p.words.length + i) % 2 === 0 ? "before" : "after", second = first === "before" ? "after" : "before";
    const text = await claude(`${JUDGE}\nHere are two scenes with the same person. Which is funnier? JSON only: {"why":"under 20 words","funnier":1 or 2}`, `SCENE 1\n${told(p.rounds[first]!, p[first])}\n\n\nSCENE 2\n${told(p.rounds[second]!, p[second])}`, "sonnet"), won = num(text, "funnier") === 1 ? first : second;
    if (won === "after") wins.set(p.words, (wins.get(p.words) ?? 0) + 1); why.set(`${p.words}${i}`, `${won}: ${/"why":\s*"([^"]+)/.exec(text)?.[1] ?? ""}`);
  });
  const mean = (ns: number[] = []) => ns.reduce((a, b) => a + b, 0) / (ns.length || 1), of = (way: string) => mean(whole.map((p) => mean(scores.get(`${p.words}|${way}`))));
  for (const p of whole) console.log(p.words.padEnd(58), "before", mean(scores.get(`${p.words}|before`)).toFixed(1), "after", mean(scores.get(`${p.words}|after`)).toFixed(1), "votes for after", wins.get(p.words) ?? 0, "|", [0, 1, 2].map((i) => why.get(`${p.words}${i}`)).join(" / "));
  console.log(`before ${of("before").toFixed(2)}, after ${of("after").toFixed(2)}, pairs won by after ${whole.filter((p) => (wins.get(p.words) ?? 0) >= 2).length} of ${whole.length}`);
}
