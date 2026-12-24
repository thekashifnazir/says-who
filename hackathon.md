# Hackathon log

- **Project:** Says Who?
- **Event:** Build Break
- **What it does:** Two people argue out loud, the room votes from their phones, and the app shows a word-for-word line from a web page that settles it, or says it can't.
- **Live app:** not deployed
- **Repo:** private
- **Frontend:** not deployed
- **Convex deployment:** not deployed
- **Components:** @convex-dev/static-hosting, @convex-dev/rate-limiter, @convex-dev/workflow, @convex-dev/presence
- **Partner stack:** convex, firecrawl, assemblyai, sentry
- **Convex features:** schema, tables, indexes, queries, mutations, actions, scheduled functions, crons, realtime queries, file storage, workflows, registered components
- **Auth:** none
- **AI models:** claude-haiku-5-5 finds and checks the lines. Solo opponents (saved answers): Llama 3.1 8B, Ministral 3 8B, Claude Haiku 5.5, Claude Sonnet 5.6
- **Started:** 2026-12-24T00:14:00Z
- **Last updated:** 2026-12-24T02:00:00Z

## Partner evidence

- **Convex:** live rooms, votes, scheduled proof search, hourly clean-up, rate limits (`convex/schema.ts`, `convex/rooms.ts`, `convex/find.ts`, `convex/crons.ts`, `convex/limits.ts`, `convex/convex.config.ts`)
- **Firecrawl:** searches, returns full page text, and photographs the page with the line lit up (`convex/lib/outside.ts`, `convex/find.ts`). The photo step worked on three real sites on its own. Not yet run from inside the app.
- **AssemblyAI:** streaming speech to text with speaker labels, using a short-lived pass (`convex/voice.ts`, `src/listen.ts`). Not yet run against the live service.
- **Sentry:** browser crash reports, plus fixed codes when the microphone or search fails. Off until a DSN is set (`src/main.tsx`, `src/Stage.tsx`)

## Log

### 2026-12-24 - working tree
Set 20 test arguments and a pass mark before writing the proof engine. The first
run missed by one, a search change fixed it, and a stricter scorer then caught two
bad "both wrong" verdicts, which led to a two-site rule (`eval/PASS-MARK.md`,
`convex/lib/settle.ts`). Built the rooms, voting, hidden scores, microphone and a
demo that needs no keys. Played the demo through on a big screen and a phone-sized
one, on a local Convex backend. Convex features: schema, indexes, queries, mutations,
actions, scheduled functions, crons, two components (`convex/rooms.ts`, `src/Stage.tsx`).

### 2026-12-24 - solo mode and a review of the live path
Added solo mode, with four AI opponents whose real answers were saved in advance
(`convex/solo.ts`, `shared/rivals.ts`). Reading the partners' docs showed the AI call
would have been refused, so it now uses Claude's own API (`convex/lib/outside.ts`).
The microphone now keeps what's said while it connects, and splits interruptions
between speakers (`src/listen.ts`). The proof can now be a picture of the real page,
kept in Convex file storage (`convex/find.ts`, `convex/progress.ts`).
