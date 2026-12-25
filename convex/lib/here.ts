import { Presence } from "@convex-dev/presence";
import { components } from "../_generated/api";

/** Who has the game open right now. */
export const presence = new Presence(components.presence);
