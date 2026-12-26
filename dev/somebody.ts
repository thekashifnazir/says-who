import { FACES, HAIRS, HATS, HEADS, HOLDS, PETS, TOPS, type GuestLook } from "../shared/guest";

const LOVES = ["ferrets", "opera", "drones", "baking", "crosswords", "steam trains", "bees", "karaoke", "Morris dancing", "pigeons"];
/** Anybody at all, and the same one every time for the same number. */
export function somebody(seed: number): GuestLook {
  let s = (seed + 1) * 7919; for (let i = 0; i < 4; i++) s = (s * 1664525 + 1013904223) >>> 0;
  const chance = (n: number) => { s = (s * 1664525 + 1013904223) >>> 0; return Math.floor((s / 2 ** 32) * n); }, pick = <X,>(a: readonly X[]) => a[chance(a.length)]!;
  return { head: pick(HEADS), hair: pick(HAIRS), hat: pick(HATS), face: pick(FACES), top: pick(TOPS), holds: pick(HOLDS), pet: pick(PETS), skin: chance(6) as 0, hairColour: chance(6) as 0, topColour: chance(8) as 0, love: pick(LOVES) };
}
