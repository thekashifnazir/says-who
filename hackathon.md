# Hackathon log

- **Project:** Says Who?
- **Event:** Build Break
- **What it does:** Settles arguments in a room: two people argue out loud, everyone votes on their phones, and the big screen shows the word-for-word line, on a real web page, that proves who's right.
- **Live app:** https://enchanted-avocet-117.eu-west-1.convex.site
- **Film (76 seconds):** https://youtu.be/9UCa_B9zcVY
- **Repo:** https://github.com/thekashifnazir/says-who
- **Frontend:** Convex static hosting
- **Convex deployment:** https://enchanted-avocet-117.eu-west-1.convex.cloud
- **Components:** @convex-dev/static-hosting, @convex-dev/workflow, @convex-dev/presence, @convex-dev/rate-limiter
- **Partner stack:** convex, firecrawl, assemblyai, sentry
- **Convex features:** schema, tables, indexes, queries, mutations, actions, internal functions, scheduled functions, crons, realtime queries, file storage, workflows, registered components
- **Auth:** none
- **AI models:** claude-haiku-5-5 works out the question, offers lines and takes the second look. Opponents (saved answers): Llama 3.1 8B, Qwen 2.5 3B, Ministral 3 8B, Gemma 4 12B, Inkling 2 Mini, Claude Haiku 5.5, GPT-6 Luna, Claude Sonnet 5.6
  Roxy, the AI you argue with on your own: an ElevenLabs voice agent, with Gemini 3.5 Flash writing her lines. Claude Haiku 5.5 plays the jury.
- **Started:** 2026-12-24T00:14:27Z
- **Last updated:** 2026-12-25T09:55:00Z

## See it work, with no microphone

**Argue with an AI:** press "Play a game", then "Argue with an AI". Roxy takes the other side out loud, or you can type. The search runs while you argue, so the proof is ready when you finish (`src/Rival.tsx`, `convex/rival.ts`).

**Settle your own:** press "Settle your own" on the front page and type both sides of any argument. It's a real search, usually done within 20 seconds (`src/Own.tsx`).

**Watch one:** open `/live` and press one button. Two AI voices argue. AssemblyAI hears them and names each speaker, Claude works out the question, Tavily searches, code checks the line, Firecrawl opens the page and photographs it. It takes about 40 seconds to a verdict, and the last screen shows how long each step took. Only the voices are recorded (`src/Live.tsx`).

## How well it works

| Test | Result | Saved in |
|---|---|---|
| 14 live arguments by an independent AI auditor, first try | 10 right, 4 refused, 0 wrong sides | `eval/results/live-14.json` |
| 16 new live arguments, after the fixes | 15 right, 1 refused, 0 wrong sides | `eval/results/live-tavily.json` |
| 30 more by an independent AI auditor, answers committed before the run | 30 right (22 sides, 4 "both wrong", 4 refusals), 0 wrong sides, 7 seconds usual wait | `eval/results/live-audit-30.json` |
| The same 30, five more times | 140 of 150 right, 8 refused, 2 wrong (one question, twice). Fixed, then 28 right and 0 wrong | `eval/results/live-audit-30-repeats.json` |
| The same 30 with the second search and polls, final code | 27 right, 1 refused, 0 wrong. Two matters of taste now get a poll | `eval/results/live-audit-30-second-search.json` |
| 17 matters of taste | 14 answered with a real poll, 3 refused | `eval/results/taste-polls.json` |
| 60 saved arguments, final code | 40 of 43 settled, 0 wrong | `eval/PASS-MARK.md` |
| Automatic tests, run on every push | 112 pass | `.github/workflows/test.yml` |

Answers and pass marks were written before each run. One test reads the README and fails if a number doesn't match the saved results (`tests/readme.test.ts`). The arguments were written by AIs. No two real people have argued into it yet, and the 3D studio hasn't been tried on a real phone.

## Partner evidence

- **Convex:** runs every step and keeps every phone in sync.
  - The search is a workflow, so one failed step is retried on its own (`convex/find.ts`).
  - Every screen in a room reads one shared query. It leaves out who picked what, and the verdict, until the server says it's time (`convex/rooms.ts`).
  - The server sets scores, turns and each beat of the reveal, so no phone can get ahead (`convex/votes.ts`, `convex/will.ts`, `convex/quiz.ts`).
  - Presence shows who's here, each heartbeat has to prove who it is, and a quiz stops waiting for phones that have left (`convex/presence.ts`, `convex/lib/here.ts`). Page pictures live in file storage. An hourly job deletes old rooms (`convex/crons.ts`).
  - Limits by room, connection, day and month, so one script can't close it for everybody (`convex/limits.ts`).
- **AssemblyAI:** live speech to text that knows who's talking. A turn ends after a quarter of a second of quiet, because people arguing barely pause, and every word carries its speaker, so interruptions go to the right person (`src/ears.ts`, `src/listen.ts`). The browser gets a ten-second pass, never the key (`convex/voice.ts`). What it hears decides the question and whose side is whose, and its word timings show who hogged the floor (`src/ears.ts`).
- **Firecrawl:** the third check. After two looks at the page text, it opens the real page in a browser and finds the line again. Only then does it light it up and photograph it for the big screen (`convex/lib/outside.ts`). If the page won't show the line, the screen says that too (`convex/progress.ts`). It also takes over the search if Tavily is down (`convex/lib/search.ts`).
- **Sentry:** browser crashes, a code when a partner fails on the server, a trace of every search split by step, and a check-in from the hourly clean-up. Times and codes only, never what anybody said (`convex/alerts.ts`, `src/main.tsx`).

