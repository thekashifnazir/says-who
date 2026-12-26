import type { Twist } from "../../shared/arrival";

/** Who's on their way, for the doorstep and the clock. The page fills it in before it draws anything. */
export const coming: { /** The game's code. Everything about them comes from it. */ code: string; twist: Twist | null; /** True for the few seconds when it's news. */ fresh: boolean; /** The clock's stopped, because the person at the door's thinking or talking. They wait too. */ stopped: boolean; /** Who's at the door. */ he: "he" | "she"; /** You're working out the name: they wait, and then they stare. */ /** The lesson's in a hurry, so the gunge is too, and it gets wiped off. */ quick: boolean; naming: "" | "ask" | "wait" | "stare" } = { code: "", twist: null, fresh: false, stopped: false, he: "he", quick: false, naming: "" };
