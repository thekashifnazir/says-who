# Says Who?

**Argue out loud. The room picks a side. Then the exact line that settles it goes up on screen.**

> **Not online yet.** The demo runs with no keys. The live path is tested with stand-ins, not the real services. Working title.

## The short version

- **It shows you the line, not an opinion.** The proof is a quote from a real page, with the link.
- **Code checks the AI.** If the quote isn't on the page word for word, it's thrown out.
- **A second look has to agree.** It sees only the quote, with the two sides swapped round.
- **It admits when it can't.** Matters of taste, and sources that disagree, get "can't settle this one".
- **Everyone's in.** Scan the code and pick a side. Nobody sees the score until the proof goes up.

## What each partner does

| Partner | Its job | Where |
|---|---|---|
| [Convex](https://convex.dev) | Rooms, votes and the reveal, live on every screen. Runs the search while people vote. Clears rooms after a day. Caps daily use. Will host the site | `convex/rooms.ts`, `convex/find.ts`, `convex/limits.ts`, `convex/crons.ts` |
| [AssemblyAI](https://www.assemblyai.com) | Turns the argument into words as it happens, and tells the speakers apart | `src/listen.ts`, `convex/voice.ts` |
| [Firecrawl](https://firecrawl.dev) | Finds pages and returns their full text, so there's something to check the quote against | `convex/lib/search.ts` |
| [Sentry](https://sentry.io) | Reports crashes, with what people said left out. Off until a DSN is set | `src/main.tsx` |

## How it decides

1. Search leaves out sites anyone can post to, such as Reddit.
2. The AI picks at most one line per page. It may pick none.
3. Code looks for that line on the page. No match, no proof.
4. A second AI call sees only the line and says who it proves right.
5. Code rules. If sources disagree, nobody wins. "You're both wrong" needs two separate sites.

The rules are in [`convex/lib/settle.ts`](convex/lib/settle.ts) and [`convex/lib/proof.ts`](convex/lib/proof.ts).

## How well it works

Forty made-up arguments, 30 with a right side and 10 without. The final code ran on all of them twice: **no wrong verdicts in 80 checks**, and 56 of 60 settled.

It didn't start there. The first run missed its pass mark by one, and earlier versions twice said "you're both wrong" when they shouldn't have. [Every run, and what changed](eval/PASS-MARK.md).

**What that doesn't show:** both sets were tuned on, the questions are well-known facts, and the live app will use a different setup. It hasn't been tested on real voices or a real room.

## Run it

```sh
npm install
npx convex dev     # first terminal
npm run dev        # second terminal
npm test
```

Keys are listed in [`.env.example`](.env.example).

## Who made it

Kashif Nazir. The code is AI-generated under his direction. [Prior art](docs/prior-art.md) · [Build log](hackathon.md)
