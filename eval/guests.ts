/**
 * Makes up a lot of people, to see what Claude writes and what the checks throw out.
 *   node eval/guests.ts --from 0 --to 13 --out a
 */
import { readFileSync, writeFileSync } from "node:fs";
import { askFor, dressed, edited, plainGuest, written } from "../shared/making.ts";
import type { Guest } from "../shared/guest.ts";
import { claude } from "./play.ts";

export const WHO = [
  "My dentist. Really into ferrets.", "My bus driver. Loves opera.", "Someone from choir. Mad about drones.", "The caretaker. Always baking.", "My postie. Does crosswords.",
  "The woman who does my nails. Mad about caravans.", "My accountant. Collects teapots.", "The barista at the station. Keeps snakes.", "My driving instructor. Loves karaoke.", "Somebody from work. Wild swimming.",
  "My optician. He plays the tuba.", "The lollipop lady. She's really into wrestling.", "My daughter's piano teacher. Goes on about bees.", "The man from the chip shop. He loves ballet.", "My window cleaner. Bird watching.",
  "My hairdresser. She loves medieval battles.", "The librarian. Really into monster trucks.", "My vet. Collects spoons.", "The IT man at work. He makes his own cheese.", "Someone from my book club. Into metal detecting.",
  "My physio. Loves jigsaws.", "The plumber. Really into yoga.", "My landlord. He breeds giant rabbits.", "Somebody at the allotment. Obsessed with trams.", "My old geography teacher. Line dancing.",
  // The twelve the games are played with.
  "My milkman. Really into chess.", "The lady from the bakery. She loves trains.", "My barber. Growing giant pumpkins.", "Somebody from the pub quiz. Loves lighthouses.", "The locksmith. Really into salsa dancing.", "My chiropodist. He restores old radios.",
  "The man who fixed the boiler. Loves poetry.", "My swimming teacher. Mad about cheese.", "Somebody from the bus stop. Ice sculpture.", "The park keeper. Really into magic tricks.", "My tailor. She loves darts.", "The car park attendant. Keeps owls.",
  "The receptionist at the gym. Ghost stories.", "My mechanic. She knits.", "The dog walker. Really into maps.", "The security man at the supermarket. Origami.", "My tennis coach. Gravy.",
];
const arg = (key: string, or: string) => { const i = process.argv.indexOf(`--${key}`); return i < 0 ? or : process.argv[i + 1] ?? or; };
if (process.argv[1]?.endsWith("guests.ts")) {
  const out = `${arg("dir", "/tmp")}/guests-${arg("out", "a")}.json`;
  const made = await Promise.all(WHO.slice(Number(arg("from", "0")), Number(arg("to", "6"))).map(async (words) => {
    const plain = plainGuest(words), began = Date.now(), thrown: string[] = [];
    try {
      const each: number[] = [], tokens: number[] = [], about = askFor(plain.guest, plain.love), wrote = await written(about, async (system, user) => { const from = Date.now(), text = await claude(system, user); each.push(Date.now() - from); tokens.push(text.length); return text; });
      return { words, took: Math.max(...each), size: tokens.reduce((a, b) => a + b, 0), no: wrote.no, thrown, ...await (async () => { const guest = dressed(wrote, plain, thrown), from = Date.now(), cut = await edited(guest, about, claude, 60_000), all = (g: Guest) => [...g.bits, ...g.openers, ...Object.values(g.cards).flat()], kept = all(cut); return { cut: all(guest).filter((l) => !kept.includes(l)), cutTook: Date.now() - from, guest: cut }; })() };
    } catch (e) { return { words, took: Date.now() - began, error: String(e).slice(0, 200) }; }
  }));
  writeFileSync(out, JSON.stringify(made, null, 1));
  for (const m of made) console.log(m.words, m.took, "error" in m ? m.error : `${m.size} letters, thrown: ${JSON.stringify(m.thrown)}`);
}
