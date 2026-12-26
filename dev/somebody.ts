import { FACES, HAIRS, HATS, HEADS, HOLDS, PETS, TOPS, kind, type GuestLook } from "../shared/guest";

const LOVES = ["ferrets", "opera", "drones", "baking", "crosswords", "steam trains", "bees", "karaoke", "Morris dancing", "pigeons"];
/** Anybody at all, and the same one every time for the same number. */
export function somebody(seed: number): GuestLook {
  let s = seed * 0x9e3779b9;
  const chance = (n: number) => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return Math.floor((((t ^ (t >>> 14)) >>> 0) / 2 ** 32) * n); }, pick = <X,>(a: readonly X[]) => a[chance(a.length)]!;
  return kind({ head: pick(HEADS), hair: pick(HAIRS), hat: pick(HATS), face: pick(FACES), top: pick(TOPS), holds: pick(HOLDS), pet: pick(PETS), skin: chance(6) as 0, hairColour: chance(6) as 0, topColour: chance(8) as 0, love: pick(LOVES) });
}
