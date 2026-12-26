import presence from "@convex-dev/presence/convex.config";
import rateLimiter from "@convex-dev/rate-limiter/convex.config";
import staticHosting from "@convex-dev/static-hosting/convex.config";
import workflow from "@convex-dev/workflow/convex.config";
import { defineApp } from "convex/server";
import { v } from "convex/values";
import pausableClock from "./components/pausableClock/convex.config";

/** Every key is optional: without them there are still answers at the door, just not clever ones. */
const app = defineApp({
  httpPrefix: "/open" /* so a card's link is /open/door/ABCDEFGH */,
  env: {
    ASSEMBLYAI_API_KEY: v.optional(v.string()),
    FIRECRAWL_API_KEY: v.optional(v.string()),
    ELEVENLABS_API_KEY: v.optional(v.string()), // backup microphone
    SPARE_ASSEMBLYAI: v.optional(v.string()), // set on a practice copy, like SPARE_FIRECRAWL
    SPARE_FIRECRAWL: v.optional(v.string()), // set on a practice copy, so testing leaves Firecrawl for players
    ANTHROPIC_API_KEY: v.optional(v.string()),
    AI_MODEL: v.optional(v.string()),
    SUPERMEMORY_API_KEY: v.optional(v.string()), // picks the gossip that fits. Without it, a plain match does
    SENTRY_DSN: v.optional(v.string()),
  },
});

app.use(staticHosting, { httpPrefix: "/" }); // serves the site itself
app.use(workflow); // finds the day's news, step by step, with retries
app.use(presence); // is your friend still there?
app.use(rateLimiter); // stops a public link running up a bill
app.use(pausableClock); // the clock that stops while he's talking. Ours: see its README

export default app;
