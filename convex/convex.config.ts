import presence from "@convex-dev/presence/convex.config";
import rateLimiter from "@convex-dev/rate-limiter/convex.config";
import staticHosting from "@convex-dev/static-hosting/convex.config";
import workflow from "@convex-dev/workflow/convex.config";
import { defineApp } from "convex/server";
import { v } from "convex/values";

/** Every key is optional: the demo runs without any, and the app says what's missing. */
const app = defineApp({
  httpPrefix: "/api",
  env: {
    ASSEMBLYAI_API_KEY: v.optional(v.string()),
    FIRECRAWL_API_KEY: v.optional(v.string()),
    ELEVENLABS_API_KEY: v.optional(v.string()), // backup microphone
    SPARE_ASSEMBLYAI: v.optional(v.string()), // set on a practice copy, like SPARE_FIRECRAWL
    RIVAL_AGENT_ID: v.optional(v.string()), // the ElevenLabs voice agent you argue with on your own
    TAVILY_API_KEY: v.optional(v.string()), // the search. Firecrawl stands in if it's missing
    SPARE_FIRECRAWL: v.optional(v.string()), // set on a practice copy, so testing leaves Firecrawl for players
    ANTHROPIC_API_KEY: v.optional(v.string()),
    AI_MODEL: v.optional(v.string()),
    SENTRY_DSN: v.optional(v.string()),
  },
});

app.use(staticHosting, { httpPrefix: "/" }); // serves the site itself
app.use(workflow); // the proof search, step by step, with retries
app.use(presence); // who's in the room right now
app.use(rateLimiter); // stops a public link running up a bill

export default app;
