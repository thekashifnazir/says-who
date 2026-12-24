# Hackathon log

- **Project:** Says Who?
- **Event:** Build Break
- **What it does:** Two people argue out loud, the room votes from their phones, and the app shows a word-for-word line from a web page that settles it, or says it can't.
- **Live app:** not deployed
- **Repo:** private
- **Frontend:** not deployed
- **Convex deployment:** not deployed
- **Components:** @convex-dev/static-hosting, @convex-dev/rate-limiter
- **Partner stack:** convex, firecrawl, assemblyai, sentry
- **Convex features:** schema, tables, indexes, queries, mutations, actions, scheduled functions, crons, realtime queries, registered component
- **Auth:** none
- **AI models:** claude-haiku (tests only); the live model is a setting and isn't chosen yet
- **Started:** 2026-12-24T00:14:00Z
- **Last updated:** 2026-12-24T00:38:00Z

## Partner evidence

- **Convex:** live rooms, votes, scheduled proof search, hourly clean-up, rate limits (`convex/schema.ts`, `convex/rooms.ts`, `convex/find.ts`, `convex/crons.ts`, `convex/limits.ts`, `convex/convex.config.ts`)
- **Firecrawl:** searches and returns full page text (`convex/lib/search.ts`, `convex/find.ts`). Not yet run from the app against the live service.
- **AssemblyAI:** streaming speech to text with speaker labels, using a short-lived pass (`convex/voice.ts`, `src/listen.ts`). Not yet run against the live service.
- **Sentry:** browser crash reports, off until a DSN is set (`src/main.tsx`)

## Log

### 2026-12-24 - working tree
Set 20 test arguments and a pass mark before writing the proof engine. The first
run missed by one, a search change fixed it, and a stricter scorer then caught two
bad "both wrong" verdicts, which led to a two-site rule (`eval/PASS-MARK.md`,
`convex/lib/settle.ts`). Built the rooms, voting, hidden scores, microphone and a
demo that needs no keys. Played the demo through on a big screen and a phone-sized
one, on a local Convex backend. Convex features: schema, indexes, queries, mutations,
actions, scheduled functions, crons, two components (`convex/rooms.ts`, `src/Stage.tsx`).
