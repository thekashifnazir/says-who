# Hackathon log

- **Project:** Says Who?
- **Event:** Build Break
- **What it does:** A party game that asks if you can beat the internet from memory. Two people argue out loud, the room votes on phones, and the app shows the word-for-word line from a web page that settles it. If nothing can settle it, whoever changes the most minds wins.
- **Live app:** https://enchanted-avocet-117.eu-west-1.convex.site
- **Film (76 seconds):** https://youtu.be/9UCa_B9zcVY
- **Repo:** https://github.com/thekashifnazir/says-who
- **Frontend:** Convex static hosting
- **Convex deployment:** https://enchanted-avocet-117.eu-west-1.convex.cloud
- **Components:** @convex-dev/static-hosting, @convex-dev/rate-limiter, @convex-dev/workflow, @convex-dev/presence
- **Partner stack:** convex, firecrawl, assemblyai, sentry
- **Convex features:** schema, tables, indexes, queries, mutations, actions, scheduled functions, crons, realtime queries, file storage, workflows, registered components
- **Auth:** none
- **AI models:** claude-haiku-5-5 finds and checks the lines. Opponents (saved answers): Llama 3.1 8B, Qwen 2.5 3B, Ministral 3 8B, Gemma 4 12B, Inkling 2 Mini, Claude Haiku 5.5, GPT-6 Luna, Claude Sonnet 5.6
- **Started:** 2026-12-24T00:14:27Z
- **Last updated:** 2026-12-25T00:32:00Z

## Partner evidence

- **Convex:** runs all of it (`convex/schema.ts`, `convex/convex.config.ts`).
  - The search is a workflow, so one failed step is retried on its own (`convex/find.ts`).
  - Every screen in a room reads one shared query. It leaves out who picked what, and the verdict, until the server says it's time (`convex/rooms.ts`).
  - Scores, and each beat of the reveal, are set by the server in one step, so no phone can get ahead of the big screen (`convex/votes.ts`).
  - Two last pitches and a second vote run on server timers that a tap can overtake (`convex/will.ts`).
  - Presence shows who's here. Page pictures live in file storage. An hourly job deletes old rooms, pictures included (`convex/presence.ts`, `convex/crons.ts`).
  - Limits by room, by connection, by day and by month, so one script can't close it for everybody (`convex/limits.ts`).
- **Firecrawl:** opens the winning page and photographs it with the line lit up, and searches if Tavily is down (`convex/lib/outside.ts`, `convex/find.ts`). Page pictures in solo mode were made this way or with the same script in a local browser. First run from inside the app on 24 December: it settled its first argument in 14 seconds, and later one with a live page picture.
- **AssemblyAI:** live speech to text that knows who's talking. The browser gets a short-lived pass, never the key. Sound is kept while it connects, so first words aren't lost, and interruptions go to the right person (`convex/voice.ts`, `src/listen.ts`). Run live on 24 December: one real person, then two AI voices arguing into the microphone. It got the words right and gave them to the right speaker. Two real people are still to be tested.
- **Sentry:** browser crashes, plus a fixed code when search, speech or pictures fail on the server. Never what anybody said (`convex/alerts.ts`, `src/main.tsx`). A test report arrived on 24 December.

## How the proof works

1. Claude reads the pages and offers at most one line from each, or two if they compare numbers.
2. Code looks for that line on the page. If it isn't there, it's thrown out. If it is, the whole sentence is used, so a "not" can't go missing (`shared/proof.ts`).
3. A second look sees the line and the text around it, with the two sides swapped.
4. Code rules. Pages that disagree mean nobody wins, unless three separate sites agree and only one doesn’t. "You're both wrong" needs two separate sites (`shared/settle.ts`).

On 20 arguments it had never seen, written before the run: 13 of 13 settled right, 5 of 5 with no agreed answer left alone, and it missed both of the "you're both wrong" ones. No wrong verdicts. Most pages were fetched directly, not through Firecrawl, and one answer leaned on a forum we now refuse (`eval/PASS-MARK.md`).

## Log

### 2026-12-24 - c857f58
Set 20 test arguments and a pass mark before writing the proof engine. The first run
missed by one and a search change fixed it. A stricter scorer then caught two bad
"both wrong" verdicts, which led to a two-site rule (`eval/PASS-MARK.md`,
`shared/settle.ts`). Built rooms, voting, the microphone and a demo that needs no
keys. Convex features: schema, indexes, queries, mutations, actions, crons, components
(`convex/schema.ts`, `convex/rooms.ts`, `src/Stage.tsx`).

### 2026-12-24 - 3ed12a3
Turned it into a party game: names, how sure you are, heckles, live search steps and a
staged reveal timed by the server. A code review and a player test led to whole
sentences only, tighter limits and a stage that fits one screen. Convex features:
workflow and presence components (`convex/find.ts`, `convex/presence.ts`,
`convex/votes.ts`, `convex/limits.ts`).

### 2026-12-24 - 3a8d1dd
Added solo mode, with four AI opponents whose real answers were saved in advance
(`convex/solo.ts`, `shared/rivals.ts`). Reading the partners' docs showed the AI call
would have been refused, so it now uses Claude's own API (`convex/lib/outside.ts`).
The microphone now keeps what's said while it connects, and splits interruptions
between speakers (`src/listen.ts`). The proof can be a picture of the real page.
Convex features: file storage (`convex/find.ts`, `convex/progress.ts`).

