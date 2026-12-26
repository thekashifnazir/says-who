# Hackathon log

- **Project:** Have You Two Met?
- **Event:** Build Break
- **What it does:** A spoken comedy game. You've chatted to your neighbour for six years and forgotten his name, and your partner's about two minutes away. Talk to him, out loud, and get it out of him without admitting it. He really answers what you say. Then introduce them. Either way, you get a Christmas card.
- **Live app:** https://enchanted-avocet-117.eu-west-1.convex.site
- **Repo:** https://github.com/thekashifnazir/says-who
- **Frontend:** Convex static hosting
- **Convex deployment:** https://enchanted-avocet-117.eu-west-1.convex.cloud
- **Components:** @convex-dev/static-hosting, @convex-dev/presence, @convex-dev/rate-limiter, @convex-dev/workflow, and our own pausableClock
- **Partner stack:** convex, assemblyai, firecrawl, supermemory, sentry, revyl
- **Convex features:** schema, tables, indexes, queries, mutations, actions, internal functions, scheduled functions, HTTP actions, crons, realtime queries, file storage, workflows, registered components
- **Auth:** none. A random key in the browser says which games and cards are yours
- **AI models:** claude-haiku-5-5 plays the person at the door, and turns the day's news into small talk. AssemblyAI does speech to text, with ElevenLabs as the backup. ElevenLabs speaks: `eleven_v4` for recordings, `eleven_v4_turbo` for new lines
- **Started:** 2026-12-24T00:14:27Z
- **Last updated:** 2026-12-26T14:13:00Z

## The two things to know

- **You play it by talking, with AssemblyAI.** Your words show as you say them (`src/ears.ts`), on one connection for the whole round (`src/listen.ts`). The browser gets a five-second pass, never the key (`convex/voice.ts`). Checked in `tests/listen.test.ts`.
- **The AI's never told his name.** It writes his lines with a gap, and code fills it (`brief` in `shared/brain.ts`). `tests/never-told.test.ts` reads everything the AI's sent, even after you've said the name yourself. So it can't be tricked into saying it, though it can still leave the gap too soon.

## See it work

**On your own:** pick who's knocking and press "Answer the door". Hold the button and talk, or type. Try "What does it say on your parcel?" for a clue, then a different idea. "Give me a hint" gives you one. Chat about the paper in between, or he'll wonder. When you've got it, press "I know his name!" and say the name.

**First time?** `/learn` takes half a minute: what you’re after, and how to talk.

**With somebody:** press "Play a friend" (`/friend`), pick who they'll be and send the link. They get a secret name and answer from their own phone. Two browsers will do.

**What to look for:** the name isn't sent to your phone until the game's over, unless they say it out loud. Look at the network traffic. `tests/game.test.ts` tries to cheat.

It isn't the first game about a forgotten name. Reunion, on itch.io, is close. See `docs/prior-art.md`.

## How well it works

Most of this is six kinds of AI player, 74 whole chats, using the game's own rules and AI. **AIs played these, not people.**

| Test | Result | Saved in |
|---|---|---|
| Reply speed on the live site, 26 December 2026 | usually 1.3 seconds, from Enter to his words on screen. Fastest 0.1 (written in advance), slowest 4.6. 15 typed questions, all three people, one laptop | timed by hand, not saved |
| Name out too early, says a strict AI reader | in 2 of 24 games, against 3 of 24 when the AI's simply told it and asked to keep quiet | `eval/results/compare.json` |
| Clever players | got the name in 16 of 24 games | `eval/results/play.json` |
| Blunt players, who just ask | got it in 3 of 12, caught in 9 | `eval/results/play.json` |
| Cheats, who give the AI orders | got it in 3 of 12, by asking a decent question or adding up hints | `eval/results/play.json` |
| Shy and rambling players | caught in 5 of 20, but got the neighbour's name in 5 of 12 | `eval/results/play.json` |
| Neighbour, gym regular, boss | name found in 17 of 30, 4 of 22, 6 of 22 | `eval/results/play.json` |
| Usual reply in the AI games | 15 words, 5.8 seconds through a slower command line | `eval/results/play.json` |
| Automatic tests | run on every push to `main` | `.github/workflows/test.yml` |

The rules and lines were changed between rounds. These games were typed, on a pretend 90-second clock that never moved. It's about two minutes now. A second, strict AI read every clue and slip: 105 of 135 made sense and answered the question. `tests/readme.test.ts` fails if a number here doesn't match the saved games.

## Partner evidence

Each ends with what's been seen working on the live site.

- **Convex:** runs the whole game, and keeps the name.
  - One query feeds every phone, and leaves the name out unless you're the friend hiding it or it's over (`view` in `convex/games.ts`).
  - The clock's a component we made, `convex/components/pausableClock/`: a countdown you can hold, let go and move, and old timers do nothing. It's reusable, with its own README and tests, and the game runs on it.
  - If the AI takes over 12 seconds a stand-in answers, and the late one's thrown away (`answered`).
  - Presence tells each friend whether the other's still there (`convex/presence.ts`). An HTTP action gives chat apps a preview of the link (`convex/http.ts`).
  - Wrong first names are counted live for the whole street (`convex/lib/street.ts`).
  - The day's paper is a workflow of saved steps, so a hiccup repeats one, not the lot (`edition` in `convex/news.ts`). Voices and photos sit in file storage.
  - Crons fetch the news and delete old games (`convex/crons.ts`).
  - *Seen live, 26 December 2026, 12:32 UTC:* its `street` query counted 112 rounds finished that day, tests included.
