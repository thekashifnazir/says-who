import { LOOKS, pick } from "./theme";

/** The look this build is wearing. */
export const look = LOOKS[pick(import.meta.env.VITE_LOOK as string | undefined)];
