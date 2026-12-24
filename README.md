# Says Who?

**Can you beat the internet? Win the argument from memory, before it finds the line that proves you right.**

![The demo: a scripted argument, you pick a side on a phone, and the line that settles it goes up on the big screen](docs/media/party.gif)

> **[Play it](https://enchanted-avocet-117.eu-west-1.convex.site).** The demo needs no microphone. It runs on free plans, so live look-ups are limited each day.

## Two ways to play

- **On your own:** five things people get wrong. Your bonus drains away while the internet looks it up, at the speed our search really took. We’ve timed 16 of the 29 questions, and the rest use the middle time. An AI you choose plays from memory too. Then see how many people got it wrong when a published survey or study asked them.
- **With friends:** two people argue out loud, everyone else picks a side on their phone, and the line that settles it goes up on screen. No argument handy? Ask for one. No right answer? Then it’s force of will: the game picks a speaker for each side, everybody votes again, and they score for every mind they change. First to 1,000 wins.

Pick your opponent. Each one answered all 29 of our questions from memory, with no searching. We asked twice with the sides swapped, and the first answer counts. [Every answer is saved](eval/results/opponents.json):

| Opponent | Size | Got right |
|---|---|---|
| Llama 3.1 | 8 billion parameters | 15 of 29 |
| Ministral 3 | 8.9 billion parameters | 23 of 29 |
| Claude Haiku 5.5 | Not published | 25 of 29, and certain about all four it missed |
| Claude Sonnet 5.6 | Not published | 29 of 29 |

Every hand of five has at least one your opponent missed, if it missed any. Claude Haiku is the one that turns up in group games.

## The short version

- **It shows you the line, not an opinion.** The proof is a quote from a real page, with the link. When it can, it shows a picture of the page itself with the line lit up.
- **Code checks the AI.** If the quote isn't on the page word for word, it's thrown out.
- **A second look has to agree.** It sees the quote and the text around it, with the two sides swapped round. It never sees what the first look decided.
- **It admits when it can't.** Matters of taste, and sources that disagree, get "can't settle this one".
- **Everyone's in.** Scan the code and pick a side. Nobody sees the score until the proof goes up.

## What each partner does

| Partner | Its job | Where |
|---|---|---|
| [Convex](https://convex.dev) | Rooms, votes and the reveal, live on every screen. Runs the search while people vote. Clears rooms after a day. Caps daily use. Hosts the site | `convex/rooms.ts`, `convex/find.ts`, `convex/limits.ts`, `convex/crons.ts` |
| [AssemblyAI](https://www.assemblyai.com) | Turns the argument into words as it happens, and tells the speakers apart | `src/listen.ts`, `convex/voice.ts` |
| [Firecrawl](https://firecrawl.dev) | Opens the winning page, finds the line, lights it up and photographs it, so you see the proof where it really lives. Searches too, if Tavily is down | `convex/lib/outside.ts` |
| [Sentry](https://sentry.io) | Reports crashes, and when the microphone or search fails, with what people said left out. | `src/main.tsx`, `convex/alerts.ts` |

Outside the partner list: Tavily searches and returns the full text of each page. ElevenLabs listens if AssemblyAI is down. Claude reads the pages, and the internet’s voice is an ElevenLabs one, recorded once and played from files. It’s labelled as AI on the site.

## How it decides

1. Search leaves out sites anyone can post to, such as Reddit.
2. The AI picks at most one line per page, or two if they compare numbers. It may pick none.
3. Code looks for that line on the page. No match, no proof.
4. A second AI call sees the line, and the text around it, and says who it proves right.
5. Code rules. If sources disagree, nobody wins, unless three separate sites agree and only one doesn’t. "You're both wrong" needs two separate sites.

The rules are in [`shared/settle.ts`](shared/settle.ts) and [`shared/proof.ts`](shared/proof.ts).

## How well it works

Real arguments, each run through the app with its live services. The right answers were written down first.

| | First try, 14 arguments | Now, 16 new ones |
|---|---|---|
| Named the wrong side | **0** | **0** |
| Right result | 10 | 15 |
| Said it couldn't settle one it should have | 4 | 1 |
| Usual wait | 15 seconds | 7 seconds |

An independent AI auditor wrote the first 14. The AI that builds the app wrote the 16, and they're well-known facts, so they may be easier. The auditor's 14 have since been run again and all came out right, but we'd seen them by then.

Before that, on saved pages: no wrong verdicts on 20 arguments it had never seen. On the 40 we tuned on, one of the last runs got one wrong. A page saying adults have "between 206 and 213 bones" was taken as proof of 212. A range that only allows an answer no longer counts. [Every run, and what changed](eval/PASS-MARK.md).

**What this doesn't show:** these are small numbers, and none wrong in 16 could still be hiding a real rate of about one in six. Two AI voices arguing into the microphone were heard and settled correctly. Two real people haven't tried it yet.

## Run it

```sh
npm install
npx convex dev     # first terminal
npm run dev        # second terminal
npm test
```

Keys are listed in [`.env.example`](.env.example).

## Who made it

Kashif Nazir. The code is AI-generated under his direction. [Prior art](docs/prior-art.md) · [Credits](CREDITS.md) · [Licence](LICENSE) · [Build log](hackathon.md)