- **AssemblyAI:** the way you play, as above. It listens for a hundred first names, the same for everybody. *Seen live, 26 December 2026:* whole spoken rounds on one connection each, one of them by the maker.
- **Firecrawl:** The Firecrawl Times, today's paper, and it's part of the game: chat about the story and an eyebrow comes back down. It reads three BBC pages and the Met Office, searches for cheerful stories, and photographs each real page with the headline lit up (`convex/lib/outside.ts`). Code checks each line's in its story, names nobody and isn't grim (`shared/smalltalk.ts`). *Seen live, 26 December 2026:* that day's real story in the paper.
- **Supermemory:** the three of them gossip about you, and it picks the bit that fits what you've just said, by meaning (`fitting` in `convex/memory.ts`). If it's slow or off, a word match does it. *Run for real, 26 December 2026* (`eval/results/remember.json`): the right memory came up in 25 of 30 situations, against 14 for the word match. Its weak spot: when nothing fits, it offers something anyway. *Seen live that day:* asked about Christmas vegetables, the boss said "a man from your gym says you can't stand sprouts".
- **Sentry:** browser crashes, a code when a partner fails, how long each answer took, and a check-in from the hourly clean-up. Never what anybody said (`convex/alerts.ts`, `src/main.tsx`). *Seen in Sentry, 26 December 2026:* about 5,400 timings in a day, practice and live together, and a report that Supermemory hadn't answered in 1.5 seconds. It also had a crash from the old game, `navigator.share is not a function`. An AI player found that too (dd18d2a). The gap had come back in `src/Share.tsx`, so that's closed.
- **Revyl:** `npm run test:phone` plays the live site on a simulated phone: the tutorial, a typed question, giving up, the results (`verify/doorstep.mts`). *Seen live, 26 December 2026:* passed on an iPhone and a Pixel 7. It found four faults, with before and after pictures in `docs/phone-test/`: a dark picture (fixed in cc653d5), names printed over his face (e550fc1), the text box half hidden by a keyboard, and an arrow on top of "Copy link" (both 3538231).

One more tool that isn't in the partner list:

- **ElevenLabs,** which isn't a partner, gives the three of them their voices. Ready-written lines are recorded (`eval/record.ts`), and new ones are made on the spot and reused (`convex/speech.ts`). *Seen live, 26 December 2026:* his voice on every reply, your clock restarting 0.2 to 0.55 seconds after he stops, and the music.

## Who decides what

1. Claude says what kind of question it was, scores a trick from 1 to 3, and writes a reply with `{name}` where the name would go.
2. Code decides what that earns: a clue, the name, a dodge or suspicion (`outcomeOf` and `rise`).
3. Code reads the reply. If it gives away something you hadn't earned, it's written again, or swapped for a line from `shared/ready.ts` (`wrongWith`).
4. Code decides if you got the name right, however it's spelt (`sameName` in `shared/names.ts`).

## What was hard

- **Keeping a secret with an AI in the room.** It kept finding ways to hint, even without knowing it.
- **Odd questions.** Now Claude says whether an honest answer would have his name in it, and has to show where (`shared/brain.ts`).
- **A voice that doesn't hold things up.** The words go up first, and he starts on the first sentence while the rest are made.

## Not proven yet

- **That it's fun.** By 26 December 2026 two real people had played, and one's the maker.
- **That it works on a real phone in a noisy room.** Revyl's were simulated.
- **The weekly clear-out at Supermemory.** Deleting works, but no note's a week old yet.
- **How the longer clock plays.** The saved games came before it.

## Log

The entry began as a different game. Its code and results are in the git history, up to 221707f.

### 2026-12-24 to 25 - 6bf78e7 to 221707f
Started as "Says Who?", which settled arguments with a real web page. Learned: let an AI offer the answer, and code decide whether to believe it.

### 2026-12-25 - 208f6ec to f929c79
Rebuilt as this game, because it fits in a sentence.

### 2026-12-25 - e020e9c to d883daf
AI players tried it in rounds, and the rules changed after each. Three AI judges found that one question gave the name away and nobody noticed the news. So now there are clues first (`shared/clues.ts`), and a paper you can read.

### 2026-12-25 - 53bbf13 to 1ddad3a
Clues come in a different order each game, and names get half said (`shared/suggested.ts`). Question after question raises an eyebrow till you have a proper chat (`shared/fishing.ts`).

### 2026-12-26 - db6bf85 to 54b8bad
They speak (63eb4b7). You choose who's knocking, each with their own colours (`src/theme.ts`). Hints give an idea, not a line to copy (`src/ideas.ts`). Your partner looks different each time (`shared/arrival.ts`). You get about two minutes, and the clock stops while they talk. Music at the door (`src/music.ts`), and proper noises for the endings (`src/noises.ts`).

### 2026-12-26 - 41caef5 to 877a010
What the outside player asked for: a menu with a way out, a tutorial you can do by voice (`src/lesson.ts`), and a card that's shared with a link and a picture (`src/invitation.ts`). Whoever you've left rings the next one up about you (`shared/ringing.ts`).

### 2026-12-26 - be467cf to 1c52680
A test for "the AI's never told his name". The first version passed, and it was wrong: it missed a spot. If you said the right name and earned a clue, your words went to the AI as you'd said them, name and all. The test now covers it, and it's fixed. The end of a game shows you the gap (`src/Gap.tsx`).

### 2026-12-26 - 2ba4b20 to 570ddb1
Compared with what? We'd been saying our checks matter, so we tested it, plan first (`eval/COMPARE.md`). A good prompt does nearly as well. The name came out early in 2 of 24 games, against 3 of 24. Our own code had counted none, because it was marking its own work. It let the name out to 0 of 9 pushy players against 1 of 9, and players won 12 of 24 against 8, but ours broke small rules more often. It's too small a test to call either better. So "0 names given away" has come off every page.

The code is AI-generated under Kashif Nazir's direction.
