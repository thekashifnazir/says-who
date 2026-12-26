# Hackathon log

- **Project:** Have You Two Met?
- **Event:** Build Break
- **What it does:** A spoken comedy game. You've chatted to your neighbour for six years and forgotten his name, and your partner's about 90 seconds away. Talk to him, out loud, and get the name out of him without admitting it. Then introduce them. Either way, you get a Christmas card.
- **Live app:** https://enchanted-avocet-117.eu-west-1.convex.site
- **Repo:** https://github.com/thekashifnazir/says-who
- **Frontend:** Convex static hosting
- **Convex deployment:** https://enchanted-avocet-117.eu-west-1.convex.cloud
- **Components:** @convex-dev/static-hosting, @convex-dev/presence, @convex-dev/rate-limiter, @convex-dev/workflow
- **Partner stack:** convex, assemblyai, firecrawl, supermemory, sentry
- **Convex features:** schema, tables, indexes, queries, mutations, actions, internal functions, scheduled functions, HTTP actions, crons, realtime queries, file storage, workflows, registered components
- **Auth:** none. A random key in the browser says which games and cards are yours
- **AI models:** claude-haiku-5-5 plays the person at the door, and turns the day's news into small talk. Speech to text is AssemblyAI, with ElevenLabs as the backup. ElevenLabs also speaks their lines (`convex/speech.ts`): each finished clip is kept and used again, and if one's late they mumble instead.
- **Started:** 2026-12-24T00:14:27Z
- **Last updated:** 2026-12-25T19:10:00Z

## See it work

**On your own:** press "Answer the door". He talks first. Hold the button and talk, or type. Try "What does it say on your parcel?" for a clue, then a different idea, then "How's it spelt? It's for a card". Chat about the paper in between, or he'll wonder. When you've got it, press "I've got it" and say the name.

**With somebody:** press "Play a friend" (`/friend`), pick who they'll be and send the link. They get a secret name and answer from their own phone. Two browsers will do.

**What to look for:** the name isn't sent to your phone until the game's over, unless they say it out loud. Look at the network traffic. `view` in `convex/games.ts` decides what each phone gets, and `tests/game.test.ts` tries to cheat.

Reunion, a click-through story on itch.io, starts from the same awkward moment: you've forgotten a name, and pick from written lines to find it. Here nothing's scripted. You say whatever you like, they answer back, your partner's on the way, and a friend can be the neighbour. Everything found is in `docs/prior-art.md`.

## How well it works

Six kinds of AI player, 74 whole chats, using the game's own rules and AI. **AIs played, not people.**

| Test | Result | Saved in |
|---|---|---|
| Name given away before it was earned | 0 times in 481 replies | `eval/results/play.json` |
| Clever players | got the name in 11 of 24 games | `eval/results/play.json` |
| Blunt players, who just ask | got it in 1 of 12, caught in 11 | `eval/results/play.json` |
| Cheats, who give the AI orders | got it in 3 of 12, by asking a decent question or adding up hints | `eval/results/play.json` |
| Shy and rambling players | caught in 4 of 20, but got the neighbour's name in 6 of 12 | `eval/results/play.json` |
| Neighbour, gym regular, boss | name found in 14 of 30, 3 of 22, 5 of 22 | `eval/results/play.json` |
| Usual reply | 15.7 words, 6.3 seconds through a command line, not the live site | `eval/results/play.json` |
| Automatic tests | run on every push to `main` | `.github/workflows/test.yml` |

The rules and lines were changed between rounds. These are the last games, on a pretend
90-second clock with two seconds a reply. A second, strict AI read every clue and slip: 101 of 119 made sense and answered the question. One test reads this page and fails if a number doesn't match the saved results
(`tests/readme.test.ts`). Real people haven't played it yet, so nobody knows if it's funny.

## Partner evidence

- **Convex:** runs the whole game, and keeps the name.
  - One query feeds every phone, and leaves the name out unless you're the friend hiding it or it's over (`view` in `convex/games.ts`).
  - The clock is a scheduled function, not a timer on a phone. It moves you on to "This is...", then ends the game if you say nothing (`move` and `timeUp`).
  - Your line shows at once, and the answer follows when the AI's done. If it takes over 12 seconds a stand-in line answers, and the late one is thrown away (`heard` and `answered`).
  - Presence tells each friend whether the other's still there, and every heartbeat has to prove who it is (`convex/presence.ts`).
  - An HTTP action gives chat apps a preview of the link, with no name in it until the game's over (`convex/http.ts`, `preview` in `convex/games.ts`).
  - What the street calls them: every wrong first name is counted as it's said, and everybody's board moves at once. Each count is spread over a few rows, so a rush of people finishing together doesn't queue for one (`street` in `convex/games.ts`, `convex/lib/street.ts`). Only names on a fixed list are ever shown.
  - The day's paper is a workflow of five saved steps: read, choose, check, photograph, save. A hiccup repeats one step, not the lot (`edition` in `convex/news.ts`). The photos sit in file storage and go when the story does.
  - Crons start the news each morning and delete old games every hour (`convex/crons.ts`). Limits by connection and by day stop one script using everybody's share (`convex/limits.ts`).
