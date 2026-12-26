import presence from "@convex-dev/presence/convex.config";
import rateLimiter from "@convex-dev/rate-limiter/convex.config";
import staticHosting from "@convex-dev/static-hosting/convex.config";
import workflow from "@convex-dev/workflow/convex.config";
import { defineApp } from "convex/server";
import { v } from "convex/values";
import pausableClock from "convex-pausable-clock/convex.config";

/**
 * What each key's for. They're all optional: without them there are still answers at the door, just
 * not clever ones, and you type instead of talking.
 */
const app = defineApp({
  httpPrefix: "/open" /* so a card's link is /open/door/ABCDEFGH */,
  env: {
    ASSEMBLYAI_API_KEY: v.optional(v.string()), // turns what you say into words. voice.ts gets a short pass, src/ears.ts uses it
    FIRECRAWL_API_KEY: v.optional(v.string()), // finds the day's story and photographs its page: news.ts, lib/outside.ts
    ELEVENLABS_API_KEY: v.optional(v.string()), // their voices, in speech.ts. Also the backup microphone, in voice.ts
    SPARE_ASSEMBLYAI: v.optional(v.string()), // set on a practice copy, like SPARE_FIRECRAWL
    SPARE_FIRECRAWL: v.optional(v.string()), // set on a practice copy, so testing leaves Firecrawl for players
    ANTHROPIC_API_KEY: v.optional(v.string()), // Claude, who plays whoever's at the door: lib/outside.ts, shared/brain.ts
    AI_MODEL: v.optional(v.string()),
    SUPERMEMORY_API_KEY: v.optional(v.string()), // picks the gossip that fits, in memory.ts. Without it, a plain match does
    SENTRY_DSN: v.optional(v.string()), // hears when something breaks: alerts.ts, src/sentry.ts
  },
});

app.use(staticHosting, { httpPrefix: "/" }); // serves the site itself
app.use(workflow); // finds the day's news, step by step, with retries
app.use(workflow, { name: "making" }); // makes somebody up while you wait, so it has its own queue and never stands behind the news
app.use(presence); // is your friend still there?
app.use(rateLimiter); // stops a public link running up a bill
app.use(pausableClock); // the clock that stops while he's talking. Ours, on npm: convex-pausable-clock

export default app;
