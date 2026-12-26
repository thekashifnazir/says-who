/** Giving up's allowed. They tell you their name, and there's still a card. */
import type { PersonId } from "./game.ts";

export const QUIT_CARDS: Record<PersonId, string[]> = {
  neighbour: ["You could have just asked. I'd have told you, and then gone on about it. Love from {name}", "Giving up's fine. I gave up the trombone. The street sent flowers. Love from {name}"],
  gym: ["Knowing when to stop is a skill. I haven't got it. Love from {name}", "You tapped out. Respect. Rest day tomorrow. Love from {name}"],
  boss: ["I accept your resignation. Regards from {name}", "Asking for help was the best thing you did all evening. Regards from {name}"],
};
