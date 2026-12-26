import type { PersonId, Who } from "./game.ts";
import { nextGuestFront } from "./guestfronts.ts";

/** The Christmas cards each of them might send. `says` is for anybody who can't see it. A card keeps its number, so only ever add to the end. */
export const FRONTS: Record<PersonId, { title: string; says: string }[]> = {
  neighbour: [
    { title: "Merry Binmas", says: "A wheelie bin in a Santa hat, next to a decorated traffic cone" },
    { title: "Season’s Hedgings", says: "A hedge clipped into the shape of a reindeer, with a pair of shears beside it" },
    { title: "Yule Need to Sign", says: "A parcel with a face, stuck in the letterbox of a front door" },
    { title: "Tea’s the Season", says: "A teapot in a bobble hat, pouring a cup of tea in the snow" },
    { title: "Gnome for Christmas", says: "A garden gnome fishing through the ice, with a bauble on the hook" },
  ],
  gym: [
    { title: "Merry Liftmas", says: "A reindeer lifting a bar with a Christmas pudding on each end" },
    { title: "Brussels Muscles", says: "A Brussels sprout showing off two enormous arms" },
    { title: "Snow Pain, Snow Gain", says: "A snowman lifting a bar with a snowball on each end" },
    { title: "Yule Be Sore", says: "A gingerbread man with a plaster on his arm, holding up a candy cane" },
    { title: "Never Skip Sleigh Day", says: "A penguin in a sweatband, pushing a sleigh piled with presents" },
  ],
  boss: [
    { title: "Season’s Regards", says: "A robin with a clipboard, giving a snowman marks out of ten" },
    { title: "Let’s Circle Back", says: "A Christmas wreath in glasses, next to a calendar with a day in January ringed" },
    { title: "Merry Quarter Four", says: "A bar chart made of Christmas trees, going up, and the last one has a star" },
    { title: "Per My Last Yule", says: "An owl in a tie, holding a very long list" },
    { title: "Any Other Brrrsiness", says: "A polar bear in a tie, at a desk made of ice" },
  ],
};
/** What makes a card a different one, for the shelf: the picture, or whoever it was you made up. */
export const sort = ({ person, front = 0, code }: { person: Who; front?: number; code: string }) => (person === "guest" ? `guest ${code}` : `${person} ${front}`);
export const ALL_FRONTS = Object.values(FRONTS).reduce((n, list) => n + list.length, 0);

/** Which one comes next: the best one first, then one they haven't got, and never the one they got last time. `had` is newest first. */
export function nextFront(person: Who, had: number[], random: () => number): number {
  if (person === "guest") return nextGuestFront(had, random);
  if (!had.length) return 0;
  const all = FRONTS[person].map((_, i) => i), missing = all.filter((i) => !had.includes(i)), from = missing.length ? missing : all.filter((i) => i !== had[0]);
  return from[Math.floor(random() * from.length)]!;
}
