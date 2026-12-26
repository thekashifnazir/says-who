/**
 * Hand-made stand-ins with the same names and shapes as the real ones on branch guest-brain, so everything runs from start
 * to finish till they arrive. When they do, theirs replaces this whole file.
 */
import type { AskModel } from "./ai.ts";
import type { Guest, GuestLook } from "./guest.ts";
import { PEOPLE } from "./people.ts";

/** `say` is the kind way of putting it. `instead` is what to ask for if they'd like the one we suggest. */
export type Sorry = { say: string; instead: string };
export class NotThem extends Error { say: string; instead: string; constructor({ say, instead }: Sorry) { super(say); this.say = say; this.instead = instead; } }

/** Just what they love, with nothing about who they are. */
export function keenOn(words: string): string {
  const said = /\b(?:into|loves?|likes?|mad (?:about|on)|obsessed with|collects?|always on about|keen on)\s+([^.,!?;]+)/i.exec(words)?.[1] ?? words.split(/[.!?]/).filter((s) => s.trim())[1] ?? "";
  return said.replace(/\b(?:his|her|their|my|the)\b/gi, "").replace(/\s+/g, " ").trim().toLowerCase().slice(0, 40);
}
const FAMILY = /\b(mum|mummy|dad|nan|nana|gran|grandad|grandma|uncle|aunt|auntie|aunty|brother|sister|son|daughter|wife|husband|girlfriend|boyfriend|partner|cousin|baby)\b/i;
const HEAVY = /\b(ill|cancer|died|dead|dying|funeral|sex\w*|gun|kill\w*|god|church|muslim|jewish|black|wheelchair)\b/i;
export function refuses(words: string): Sorry | null {
  const fine = HEAVY.test(words) ? "" : keenOn(words), instead = `My dentist. Really into ${fine || "ferrets"}.`;
  if (HEAVY.test(words)) return { say: "Let’s keep it light. How about your dentist, who’s into ferrets?", instead };
  if (FAMILY.test(words)) return { say: `Not family. How about your dentist, also into ${fine || "ferrets"}?`, instead };
  return null;
}

const one = <T>(list: readonly T[], chance: () => number) => list[Math.floor(chance() * list.length)]!;
function somebody(title: string, keen: string, look: Partial<GuestLook>, they: Guest["they"], bits: string[]): Guest {
  return {
    title, line: `Really into ${keen}.`, they, voice: "", name: "",
    look: { head: "round", hair: "short", hat: "none", face: "none", top: "jumper", holds: "bag", pet: "none", skin: 2, hairColour: 1, topColour: 3, love: keen, ...look },
    manner: `Warm and a bit distracted. Brings everything back to ${keen}.`,
    bits, hellos: ["Hello! Only me."], openers: [`Hello! I was only passing, and I thought, who'd like to hear about ${keen}?`],
    places: [{ place: "the badge on my coat", trick: "label", hint: "" }, { place: "the shout across the waiting room", trick: "call", hint: "" }],
    cards: {
      right: [`You remembered! I've told everybody at ${keen} club. Love from {name}`], wrong: ["I did wonder who you were waving at. Love from {called}, apparently"],
      caught: [`You could have asked. I'd have said, and then gone on about ${keen}. Love from {name}`], silent: ["Lovely quiet, that. Love from {name}, since you didn't say"],
    },
  };
}
export const READY_GUESTS: Guest[] = [
  somebody("Your dentist", "ferrets", { top: "whitecoat", face: "glasses", hair: "bun", pet: "ferret", holds: "clipboard" }, "she", ["you've named every ferret after a tooth"]),
  somebody("Your bus driver", "opera", { top: "uniform", hat: "cap", face: "moustache", head: "square", holds: "umbrella" }, "he", ["you hold the high notes at red lights"]),
  somebody("Someone from choir", "drones", { hair: "curly", holds: "book", head: "tall" }, "they", ["you've filmed the whole choir from above"]),
  somebody("The caretaker", "baking", { top: "overalls", holds: "tray", face: "beard", head: "pear" }, "he", ["you keep a sourdough in the boiler room"]),
  somebody("Your postie", "crosswords", { top: "hivis", holds: "parcel", hair: "long" }, "she", ["you're stuck on seven down"]),
];
const last = (g: Guest) => g.title.toLowerCase().split(" ").at(-1)!;
export const nearest = (words: string): Guest => READY_GUESTS.find((g) => words.toLowerCase().includes(last(g))) ?? READY_GUESTS[0]!;

export async function makeGuest(words: string, _ask: AskModel, chance: () => number = Math.random): Promise<Guest> {
  const who = words.split(/[.,!?]| who | she | he /i)[0]!.replace(/^\s*(my|the|a|our)\s+/i, "").trim().toLowerCase().slice(0, 30) || "dentist";
  const like = nearest(words);
  return somebody(`Your ${who}`, keenOn(words) || "ferrets", { ...like.look, love: keenOn(words) || "ferrets" }, one(["he", "she"] as const, chance), like.bits);
}
const NAMES = { he: PEOPLE.neighbour.names, she: PEOPLE.boss.names };
export function nameFor(guest: Pick<Guest, "they">, used: readonly string[]): string {
  const all = guest.they === "they" ? [...NAMES.he, ...NAMES.she] : NAMES[guest.they], fresh = all.filter((n) => !used.includes(n));
  return one(fresh.length ? fresh : all, Math.random);
}
