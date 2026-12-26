import presence from "@convex-dev/presence/test";
import rateLimiter from "@convex-dev/rate-limiter/test";
import workflow from "@convex-dev/workflow/test";
import { convexTest } from "convex-test";
import pausableClock from "../convex/components/pausableClock/testing.setup";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");
export const sam = "s".repeat(32);
export const jo = "j".repeat(32);

/** Seconds till the end, stopped or not. */
export const till = ({ endsAt }: { endsAt: number | null }) => Math.round((endsAt! - Date.now()) / 1000);

export function start() {
  const t = convexTest(schema, modules);
  rateLimiter.register(t);
  presence.register(t);
  workflow.register(t);
  workflow.register(t, "making");
  pausableClock.register(t);
  return t;
}
