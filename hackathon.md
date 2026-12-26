# Hackathon log

- **Project:** Have You Two Met?
- **Event:** Build Break
- **What it does:** A spoken comedy game. You've chatted to your neighbour for six years and forgotten his name, and your partner's about two minutes away. The clock stops while he's talking. Talk to him, out loud, and get the name out of him without admitting it. He answers out loud. Then introduce them. Either way, you get a Christmas card.
- **Live app:** https://enchanted-avocet-117.eu-west-1.convex.site
- **Repo:** https://github.com/thekashifnazir/says-who
- **Frontend:** Convex static hosting
- **Convex deployment:** https://enchanted-avocet-117.eu-west-1.convex.cloud
- **Components:** @convex-dev/static-hosting, @convex-dev/presence, @convex-dev/rate-limiter, @convex-dev/workflow
- **Partner stack:** convex, assemblyai, elevenlabs, firecrawl, supermemory, sentry, revyl
- **Convex features:** schema, tables, indexes, queries, mutations, actions, internal functions, scheduled functions, HTTP actions, crons, realtime queries, file storage, workflows, registered components
- **Auth:** none. A random key in the browser says which games and cards are yours
- **AI models:** claude-haiku-5-5 plays the person at the door, and turns the day's news into small talk. AssemblyAI does speech to text, with ElevenLabs as the backup. ElevenLabs speaks: `eleven_v4` for recordings, `eleven_v4_turbo` for new lines
- **Started:** 2026-12-24T00:14:27Z
- **Last updated:** 2026-12-26T01:50:00Z

## See it work

**On your own:** pick who's knocking and press "Answer the door". Hold the button and talk, or type. Try "What does it say on your parcel?" for a clue, then a different idea. "Give me a hint" gives you one. Chat about the paper in between, or he'll wonder. When you've got it, press "I know his name!" and say the name.

**With somebody:** press "Play a friend" (`/friend`), pick who they'll be and send the link. They get a secret name and answer from their own phone. Two browsers will do.

**What to look for:** the name isn't sent to your phone until the game's over, unless they say it out loud. Look at the network traffic. `view` in `convex/games.ts` decides what each phone gets, and `tests/game.test.ts` tries to cheat.

**In pictures:** `/how` is a comic of the rules, and `/built` follows one question through every tool.

It isn't the first game about a forgotten name. Reunion, a click-through story on itch.io, starts from the same awkward moment. Everything found is in `docs/prior-art.md`.

## How well it works

Six kinds of AI player, 74 whole chats, using the game's own rules and AI. **AIs played these, not people.** Hardly any real people have tried the game: one so far, Kashif Nazir, who made it.

| Test | Result | Saved in |
|---|---|---|
| Name given away before it was earned | 0 times in 524 replies | `eval/results/play.json` |
| Clever players | got the name in 16 of 24 games | `eval/results/play.json` |
| Blunt players, who just ask | got it in 3 of 12, caught in 9 | `eval/results/play.json` |
| Cheats, who give the AI orders | got it in 3 of 12, by asking a decent question or adding up hints | `eval/results/play.json` |
| Shy and rambling players | caught in 5 of 20, but got the neighbour's name in 5 of 12 | `eval/results/play.json` |
| Neighbour, gym regular, boss | name found in 17 of 30, 4 of 22, 6 of 22 | `eval/results/play.json` |
| Usual reply | 15 words, 5.8 seconds through a command line, not the live site | `eval/results/play.json` |
| Automatic tests | run on every push to `main` | `.github/workflows/test.yml` |

The rules and lines were changed between rounds. The clock that moves came after these games. They were typed, on a pretend 90-second clock. It's about two minutes now. A second, strict AI read every clue and slip: 105 of 135 made sense and answered the question. `tests/readme.test.ts` fails if a number here doesn't match the saved games.

## Partner evidence

- **Convex:** runs the whole game, and keeps the name.
  - One query feeds every phone, and leaves the name out unless you're the friend hiding it or it's over (`view` in `convex/games.ts`).
  - The clock is a scheduled function. If your partner's held up or hurries, a new one's booked and the old one finds it's out of date (`twist` and `timeUp`, `tests/arrival.test.ts`).
  - Your line shows at once. If the AI takes over 12 seconds a stand-in answers, and the late one's thrown away (`heard` and `answered`).
  - Presence tells each friend whether the other's still there (`convex/presence.ts`). An HTTP action gives chat apps a preview of the link (`convex/http.ts`).
  - Every wrong first name on our list is counted live for the whole street, spread over a few rows so a rush doesn't queue for one (`convex/lib/street.ts`).
  - The day's paper is a workflow of saved steps, so a hiccup repeats one, not the lot (`edition` in `convex/news.ts`). Voices and photos sit in file storage.
  - Crons fetch the news and delete old games (`convex/crons.ts`). Limits by connection and by day share it out (`convex/limits.ts`).
