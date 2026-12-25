<div align="center">

# ☁️ Says Who?

**For the friend who’s never wrong.<br>The proof’s found, but it’s blacked out. Do they raise, or back down?**

_Built for Build Break, December 2026_

![Convex](https://img.shields.io/badge/runs_on-Convex-ee342f)
![AssemblyAI](https://img.shields.io/badge/hears_you-AssemblyAI-2742a6)
![Firecrawl](https://img.shields.io/badge/photographs_proof-Firecrawl-ff6f57)
![Sentry](https://img.shields.io/badge/watched_by-Sentry-362d59)
[![Tests](https://github.com/thekashifnazir/says-who/actions/workflows/test.yml/badge.svg)](https://github.com/thekashifnazir/says-who/actions/workflows/test.yml)
![Licence: MIT](https://img.shields.io/badge/licence-MIT-4c9a2a)

[**Play it**](https://enchanted-avocet-117.eu-west-1.convex.site) · [**How it works**](#how) · [**Results**](#results) · [**Run it**](#run) · [**Build log**](hackathon.md)

</div>

<p align="center">
  <a href="https://enchanted-avocet-117.eu-west-1.convex.site/play"><img src="docs/media/nerve.webp" width="760" alt="Three moments on a phone: the front page asking whether sharks or trees came first, a line with most of its words blacked out and the buttons Raise and Back down, and the line open, with the loser covered in green gunge"></a>
  <br>
  <sub>▶ <a href="https://enchanted-avocet-117.eu-west-1.convex.site/play"><b>Play a round against an AI</b></a>. Pick a side and you’re in.</sub>
</p>

> **In 30 seconds.** You’ve got a friend who’s never wrong. Next time you argue, send them a link. Says Who? finds **the exact line on a real web page that settles it**, and puts it on both phones with the words blacked out. Now it’s about nerve. **Raise**, and the dare gets bigger and a few more words come off. Or **back down** and pay up, even if you were right. An AI finds the line, but **code checks it’s really there**, word for word.

| **0** wrong sides | **27** of 30 right | **11** seconds | **60** saved arguments |
|:---:|:---:|:---:|:---:|
| in 60 live arguments<br><sub>each one’s first try</sub> | on the final version<br><sub>two more got a poll, one was refused</sub> | usual wait<br><sub>for a live answer</sub> | none wrong on the final version<br><sub>40 of 43 settled</sub> |

<sub>Small numbers, and an AI wrote the questions, so read these as a good sign and not a guarantee. Full tables in <a href="#results">Results</a>.</sub>

> 💡 Every section opens with a one-line answer. Click any ▸ line for the detail.

### See it for yourself

| Do this | You’ll see |
|---|---|
| [Play the AI](https://enchanted-avocet-117.eu-west-1.convex.site/play) | Pick a side. Roxy takes the other one, raises, bluffs, and owns up at the end. The questions are tricky on purpose |
| [Start your own argument](https://enchanted-avocet-117.eu-west-1.convex.site/d) | Say it, type it or paste a chat, then send the link. Open it in a second browser to be both people |
| [Try to fool it](https://enchanted-avocet-117.eu-west-1.convex.site/how) | Change one word of a real line and our code throws it out |

### Contents

1. [🎮 The game](#games)
2. [🧭 How it works](#how)
3. [🔌 What each tool does](#tools)
4. [📊 How well it works](#results)
5. [🚀 Run it](#run)
6. [🚧 Known limits](#limits)

---

## <a name="games"></a>1. 🎮 The game

**Two buttons: raise, or back down.**

| Go | What’s happening |
|---|---|
| **How sure are you?** | You both say, from fairly to bet the house. Neither of you sees the other’s answer till the end |
| **Start** | The line’s on screen with one word showing, and you can see which site it’s from |
| **Raise** | The dare goes up a step, from “makes the tea once” towards “makes the tea for ever”, more words come off, and you both get a clue. Then it’s their go |
| **Clues** | Real lines from the pages it read, word for word. Some point the wrong way, which is the fun of it. They’ve no part in deciding who’s right |
| **Back down** | You owe what you’d already agreed to. The line opens anyway, so you find out if you were right all along |
| **Four raises** | That’s the top. Open it, or back down. Whoever’s wrong owes the lot |
| **The end** | The line, the page it’s on, and “Dave was 95% sure. Dave was wrong.” |

Anyone else with the link can watch and back a side. If they wander off, you can open it after two minutes. At the end there’s a picture to post back in the chat.

**On your own?** You play Roxy, an AI. She says how sure she is from memory, before the game starts, and never sees the proof. So she can be wrong, she can bluff, and she tells you afterwards.

**No right answer?** Milk first or tea first gets a real poll, marked as taste and not fact.

**Why not just ask a chatbot?** They tend to side with whoever’s asking. [One study](https://arxiv.org/abs/2505.13995) of 11 AI models gave them both sides of the same moral row, and 48% of the time they told both people they weren’t in the wrong.

> The first version was a whole party, with a big screen, a voting room and quizzes. It did too much, so this is the one idea worth keeping.

---

## <a name="how"></a>2. 🧭 How it works

**An AI offers the line. Code decides whether to believe it.**

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/media/how-it-works-tall.svg">
    <img src="docs/media/how-it-works-wide.svg" width="100%" alt="How a game works. You say, type or paste an argument and AssemblyAI turns speech into words. Claude works out the question and two sides. You send the link while Tavily searches, Claude offers a line, our code checks it is on the page word for word, Claude takes a second look, our code rules and Firecrawl photographs the page. The line goes up on both phones blacked out, and you raise or back down until it opens. A frame marked Convex goes round all of it: Convex runs every step and keeps the hidden words off both phones.">
  </picture>
</p>

<details>
<summary><b>The rules, step by step</b></summary>

<br>

1. Search leaves out sites anyone can post to, such as Reddit.
2. The AI picks at most one line per page, or two if they compare numbers. It may pick none.
3. Code looks for that line on the page. No match, no proof.
4. A second AI call sees the line, and the text around it, and says who it proves right.
5. If the pages disagree, or only sites we don’t know have the answer, it searches once more, just the big names: encyclopaedias, museums, universities, major news.
6. Code rules. If sources still disagree, nobody wins, unless three separate sites agree and only one doesn’t. "You're both wrong" needs two separate sites.

A matter of taste skips all that and gets a poll. It’s asked "is this only taste?" on its own, and leans towards fact: none of the 98 facts we tried went to a poll by mistake, and it spotted 16 of 17 matters of taste. [Every answer](eval/results/taste.json).

The rules are in [`shared/settle.ts`](shared/settle.ts) and [`shared/proof.ts`](shared/proof.ts).

</details>

---

## <a name="tools"></a>3. 🔌 What each tool does

**Each one has a single job, and most have a backup.**

| Tool | Its job | If it’s down | Where |
|---|---|---|---|
| [Convex](https://convex.dev) | Runs the search while the link’s on its way, takes turns, keeps the hidden words off both phones, hosts the site | Nothing runs | `convex/` |
| [AssemblyAI](https://www.assemblyai.com) | Hears you say what you’re arguing about, and tells two voices apart if you’re both there | ElevenLabs listens, or you type | `src/ears.ts`, `convex/voice.ts` |
| [Firecrawl](https://firecrawl.dev) | Opens the winning page to check the line is really there, lights it up and photographs it. If it can’t, the screen says so | The line shows as text | `convex/lib/outside.ts` |
| [Sentry](https://sentry.io) | Tells us when something breaks, and which step of a search was slow. Never what people said | The game carries on | `convex/alerts.ts` |
| Tavily | Searches, and returns each page’s full text | Firecrawl searches | `convex/lib/search.ts` |
| Claude | Works out the question, finds the line, takes the second look, and is Roxy’s memory | No points lost | `shared/chat.ts`, `shared/settle.ts`, `shared/nerve.ts` |
| ElevenLabs | Roxy’s voice, recorded in advance. Also the backup ears | You read what she says | `public/roxy/`, `convex/voice.ts` |

<details>
<summary><b>How the words stay hidden, and how Roxy is kept honest</b></summary>

<br>

- **A hidden word is never sent.** Each phone gets a gap, not the word and not how long it is. "Edinburgh" and "Bristol" would give themselves away.
- **Words that would settle it stay hidden till it opens:** anything in either answer, numbers, and words like "not", "never" and "myth". You get one word to start with, or the first go would be a guess.
- **Clues are quotes, and code checks them.** Two AI checks weigh each one, and if both say it gives the game away, it’s out. In 16 test games, a raise changed how things looked in 14 with clues and 10 without. An AI was the one looking, and 16 isn’t many. [Every game](eval/results/clues-claims.json).
- **The server decides whose go it is.** You can’t raise twice, or out of turn, and nobody can change the wording once you’re both in.
- **The line can’t change mid-game,** even if a better photo turns up.
- **Roxy goes from memory.** She’s asked how sure she is before the game, and isn’t told what the search found. Sure of herself, she raises. If not, she might bluff.
- **A pasted chat has to be quoted.** Code checks both lines really are in the messages. In 51 tries on 17 chats, it got who said what the right way round every time, and turned down the private, the cruel and the ones only you could know. [Every answer](eval/results/chat.json).
- **The ready-made questions are looked up once a week** and then start straight away, so trying it out can’t run out. The result says which day it was checked. Your own argument is always looked up fresh, and never kept for anyone else.
- **Links last about a week.** Then the names, the sides and the dare are deleted.

The rules are in [`shared/nerve.ts`](shared/nerve.ts) and [`convex/dare.ts`](convex/dare.ts), and the attempts to cheat are in [`tests/dare.test.ts`](tests/dare.test.ts).

</details>

---

## <a name="results"></a>4. 📊 How well it works

**On first tries it has never named the wrong side. Run again and again, it was wrong 2 times in 150.**

Real arguments, each run through the app with its live services. The right answers were written down first.

| | First try, 14 arguments | Next, 16 new ones | Latest, 30 new ones |
|---|---|---|---|
| Named the wrong side | **0** | **0** | **0** |
| Right result | 10 | 15 | 30 |
| Said it couldn't settle one it should have | 4 | 1 | 0 |
| Usual wait | 15 seconds | 7 seconds | 7 seconds |

<details>
<summary><b>Who wrote the questions, what went wrong, and what this doesn’t show</b></summary>

<br>

An independent AI auditor wrote the latest 30, checked each answer against at least two sources where there was one to find, and [they were saved here before any was run](eval/claims-audit-30.json). All 30 came out right first time, which was partly luck. We ran them five more times while improving how pages are chosen: 140 of 150 right, 8 refused, and 2 wrong, both on the same question. It took "Most accounts credit Glasgow" as proof of where chicken tikka masala was invented. A line that only tells you what people say no longer counts, and the final run had none wrong. [Every repeat](eval/results/live-audit-30-repeats.json).

Then two things changed. When the first pages disagree, it now searches once more, only on big-name sites, and two of them have to agree. And when it’s a matter of taste, it looks for a poll. On that version the same 30 gave 27 right, 1 refused and 0 wrong. The other two are matters of taste it used to refuse, and now they show a poll. [Every answer](eval/results/live-audit-30-second-search.json). Last, an answer that only came from sites nobody knows now has to go and look for a big name too. The first run of that refused 3, because it dropped a good answer when the big names couldn’t agree. With that put right it’s back to 27 right, 1 refused, 0 wrong and the same two polls, but the usual wait went from 7 seconds to 11. [Both runs](eval/results/live-audit-30-big-names.json). We also tried 17 matters of taste, such as milk first or last. 14 had a real poll. The three it refused included a brother’s haircut and a sister’s cake. [Every poll](eval/results/taste-polls.json).

In 22 one side is right, in 4 both are wrong, and in 4 the right result is to refuse. [Every quote it found](eval/results/live-audit-30.json).

An independent AI auditor also wrote the first 14. The AI that builds the app wrote the 16, and they're well-known facts, so they may be easier. The auditor's 14 have since been run again and all came out right, but we'd seen them by then.

Before that, on saved pages: no wrong verdicts on 20 arguments it had never seen. On the 40 we tuned on, one of the last runs got one wrong. A page saying adults have "between 206 and 213 bones" was taken as proof of 212. A range that only allows an answer no longer counts. [Every run, and what changed](eval/PASS-MARK.md).

**What this doesn't show:** these are small numbers, and AIs wrote the questions. Two AI voices arguing into the microphone were heard and settled correctly. Two real people haven't tried it yet.

</details>

---

## <a name="run"></a>5. 🚀 Run it

```sh
npm install
npx convex dev     # first terminal
npm run dev        # second terminal
npm test
```

It needs a search key and an Anthropic key to find proof. All of them are listed in [`.env.example`](.env.example).

---

## <a name="limits"></a>6. 🚧 Known limits

- **It can be wrong, and so can the web.** Every proof has a link, so follow it.
- **Two real people haven’t tried it yet.** Scripts have, and so have [AI players](eval/players/play.sh), each with their own character and a pretend phone. That finds confusing words, not whether it’s fun. [What they said](eval/results/players.json).
- **Live look-ups are limited each day,** because it runs on free plans and credits.
- **English only.**

---

Made by [Kashif Nazir](https://kashifnazir.com). The code is AI-generated under his direction. [Prior art](docs/prior-art.md) · [Credits](CREDITS.md) · [Licence](LICENSE) · [Build log](hackathon.md)
