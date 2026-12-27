# Hackathon log

- **Project:** Have You Two Met?
- **Event:** Build Break
- **What it does:** A spoken comedy game. You've forgotten your neighbour's name, and your partner's about two minutes away. Get it out of him by chatting, out loud, without him noticing. Ask outright, or get it wrong, and that's a strike. Three and the door shuts. He really answers what you say, and the AI playing him has never been told his name.
- **Live app:** https://enchanted-avocet-117.eu-west-1.convex.site
- **Repo:** https://github.com/thekashifnazir/says-who
- **Video:** https://youtu.be/MXZy8EAtxJc (2 minutes)
- **Frontend:** Convex static hosting
- **Convex deployment:** https://enchanted-avocet-117.eu-west-1.convex.cloud
- **Components:** @convex-dev/static-hosting, @convex-dev/presence, @convex-dev/rate-limiter, @convex-dev/workflow, and our own convex-pausable-clock, on npm
- **Partner stack:** convex, assemblyai, firecrawl, supermemory, sentry, revyl
- **Convex features:** schema, tables, indexes, queries, mutations, actions, internal functions, scheduled functions, HTTP actions, crons, realtime queries, file storage, workflows, registered components
- **Auth:** none. A random key in the browser says which games and cards are yours
- **AI models:** claude-haiku-5-5 plays the person at the door, and turns the day's news into small talk. AssemblyAI does speech to text, with ElevenLabs as the backup. ElevenLabs speaks: `eleven_v4` for recordings, `eleven_v4_turbo` for new lines
- **Started:** 2026-12-24T00:14:27Z
- **Last updated:** 2026-12-27T00:30:00Z

## What's new here

- **The prize is a secret, and he mustn't notice you want it.** Most talking characters want to help you. This one's cheerfully hiding something you're too embarrassed to ask for. Each kind of question gets a different clue, so what you ask is the puzzle.
- **The AI playing him has never been told his name.** It writes his lines with a gap, and code fills it once you've earned it (`brief` in `shared/brain.ts`). `tests/never-told.test.ts` reads everything the AI's sent.
- **He starts thinking before you've finished talking.** Your words reach Convex while the button's still down. It works out an answer and his voice, and only uses them if that's what you turn out to say (`think` in `convex/games.ts`, `tests/ahead.test.ts`).
- **It comes with a Convex component anybody can use:** a countdown you can hold, let go and move. https://github.com/thekashifnazir/convex-pausable-clock

## See it in two minutes

1. https://enchanted-avocet-117.eu-west-1.convex.site/try puts you straight on the doorstep. No sign-up. Talk, or type.
2. Say "What does it say on your parcel?", or tap the blue hint. That's a clue.
3. Say "Hi, Kevin." That's a strike, unless he's called Kevin.
4. Ask "What's in the paper today?" It's a real story, and it takes the strike off.
5. Ask "What's your wifi called?" Then have a guess. Say his name and you've won.
6. Get it wrong on purpose for the gunge, and the Christmas card.

`/learn` is the tutorial. `/friend` gives somebody else the secret name, on their own phone. Two browsers will do.

**Try to cheat:** the name isn't sent to your phone till the game's over, unless he says it. Look at the network traffic. `tests/game.test.ts` tries too.

## Partner evidence

Each has one job in the game, and each ends with what's been seen working on the live site.

- **Convex:** runs the whole game, and keeps the name.
  - One query feeds every phone, and leaves the name out unless you're the friend hiding it or it's over (`view` in `convex/games.ts`).
  - He gets a head start on his answer while you're still talking (`think`), thrown away if you say something else.
  - The clock's our own component, with 17 tests, on GitHub and npm. It stops while he talks.
  - If the AI takes over 12 seconds a stand-in answers, and the late one's thrown away (`answered`).
  - Presence tells each friend whether the other's still there (`convex/presence.ts`). An HTTP action gives chat apps a preview of the link (`convex/http.ts`).
  - Wrong first names are counted live for the whole street (`convex/lib/street.ts`).
  - The day's paper is a workflow of saved steps, so a hiccup repeats one, not the lot (`edition` in `convex/news.ts`). Voices and photos sit in file storage.
  - Crons fetch the news and delete old games (`convex/crons.ts`).
  - *Seen live, 26 December 2026, 12:32 UTC:* its `street` query counted 112 rounds finished that day, tests included.
