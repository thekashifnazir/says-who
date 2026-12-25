import { Presence } from "@convex-dev/presence";
import { components } from "../_generated/api";
import type { MutationCtx } from "../_generated/server";

/** Who has the room open right now. */
export const presence = new Presence(components.presence);

/** Phones that joined and have since gone. Somebody playing on the big screen never had one, so they don't count as gone. */
export async function gone(ctx: MutationCtx, code: string): Promise<Set<string>> {
  const all = await presence.listRoom(ctx, code, false, 100);
  return new Set(all.filter((p) => !p.online).map((p) => p.userId));
}
