/** Names for people who've been made up. Code picks one by chance: never from what they do or what they like. */
import type { Guest } from "./guest.ts";
import { PEOPLE } from "./people.ts";

type Names = { /** An everyday word it sounds a bit like, if there is one. */ sounds: Record<string, string | null>; /** Syllables. */ beats: Record<string, number> };
const { neighbour, gym, boss } = PEOPLE;
/** The same rules as people.ts: none that's an everyday word, and none starting with A or I. */
export const GUEST_NAMES: Record<Guest["they"], Names> = {
  he: { sounds: { ...neighbour.sounds, ...gym.sounds }, beats: { ...neighbour.beats, ...gym.beats } },
  she: {
    sounds: { ...boss.sounds, Tamsin: "damson", Paulette: "roulette", Colette: "omelette", Lorna: "sauna", Noreen: "submarine", Ruth: "tooth", Nadine: "sardine", Rukhsana: "banana" },
    beats: { ...boss.beats, Tamsin: 2, Paulette: 2, Colette: 2, Lorna: 2, Noreen: 2, Ruth: 1, Nadine: 2, Rukhsana: 3 },
  },
  they: {
    sounds: { Jules: "tools", Frankie: "hanky", Charlie: "barley", Billie: "chilli", Morgan: "organ", Jordan: "warden", Casey: "lacy", Noor: "drawer", Max: "snacks" },
    beats: { Jules: 1, Frankie: 2, Charlie: 2, Billie: 2, Morgan: 2, Jordan: 2, Casey: 2, Noor: 1, Max: 1 },
  },
};
export const namesFor = (they: Guest["they"]) => Object.keys(GUEST_NAMES[they].sounds);
export const ALL_GUEST_NAMES = [...new Set((["he", "she", "they"] as const).flatMap(namesFor))];
