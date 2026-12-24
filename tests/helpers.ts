import presence from "@convex-dev/presence/test";
import rateLimiter from "@convex-dev/rate-limiter/test";
import workflow from "@convex-dev/workflow/test";
import { convexTest } from "convex-test";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");
export const ownerKey = "h".repeat(32);
export const sam = "s".repeat(32);
export const jo = "j".repeat(32);
export const words = { question: "Is Big Ben the bell or the tower?", a: "The bell", b: "The tower", aName: "Jo", bName: "Sam" };

export function start() {
  const t = convexTest(schema, modules);
  rateLimiter.register(t);
  workflow.register(t);
  presence.register(t);
  return t;
}