### 2026-12-24 - 6f1a52d
The internet became a character: a smug cloud that sits between two loud colours,
with an ElevenLabs voice recorded once and played from files (`src/Internet.tsx`,
`src/voice.ts`, `shared/lines.ts`). The home page is now a question you can answer in
one tap (`src/Home.tsx`). Added force of will for arguments with no right answer
(`convex/will.ts`, `src/Will.tsx`).

### 2026-12-24 - 8bea4f3
AI players, a code review and a blind judge went through it. The race wasn't real, so
speed now earns a bonus that drains away, and swearing on it can cost you
(`shared/scoring.ts`, `convex/solo.ts`). Leaving now lets go of the microphone at once
(`src/listen.ts`). Added limits by connection and month, and server failure reports
(`convex/limits.ts`, `convex/alerts.ts`). A party of AI players asked for named speakers
and a finish line, so force of will now picks who talks, pays them for every mind they
change, and the first to 1,000 wins (`convex/will.ts`, `src/Final.tsx`). Every round is in `docs/hill-climb.md`.

### 2026-12-24 - acae126
A second blind judge found four claims that said more than we could show, so those are
corrected and every AI opponent's results are saved (`eval/results/opponents/`).
The internet now keeps score against the whole room (`convex/votes.ts`,
`src/Final.tsx`), and a page picture that turns up late can still join the reveal
(`convex/progress.ts`).

### 2026-12-24 - 2b629b6
First live runs. Search, Claude, speech and Sentry all answered from inside the app. A
live miss on "which has more moons" led to a separate step for comparisons, after a
first try gave two wrong verdicts in testing and was thrown away (`shared/settle.ts`,
`eval/PASS-MARK.md`). The live argument now shows as big speech bubbles, one colour
per voice, and headings use a clearer typeface (`src/Stage.tsx`, `src/listen.ts`).

Put online the same morning. A typed argument was looked up on the live site in 10
seconds, with a page picture on the big screen and a phone-sized browser in the room.

Filmed walks of the live site found two faults. Claude reworded a question as
"Botanically, is a tomato...", which gave the answer away, so questions now have to stay
neutral and answers short (`convex/voice.ts`). If a site won't show the line, the next
source that proved it is photographed instead (`convex/find.ts`).

### 2026-12-24 - a run of commits to 505bfed
Four independent AI auditors went through it: can it win, is it safe, are the claims
true, is it accurate. On 14 new arguments through the live services it never named the
wrong side, and refused four it should have settled (`eval/results/live-14.json`). Since
then it searches for both answers, reads a bullet with its opening line, puts the best
source first, and lets three sites outvote one (`shared/settle.ts`, `shared/proof.ts`).
Speech now runs on AssemblyAI's European servers (`convex/voice.ts`). The demo has a real
phone beside it, joined to the room, and hosting from a phone works (`src/Stage.tsx`).
Limits are set to stay inside free plans, with an alert when they're reached
(`convex/limits.ts`, `convex/alerts.ts`).

### 2026-12-24 - 505bfed
Each partner now does the job only it can do. Tavily searches (`convex/lib/search.ts`),
which leaves Firecrawl's free credits for photographing the winning page with the line
lit up, and for searching if Tavily is down. AssemblyAI listens, on its European
servers. If it won't start, ElevenLabs takes over in under a second and keeps
what's been said (`src/ears.ts`, `src/listen.ts`). The checks on each line haven't changed.

### 2026-12-24 - 1a7352c
A cold visitor thought it was a trivia quiz, so the first screens were rebuilt around
one line, "Win the argument. With proof.", beside a real result (`src/Home.tsx`). Each
game opens with three steps, scores say why they moved (`src/Reveal.tsx`), the demo puts
you in it on a phone (`src/Stage.tsx`), and privacy, how it decides and credits have
their own pages (`src/Pages.tsx`). A second cold visitor then described it correctly in
five seconds. Both visitors were AI agents.

### 2026-12-24 - after 17cb62e
Playing it asked for a game with no arguing, so there's now a quick quiz: ten questions
on everybody's phone, run by the server's own clock (`convex/quiz.ts`). It moves on when
everyone has answered or time runs out, and ends with how eight AIs from seven makers would
have scored on the same ten (`convex/lib/lineup.ts`, `eval/opponents.ts`). The internet
has 153 spoken lines, up from 53, and says them all before repeating one
(`shared/lines.ts`, `src/voice.ts`). Transcribing every recording found that 11 older
ones began with the word "undefined", so those were recorded again. A drawing of how it
all fits together is in the README and at `/how`.

### 2026-12-24 - after ec80d02
Arguing now pays. The room votes in secret, each side gets a last 20 seconds, the room
votes again, and only then does the proof go up. Speakers earn 100 for every mind they
change, right or wrong, and a voter's bet moves with them (`convex/will.ts`,
`convex/votes.ts`). The big screen then says who talked how many people out of the right
answer (`src/Reveal.tsx`).

### 2026-12-25 - after 477e1b2
The game now happens in a 3D quiz studio, drawn live in the browser with three.js
(`src/studio/scene.ts`). The two sides stand at podiums, the internet hosts from the
middle, people joining a quiz turn up in the front row, and whoever's wrong gets gunged
(`src/studio/gunge.ts`). One component works out what the studio should do from the
room's state (`src/studio/Show.tsx`), so the server's clock still runs everything. A
computer with no graphics chip, or one that can't keep up, gets the flat version instead.
It held 59 to 60 frames a second with the processor slowed six times, on a simulated
machine. No real phone has been tested yet.
