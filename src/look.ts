import { LOOKS, pick } from "./theme";

/** The look this build is wearing. */
export const look = LOOKS[pick(import.meta.env.VITE_LOOK as string | undefined)];

/** Stand back and show the whole front door, or right up in the doorway. Door says which, and the hall follows. */
export const view = { whole: true };
