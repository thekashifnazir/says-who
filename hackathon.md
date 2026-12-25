# Hackathon log

- **Project:** Says Who?
- **Event:** Build Break
- **What it does:** A game of nerve for the friend who's never wrong. You both say how sure you are, then the word-for-word line that settles it, from a real web page, goes up on both phones blacked out. Raise the dare to uncover more, or back down.
- **Live app:** https://enchanted-avocet-117.eu-west-1.convex.site
- **Repo:** https://github.com/thekashifnazir/says-who
- **Frontend:** Convex static hosting
- **Convex deployment:** https://enchanted-avocet-117.eu-west-1.convex.cloud
- **Components:** @convex-dev/static-hosting, @convex-dev/workflow, @convex-dev/presence, @convex-dev/rate-limiter
- **Partner stack:** convex, firecrawl, assemblyai, sentry
- **Convex features:** schema, tables, indexes, queries, mutations, actions, internal functions, scheduled functions, HTTP actions, crons, realtime queries, file storage, workflows, registered components
- **Auth:** none
- **AI models:** claude-haiku-5-5 works out the question, offers lines, takes the second look, and says from memory how sure Roxy, the AI opponent, should be. Her voice is ElevenLabs, recorded in advance.
- **Started:** 2026-12-24T00:14:27Z
- **Last updated:** 2026-12-25T16:00:00Z

## See it work

**Straight away:** the front page is a round. Pick a side, then raise or back down.

**On your own:** press "Play an AI" (`/play`), pick a side and say how sure you are. Roxy takes the other. It's two buttons: raise or back down. The ready-made questions are looked up once a week and start straight away (`convex/checked.ts`). Your own is always searched live, usually in under 30 seconds (`src/Game.tsx`, `convex/dare.ts`).

**With somebody:** press "Take on a friend" (`/d`). Say it, type it or paste a chat, then send the link. Two browsers will do. If you say it, AssemblyAI hears both sides and tells the voices apart.

**What to look for:** the hidden words never reach either phone, not even how long they are. Look at the network traffic. `blackout` in `shared/nerve.ts` decides what comes off, and `tests/dare.test.ts` tries to cheat.

## How well it works

| Test | Result | Saved in |
|---|---|---|
| 14 live arguments by an independent AI auditor, first try | 10 right, 4 refused, 0 wrong sides | `eval/results/live-14.json` |
| 16 new live arguments, after the fixes | 15 right, 1 refused, 0 wrong sides | `eval/results/live-tavily.json` |
| 30 more by an independent AI auditor, answers committed before the run | 30 right (22 sides, 4 "both wrong", 4 refusals), 0 wrong sides, 7 seconds usual wait | `eval/results/live-audit-30.json` |
| The same 30, five more times | 140 of 150 right, 8 refused, 2 wrong (one question, twice). Fixed, then 28 right and 0 wrong | `eval/results/live-audit-30-repeats.json` |
| The same 30 on the final code, with polls and big-name backup | 27 right, 1 refused, 0 wrong, 2 polls, 11 seconds usual wait | `eval/results/live-audit-30-big-names.json` |
| 17 matters of taste | 14 answered with a real poll, 3 refused | `eval/results/taste-polls.json` |
| 60 saved arguments, final code | 40 of 43 settled, 0 wrong | `eval/PASS-MARK.md` |
| 17 pasted chats, three times each: who said what | 51 of 51 | `eval/results/chat.json` |
| Does a raise change how things look? 16 games, judged by an AI | 14 with clues, 10 without | `eval/results/clues-claims.json`, `clues-claims-holdout.json` |
| Matters of taste told from facts | 98 facts, none sent to a poll. 16 of 17 matters of taste spotted | `eval/results/taste.json` |
| Automatic tests, run on every push | 87 pass | `.github/workflows/test.yml` |

Answers and pass marks were written before each run. One test reads the README and fails if a number doesn't match the saved results (`tests/readme.test.ts`). The arguments were written by AIs. No two real people have played it yet, and it hasn't been tried on a real phone.

## Partner evidence

- **Convex:** runs every step, and is the referee.
  - It alone knows the line. The query both phones watch swaps each hidden word for a gap, and holds back who's right until it opens (`nerve` in `convex/rooms.ts`).
  - Mutations decide whose go it is, so a double tap can't raise twice and nobody can move out of turn (`convex/dare.ts`). Roxy's moves are scheduled, so she can keep you waiting.
  - The search is a workflow, so one failed step is retried on its own (`convex/find.ts`). It runs while the link's on its way.
  - An HTTP action gives chat apps the link's preview, without the answer (`convex/http.ts`). Page pictures live in file storage, and an hourly job deletes old games (`convex/crons.ts`).
  - Presence shows whether the other person's watching, and each heartbeat has to prove who it is (`convex/presence.ts`).
  - Limits by game, connection, day and month, so one script can't close it for everybody (`convex/limits.ts`).