- **AssemblyAI:** the way you play. Your words show as you say them (`src/ears.ts`), on one connection for the whole round (`src/listen.ts`). The browser gets a five-second pass, never the key (`convex/voice.ts`). It listens for a hundred first names, the same for everybody. *Seen live, 26 December 2026:* whole spoken rounds on one connection each, one of them by the maker.
- **Firecrawl:** The Firecrawl Times, today's paper, and it's part of the game: chat about a story and it takes a strike off. There are up to eight a day, and "Any other news?" gets you another (`another` in `convex/games.ts`). It reads three BBC pages and the Met Office, searches for cheerful stories, and photographs each real page with the headline lit up (`convex/lib/outside.ts`). Code checks each line's in its story, names nobody and isn't grim (`shared/smalltalk.ts`). *Seen live, 26 December 2026:* that day's real story in the paper.
- **Supermemory:** the three of them gossip about you, and it picks the bit that fits what you've just said, by meaning (`fitting` in `convex/memory.ts`). If it's slow or off, a word match does it. *Run for real, 26 December 2026* (`eval/results/remember.json`): the right memory came up in 25 of 30 situations, against 14 for the word match. Its weak spot: when nothing fits, it offers something anyway. *Seen live that day:* asked about Christmas vegetables, the boss said "a man from your gym says you can't stand sprouts".
- **Sentry:** browser crashes, a code when a partner fails, one word for why a microphone wouldn't start, how long each answer took, and a check-in from the hourly clean-up. Never what anybody said (`convex/alerts.ts`, `src/main.tsx`). *Seen in Sentry, 26 December 2026:* about 5,400 timings in a day, practice and live together, and a report that Supermemory hadn't answered in 1.5 seconds. It had also caught a crash, `navigator.share is not a function`. That's fixed.
- **Revyl:** `npm run test:phone` plays the live site on a simulated phone: the tutorial, a typed question, giving up, the results (`verify/doorstep.mts`). *Seen live, 26 December 2026:* passed on an iPhone and a Pixel 7. It found four faults, with before and after pictures in `docs/phone-test/`: a dark picture (fixed in cc653d5), names printed over his face (e550fc1), the text box half hidden by a keyboard, and an arrow on top of "Copy link" (both 3538231).

**ElevenLabs** isn't a partner. It gives everybody at the door their voices (`convex/speech.ts`).

## Who decides what

1. Claude says what kind of question it was, scores a trick from 1 to 3, and writes a reply with `{name}` where the name would go.
2. Code decides what that earns: a clue, the name, a dodge or a strike (`outcomeOf`, `shared/strikes.ts`).
3. Code reads the reply. If it gives away something you hadn't earned, it's written again, or swapped for a line from `shared/ready.ts`.
4. Code decides if you got the name right, however it's spelt (`sameName` in `shared/names.ts`).

## Real players changed it most

| What they hit | What changed |
|---|---|
| Not knowing what to ask | A tutorial with three kinds of question, and hints you can tap |
| No feeling of danger | Three strikes, and the door shuts (`shared/strikes.ts`) |
| An answer about a router when they'd asked about his name | Every question we suggest gets an answer about that question, and a new clue (`tests/lastrun.test.ts`) |
| Working out the name, then having to press a button | Say it and you've won |
| A long wait | The head start |

## Proof

| Test | Result | Saved in |
|---|---|---|
| Whole rounds, about 700, on every push | just asking always ends in three strikes, small talk never wins, asking then guessing nearly always does | `tests/loop.test.ts` |
| Speed on the live site, chatty lines | his words in 1.3 seconds with half a second's head start, 1.9 without. His voice in 2.4, against 2.8. 12 replies each, typed, one laptop | `eval/results/speed.json` |
| The right gossip, by meaning | 25 of 30 with Supermemory, 14 by matching words | `eval/results/remember.json` |
| Two simulated phones | passed on an iPhone and a Pixel 7 | `docs/phone-test/` |
| Against a plain prompt, and 74 games by AI players | both from before the strikes | `eval/COMPARE.md`, `eval/results/play.json` |

A handful of real people have played so far. The numbers here are checked against the saved results by `tests/readme.test.ts`.

## Log

The entry began as a different game. Its code and results are in the git history, up to 221707f.

### 2026-12-24 to 25 - 6bf78e7 to 221707f
Started as "Says Who?", which settled arguments with a real web page. Learned: let an AI offer the answer, and code decide whether to believe it.

### 2026-12-25 - 208f6ec to 1ddad3a
Rebuilt as this game, because it fits in a sentence. AI players tried it in rounds, and the rules changed after each: clues first (`shared/clues.ts`), a paper to read, clues in a different order each game.

### 2026-12-26 - db6bf85 to 877a010
They speak. You choose who's knocking. The clock stops while they talk. Whoever you've left rings the next one up about you (`shared/ringing.ts`).

### 2026-12-26 - be467cf to 570ddb1
A test for "never told his name" passed, and it was wrong: it missed a spot. Fixed, and the test covers it. Then we compared the game with a plain prompt, plan first, and published it (`eval/COMPARE.md`).

### 2026-12-26, evening - 05bb9c7 to f12910a
Real people played, and we watched where they got stuck: three strikes, a longer tutorial, hints with a button, answers that stick to the question, the head start, and small noises while he thinks.

### 2026-12-27
The paper has pages: another story, and a button that asks him about it (`tests/turning.test.ts`). The clock component got its own public repo. This log, the README and the film describe the game as it is now.

The code is AI-generated under Kashif Nazir's direction.
