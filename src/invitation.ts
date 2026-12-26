import type { CardView, Ending, PersonId } from "../shared/game";

/** What goes with a card when you send it: a line that makes them want a go, without saying whose name it was. */

const WHO: Record<PersonId, string> = { neighbour: "my neighbour", gym: "the man from my gym", boss: "my partner’s boss" };
const HIS: Record<PersonId, string> = { neighbour: "his", gym: "his", boss: "her" };
const LINES: Record<Ending, string> = {
  right: "I’d forgotten {who}’s name, and I got it out of {him} without asking. Bet you can’t:",
  wrong: "I introduced {who} by the wrong name. There was gunge. See if you can get {his} real one:",
  caught: "{Who} has worked out I don’t know {his} name. See how long you last:",
  silent: "“This is…” is as far as I got. I still don’t know what {who}’s called. Your turn:",
};
const THEIRS = "Somebody forgot {who}’s name and had to get it out of {him} without asking. Fancy a go?";

export function invitation({ person, how }: Pick<CardView, "person" | "how">, mine = true): string {
  const who = mine ? WHO[person] : WHO[person].replace(/\bmy\b/, "their"), him = HIS[person] === "her" ? "her" : "him";
  return (mine ? LINES[how] : THEIRS).replaceAll("{who}", who).replaceAll("{Who}", who[0]!.toUpperCase() + who.slice(1)).replaceAll("{his}", HIS[person]).replaceAll("{him}", him);
}

/** The card's own link. Chat apps get a picture of how it went from it, and people get the front door. */
export const cardUrl = (code: string, { origin, hostname } = location) => (hostname.endsWith(".convex.site") ? `${origin}/open/door/${code}?card` : `${origin}/`);
