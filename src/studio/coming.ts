import type { Twist } from "../../shared/arrival";

/** Who's on their way, for the doorstep and the clock. The page fills it in before it draws anything. */
export const coming: { /** The game's code. Everything about them comes from it. */ code: string; twist: Twist | null; /** True for the few seconds when it's news. */ fresh: boolean } = { code: "", twist: null, fresh: false };