## How the proof works

1. Claude reads the pages and offers at most one line from each, or two if they compare numbers.
2. Code looks for that line on the page. If it isn't there word for word, it's thrown out. If it is, the whole sentence is used, so a "not" can't go missing (`shared/proof.ts`). Try to fool it yourself at `/how`.
3. A second look sees the line and the text around it, with the two sides swapped.
4. Code rules. Pages that disagree mean nobody wins, unless three separate sites agree and only one doesn't (`shared/settle.ts`).

## Log

### 2026-12-24 - 6bf78e7 to c857f58
Wrote 20 test arguments and a pass mark before any code. The first run missed by one. A
stricter scorer then caught two bad "both wrong" verdicts, which led to a two-site rule
(`eval/PASS-MARK.md`, `shared/settle.ts`). Then rooms, voting, the microphone and a demo
that needs no keys (`convex/rooms.ts`, `src/Stage.tsx`).

### 2026-12-24 - 4024510 to 505bfed
Became a party game: names, bets, heckles, a reveal timed by the server, solo play against
real AI answers, and a host, the internet, who's a smug cloud (`convex/votes.ts`,
`convex/solo.ts`, `src/Internet.tsx`). The first live runs found Claude rewording questions
in a way that gave the answer away, so questions now have to stay neutral (`convex/voice.ts`).
Four AI auditors went through it. It never named a wrong side, but refused four it should
have settled, so it now searches for both answers and lets three sites outvote one.

### 2026-12-24 - 06b58e9 to 477e1b2
A cold visitor took it for a trivia quiz, so the first screen was rebuilt around one line
beside a real result. Added a quick quiz that runs itself (`convex/quiz.ts`), and a reason
to argue: 100 points for every mind you change, right or wrong, voted before and after the
pitches (`convex/will.ts`). Transcribing all 153 voice lines found 11 that began with the
word "undefined", so those were recorded again.

### 2026-12-25 - 2c7e790 to 6ae8564
The whole game moved into a 3D quiz studio, drawn live in the browser, where whoever's
wrong gets gunged (`src/studio/scene.ts`, `src/studio/Show.tsx`). A computer that can't
keep up gets the flat version.

### 2026-12-25 - after 6ae8564
Ten AI reviewers played this and the other entries. They said a judge alone never saw it
work live, so `/live` was built. Building it found a real bug: when AssemblyAI called the
first voice "B", Claude gave each person the other's side, six times out of six on one
argument. Voices are now named in the order they speak, and 35 out of 35 came out right
(`convex/voice.ts`, `tests/listen.test.ts`). The demo now plays itself, the turn clock
survives a refresh, and nobody can pretend to be the host (`convex/presence.ts`).
An accessibility check then found that the phone home page hid both answers behind a
button. That's fixed and checked on five phone sizes (`src/studio/Opening.tsx`). Last, an AI
auditor wrote 30 new arguments, and all 30 came out right (`eval/claims-audit-30.json`).
Their pages showed that cookie boxes were spoiling the photos. Tried on this computer, 18 of
the 26 with proof could be photographed before the fix, and 23 after (`convex/lib/outside.ts`).

### 2026-12-25 - after 4ced24c
A cold AI judge scored this below two other entries and said why: somebody on their own
couldn't settle their own argument. Now they can, by typing both sides (`src/Own.tsx`). It
also caught a button that ignored your pick, and a slow quiz, both fixed. A code review
found that the page photo was lost if the room moved on to the pitches early, and that every
heckle was sent to every phone. The photo now waits, and heckles have their own table that
only the big screen reads (`convex/progress.ts`, `convex/presence.ts`). When good pages
disagree, both lines now go up side by side (`src/Reveal.tsx`).
Running the 30 audit arguments again showed the perfect score had been partly luck. It took
"Most accounts credit Glasgow" as proof, twice. Hearsay is now thrown out by code
(`hearsay` in `shared/proof.ts`), and all 60 saved arguments still have none wrong.

### 2026-12-25 - after 6f45ea4
Two more cold AI judges played it. Now the demo tells you when it's your turn, a slow page
photo stops keeping you waiting, and when nothing can settle an argument you see which pages
it read and can put it to your friends (`src/Stage.tsx`, `src/Reveal.tsx`). Still to do: a
real group, on real phones.

### 2026-12-25 - after f8b4e9b
A judge on their own could settle an argument but not have one. Now they can argue out loud
with Roxy, an AI voice, and try to win over three AI jurors before the real page settles it
(`src/Rival.tsx`, `convex/rival.ts`). The jury plays by the same rule as the proof: a juror
can only switch by quoting words the other side really said, and code checks (`shared/jury.ts`).
Testing her rules found that Claude Haiku, given the false side, kept arguing for the true one.
Gemini held its side in 80 checks out of 80 (`agent/roxy.mjs`). AI voices then stood in for the
player for six whole rounds, some with room noise (`eval/results/roxy-rounds.json`), and for
three whole parties of "Argue it out" (`eval/results/ai-parties.json`).

### 2026-12-25 - after 3ceca9b
Three more cold AI judges gave this 8.1, 6.9 and 7.3. They found a cropped proof photo, seven
buttons on the first screen, and "Can't settle" on whether bananas are berries. Now the front
page has two buttons, the photo is whole, and Roxy's jury is on screen while you argue. When
pages disagree it asks better ones, once (`convex/find.ts`). Kashif pointed out that "no
answer" is no use for a matter of taste, so it now finds a poll and the most popular answer
wins, marked as taste (`popular` in `shared/settle.ts`). Milk goes in last, says YouGov.