- **AssemblyAI:** live speech to text that knows who's talking. Say "I think Bristol, but Jo says Edinburgh", or both argue into one phone, and what it hears decides the question and whose side is whose. A turn ends after a quarter of a second of quiet, because people arguing barely pause (`src/ears.ts`, `src/listen.ts`). The browser gets a ten-second pass, never the key (`hear` in `convex/voice.ts`).
- **Firecrawl:** the third check. After two looks at the page text, it opens the real page in a browser and finds the line again. Only then does it light it up and photograph it for when the line opens (`convex/lib/outside.ts`). If the page won't show the line, the screen says that too (`convex/progress.ts`). It also takes over the search if Tavily is down (`convex/lib/search.ts`).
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
that needs no keys (`convex/rooms.ts`, `src/Game.tsx`).

### 2026-12-24 - 4024510 to 477e1b2
Became a party game with a big screen, phones, bets and a host, the internet, who's a smug
cloud. The first live runs found Claude rewording questions in a way that gave the answer away,
so questions now have to stay neutral. It never named a wrong side, but refused four it should
have settled, so it now searches for both answers and lets three sites outvote one.

### 2026-12-25 - 2c7e790 to f8b4e9b
Moved into a 3D quiz studio, drawn live in the browser, where whoever's wrong gets gunged
(`src/studio/scene.ts`). Letting two AI voices argue into it found a real bug: when AssemblyAI
called the first voice "B", Claude gave each person the other's side, six times out of six on
one argument. Voices are now named in the order they speak, and 35 out of 35 came out right
(`convex/voice.ts`, `tests/listen.test.ts`). An AI auditor wrote 30 new arguments, and all 30
came out right. Running them again showed that was partly luck: it took "Most accounts credit
Glasgow" as proof, twice. Hearsay is now thrown out by code (`hearsay` in `shared/proof.ts`).

### 2026-12-25 - 3ceca9b to ccedc37
Added an AI to argue with, out loud, for anyone on their own. Kashif pointed out that "no
answer" is no use for a matter of taste, so it now finds a poll and the most popular answer
wins, marked as taste (`popular` in `shared/settle.ts`). Milk goes in last, says YouGov.

### 2026-12-25 - after ccedc37
Three cold judges, asked separately, said the argument worth settling is with somebody who
isn't here, so it can now be sent as a link (`convex/dare.ts`). Trying it on milk in tea found a
tea shop's opinion passing as proof, so taste now gets its own check (`onlyTaste` in
`shared/settle.ts`, `eval/taste.ts`).

### 2026-12-25 - after ed6fd6c
Three more AI judges played it. Two found the same weak spot: a student's blog and a pizza shop
standing in as proof. So when only sites nobody knows have the answer, it now asks the big names
too, a personal page no longer counts as its university (`standing` in `shared/proof.ts`), and a
photo is thrown away if the line has scrolled off by the time it's taken
(`convex/lib/outside.ts`). The link screens moved into the 3D studio, with both names on the
podiums and gunge on both phones (`Telly` in `src/Game.tsx`).

### 2026-12-25 - after e5a8879
It did too much. Judges liked it but said other ideas were more original, and other apps already
settle arguments by link. What nobody else seemed to have was the proof itself, found and
waiting, and it was being shown straight away. So now it's the hidden card in a game of nerve,
and the quizzes, the big-screen party, the jury and the demo are off the site (`shared/nerve.ts`,
`docs/prior-art.md`). The first version of the hidden words gave the length of each one, which
told "Edinburgh" from "Bristol" at a glance. Now it's only a gap.

### 2026-12-25 - after dec6bb0
Two AI judges found the main button dead: testing had used up the day's readings for this
connection. An office full of judges could have hit the same wall. Limits per connection are
higher, the examples no longer need an AI to read them, and ready-made questions reuse a real
check from the last week. The first go also gives you a word, because betting on nothing was
only a guess, and anyone without 3D now sees stills from the same studio.

### 2026-12-25 - after e9855a8
Three judges could now play the two-person game, liked it better, and named what was left: old
code nobody could reach, a front page that taught the wrong game, famous questions with no
doubt in them, and nobody in particular to send it to. So the party code is gone, the front
page is a round, starting is one page and not three, and the ready-made questions are
trickier (`shared/topics.ts`). You both say how sure you are first, and it's kept back
till the end (`src/Start.tsx`, `src/Game.tsx`). Moving the tests over showed that running out
of searches had never told us, because the note was undone with the refusal. It does now.

Then AI players tried it on their own pretend phones, each with a character, seeing only what's
on the screen (`eval/players/play.sh`). They found what scripts can't: the message you send never
said what the argument was, the front page had its own rules, and one button did nothing if the
phone had half a share sheet (`post` in `src/Game.tsx`). All fixed.

### 2026-12-25 - after dd18d2a
Three more judges, one complaint: raising was a coin toss, because one blacked-out sentence
doesn't hold enough to go on. Picking the order the words come off in didn't help when we
measured it, so that was dropped. Now each raise turns over a real line from the pages it read,
checked word for word, and some point the wrong way (`shared/clues.ts`, `eval/clues.ts`). A very
short proof borrows the sentence beside it (`nextTo` in `shared/nerve.ts`). Page photos had also
stopped, because testing used up the day's share and nothing said so. It does now.