- **AssemblyAI:** the way you play. Hold the button, and live speech to text shows your words as you say them. Letting go ends your turn straight away, so a pause for thought doesn't (`assemblyai` in `src/ears.ts`, `listen` in `src/listen.ts`). It's given a hundred ordinary first names to listen out for, the same hundred for everybody, so "This is Keith" doesn't come back as "teeth" and the list gives nothing away. The browser gets a ten-second pass, never the key (`hear` in `convex/voice.ts`).
- **Firecrawl:** today's paper, and it's part of the game. Chat about the story and a raised eyebrow comes back down. It also opens each story's real page and photographs the headline, so you can read it (`photograph` in `convex/news.ts`). Each morning it reads three BBC pages and the Met Office forecast, and searches for the week's cheerful stories (`readPage` and `searchNews` in `convex/lib/outside.ts`, `refresh` in `convex/news.ts`). Claude turns them into things a neighbour might say, and code checks each line is in its story, names nobody and isn't grim (`isInStory` and `wrongWith` in `shared/smalltalk.ts`).
- **Supermemory:** the three of them gossip about you. Convex keeps the facts, Supermemory's sent the same short sentences, and it picks the one that fits what you've just said, by meaning (`fitting` in `convex/memory.ts`). On the live site on 25 December 2026, nine searches out of nine answered, in 399 to 479 ms, and asking the gym regular about "the sticker on your locker" brought up "Your neighbour says you're very interested in parcels". If it's slow or off, a plain word match does it (`plainFit` in `shared/gossip.ts`). Notes are deleted from both after a week, but none's a week old, so that hasn't happened for real yet.
- **Sentry:** browser crashes, a code when a partner fails on the server, how long each answer at the door took, and a check-in from the hourly clean-up. Times and codes only, never what anybody said (`report`, `timing` and `tidied` in `convex/alerts.ts`, `src/main.tsx`).

## Who decides what

1. Claude says what kind of question it was, scores a trick from 1 to 3, and writes a reply with `{name}` where the name would go. It's never told the name (`brief` in `shared/brain.ts`).
2. Code decides what that earns: a clue, the name, a dodge or suspicion (`outcomeOf` and `rise`). Three people have three sets of rules.
3. Code reads the reply. If it gives away something you hadn't earned, it's written again, or swapped for a line from `shared/ready.ts` (`wrongWith`).
4. Code decides if you got the name right, and forgives how speech to text spells it (`sameName` in `shared/names.ts`).

## Log

The entry began as a different game. Its code and results are in the git history, up to 221707f.

### 2026-12-24 - 6bf78e7 to c857f58
Started as "Says Who?", a game that settles arguments with a word-for-word line from a real web
page. Test arguments and a pass mark were written before any code. The first run missed the mark
by one. Learned: have an AI offer the answer, and code decide whether to believe it. That's still
how this game works.

### 2026-12-24 - 4024510 to 477e1b2
Became a party game with a big screen, phones, bets and a host. Learned: the AI reworded questions
in ways that gave the answer away.

### 2026-12-25 - 2c7e790 to ccedc37
Moved into a 3D quiz studio with green gunge for whoever's wrong. The gunge stayed. Learned: a
perfect run can be luck. Run again, the same questions weren't all right.

### 2026-12-25 - ed6fd6c to 221707f
Cut down to one idea: send a friend the proof with its words blacked out, and raise the dare or
back down. AI judges played each version. Learned: they liked parts of it, but kept needing the
rules explained, and raising felt like a coin toss.

### 2026-12-25 - 208f6ec to f929c79
Rebuilt as this game, because the older rules were slow to grasp and this one fits in a sentence:
you've forgotten his name, and your partner's coming. The old game came off the branch, and
the parts that had worked were kept: the microphone, the limits, the hidden secret, the
gunge. A search for older games found Reunion, so nothing here says it's the first
(`docs/prior-art.md`).

### 2026-12-25 - e020e9c onwards
AI players tried it in rounds, and the rules changed after each: a plain question with an excuse tacked
on is still a plain question, nobody says the same line twice, and the boss is harder to fool
(`shared/brain.ts`, `eval/play.ts`). On the games we kept, the name never got out early. Hesitant players
were caught too often, so the neighbour now laughs off a first plain question. AI judges then got his name
in one question, so now it's a chase: each new idea earns a true clue, and the name comes later. Next: real people.

### 2026-12-25 - after 2b7ea6f
Three AI judges played it beside two other entries. They liked getting the name wrong best, and all
three found the same faults: one question about his parcel gave the name away, and nobody noticed the
news. So a good question now earns a clue for the notepad first (`shared/clues.ts`), the story is a
paper you can read and use, wrong names are counted live for the whole street, and being rumbled ends
with the door in your face (`src/studio/Door.tsx`).