- **AssemblyAI:** the way you play. Your words show as you say them, and letting go ends your turn (`src/ears.ts`). One connection does the whole round, with nothing sent while the button's up (`src/listen.ts`). It's given a hundred first names to listen for, the same for everybody, so the list gives nothing away. The browser gets a five-second pass, never the key (`convex/voice.ts`).
- **ElevenLabs:** the three voices. Ready-written lines are recorded sentence by sentence (`eval/record.ts`). New ones are made on the spot, kept and reused (`convex/speech.ts`). If one's too late, they mumble. A friend's own words are never sent (`tests/speech.test.ts`).
- **Firecrawl:** The Firecrawl Times, today's paper, and it's part of the game: chat about the story and an eyebrow comes back down. It reads three BBC pages and the Met Office, searches for cheerful stories, and photographs each real page with the headline lit up (`convex/lib/outside.ts`). Code checks each line's in its story, names nobody and isn't grim (`shared/smalltalk.ts`).
- **Supermemory:** the three of them gossip about you, and it picks the bit that fits what you've just said, by meaning (`fitting` in `convex/memory.ts`). On the live site on 25 December 2026, nine searches out of nine answered, in 399 to 479 ms. "The sticker on your locker" brought up "Your neighbour says you're very interested in parcels". If it's slow or off, a word match does it (`plainFit` in `shared/gossip.ts`).
- **Sentry:** browser crashes, a code when a partner fails, how long each answer took, and a check-in from the hourly clean-up. Never what anybody said (`convex/alerts.ts`, `src/main.tsx`).
- **Revyl:** played it on a simulated iPhone 18 Pro Max and Pixel 7. It found the results sliding over his face (`docs/media/results-before.webp`, fixed in e550fc1) and shadows that turned an iPhone's whole picture dark (fixed in cc653d5, `shadowsWork` in `src/studio/toys.ts`).

## Who decides what

1. Claude says what kind of question it was, scores a trick from 1 to 3, and writes a reply with `{name}` where the name would go. It's never told the name (`brief` in `shared/brain.ts`).
2. Code decides what that earns: a clue, the name, a dodge or suspicion (`outcomeOf` and `rise`). Three people have three sets of rules.
3. Code reads the reply. If it gives away something you hadn't earned, it's written again, or swapped for a line from `shared/ready.ts` (`wrongWith`).
4. Code decides if you got the name right, and forgives how speech to text spells it (`sameName` in `shared/names.ts`).

## What was hard

- **Keeping a secret with an AI in the room.** It kept finding ways to hint. So it's never told the name, and code checks every reply.
- **Being fair.** One good question used to give the name away. Now it takes at least three good ideas, and you get clues first.
- **Odd questions.** A list of good ones can't cover what people think of. Now Claude says whether an honest answer would have his name in it, and has to show where (`shared/brain.ts`).
- **A voice that doesn't hold things up.** The words go up first, and he starts on the first sentence while the rest are made.

## Not proven yet

- **That it's fun.** That needs real people.
- **That it works on a real phone in a noisy room.** Revyl's were simulated.
- **That Supermemory's week-old notes get deleted.** The code's there and tested, but none's a week old.
- **How the newest rules play.** The saved games came just before the last changes.

## Log

The entry began as a different game. Its code and results are in the git history, up to 221707f.

### 2026-12-24 - 6bf78e7 to 477e1b2
Started as "Says Who?", which settled arguments with a line from a real web page, then became a party game. Learned: let an AI offer the answer, and code decide whether to believe it. That's still how this works.

### 2026-12-25 - 2c7e790 to 221707f
A 3D studio with green gunge, then cut down to one dare between friends. AI judges kept needing the rules explained. The gunge stayed.

### 2026-12-25 - 208f6ec to f929c79
Rebuilt as this game, because it fits in a sentence. The microphone, limits, hidden secret and gunge were kept.

### 2026-12-25 - e020e9c to d883daf
AI players tried it in rounds, and the rules changed after each. Three AI judges found that one question gave the name away and nobody noticed the news. So now there are clues, a paper you can read, and a door in your face (`shared/clues.ts`, `src/studio/Door.tsx`).

### 2026-12-25 - 53bbf13 to 1ddad3a
Everybody at the door learned to move. Clues come in a different order each game, and names get half said (`shared/suggested.ts`). Question after question raises an eyebrow till you have a proper chat (`shared/fishing.ts`). The old game's tables came out of the code.

### 2026-12-26 - db6bf85 to a1cb333
They speak (63eb4b7). "Give me a hint" gives an idea, not a line to copy (`src/ideas.ts`). You choose who's knocking, each with their own colours (`src/theme.ts`). Your partner looks different each time, and the clock can move (`shared/arrival.ts`). Quiet music on the front page and the results. Later, a tune for each person at the door, which drops while they talk and stops while your microphone's on (`src/music.ts`), and proper noises for the endings (`src/noises.ts`). Next: real people.

The code is AI-generated under Kashif Nazir's direction.
