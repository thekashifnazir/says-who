<div align="center">

# ☁️ Says Who?

**Win the argument. With proof.<br>Send them a link. The exact line that proves who’s right opens on both your phones.**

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
  <a href="https://enchanted-avocet-117.eu-west-1.convex.site/d"><img src="public/shots/dare.webp" width="560" alt="The same result on two phones: a highlighted line from a web page, Jo, you’re right, and Sam’s side covered in green gunge"></a>
  <br>
  <sub>▶ <a href="https://enchanted-avocet-117.eu-west-1.convex.site/d"><b>Settle one now</b></a>. Nobody to send it to? An AI takes the other side, so you can see it through on your own.</sub>
</p>

> **In 30 seconds.** You’re arguing in the group chat. Type both sides or paste the messages, agree what the loser has to do, and send a link. The proof is found while it’s on its way, and **stays sealed until they lock in**. Then **the exact line that settles it** opens on both phones. An AI finds the line, but **code checks it’s really there**, word for word.

| **0** wrong sides | **27** of 30 right | **11** seconds | **60** saved arguments |
|:---:|:---:|:---:|:---:|
| in 60 live arguments<br><sub>each one’s first try</sub> | on the final version<br><sub>two more got a poll, one was refused</sub> | usual wait<br><sub>for a live answer</sub> | none wrong on the final version<br><sub>40 of 43 settled</sub> |

<sub>Small numbers, and an AI wrote the questions, so read these as a good sign and not a guarantee. Full tables in <a href="#results">Results</a>.</sub>

> 💡 Every section opens with a one-line answer. Click any ▸ line for the detail.

### See it for yourself

| Do this | You’ll see |
|---|---|
| [Settle an argument](https://enchanted-avocet-117.eu-west-1.convex.site/d) | Type both sides, seal it, then send the link or let an AI take their side. Usually found within 30 seconds |
| [Argue with an AI](https://enchanted-avocet-117.eu-west-1.convex.site), under Play a game | Roxy takes the other side, out loud. Talk or type for a minute, and see if you can win over her jury |
| [Watch it settle a real one](https://enchanted-avocet-117.eu-west-1.convex.site/live), under Play a game | Everything live except the two AI voices: hearing, searching, checking, ruling. Under a minute |
| [Try to fool it](https://enchanted-avocet-117.eu-west-1.convex.site/how) | Change one word of a real line and our code throws it out |

### Contents

1. [🎮 The games](#games)
2. [🧭 How it works](#how)
3. [🔌 What each tool does](#tools)
4. [📊 How well it works](#results)
5. [🚀 Run it](#run)
6. [🚧 Known limits](#limits)

---

## <a name="games"></a>1. 🎮 The games

**Settle it by link when they’re somewhere else, or argue it out when they’re in the room.**

| | You need | What happens |
|---|---|---|
| **Settle it by link** | Two people, any two phones | You send your side, they lock in theirs, and the proof opens for both. Anyone else with the link can back a side first. The loser owes the forfeit you agreed, and there’s a picture to post back in the chat |
| **Argue it out** | 3 or more, a big screen, your phones, a microphone | Two argue, the room votes before and after, then the proof settles it. First to 1,000 points |
| **Argue with an AI** | Just you, 2 minutes, a microphone or a keyboard | Roxy takes the other side and argues back, out loud. Win over three AI jurors, then the proof settles it |
| **A real one, live** | 1 minute, no microphone | Two AI voices argue and it settles it on the spot |
| **Solo quiz** | Just you, 2 minutes | Five questions people get wrong. Be quicker than the internet and beat an AI |

**Why not just ask a chatbot?** They tend to side with whoever’s asking. [One study](https://arxiv.org/abs/2505.13995) of 11 AI models gave them both sides of the same moral row, and 48% of the time they told both people they weren’t in the wrong. Here there’s one question, one page, and you both see it at once.

**Why argue out loud?** You get 100 points for every mind you change, **even if you’re wrong**. Everyone votes, each side gets 20 seconds, everyone votes again, and only then does the proof go up. If you were talked round, your bet went with you.

**No right answer?** Then it finds a real poll and the most popular answer wins, clearly marked as taste and not fact. Or skip that, and changing minds is all there is.

<details>
<summary><b>The AIs you can play against, and what they really knew</b></summary>

<br>

Each one answered all 29 of our questions from memory, with no searching. We asked twice with the sides swapped, and the first answer counts. [Every answer is saved](eval/results/opponents), and [this asked them](eval/opponents.ts).

| Opponent | Made by | Parameters | Got right |
|---|---|---|---|
| Llama 3.1 | Meta | 8 billion | 15 of 29 |
| Qwen 2.5 3B | Alibaba | 3 billion | 17 of 29 |
| Ministral 3 | Mistral | 8.9 billion | 23 of 29 |
| Gemma 4 12B | Google | 12 billion | 25 of 29 |
| Inkling 2 Mini | Thinking Machines | 26 billion | 25 of 29 |
| Claude Haiku 5.5 | Anthropic | Not published | 25 of 29 |
| GPT-6 Luna | OpenAI | Not published | 27 of 29 |
| Claude Sonnet 5.6 | Anthropic | Not published | 29 of 29 |

We also asked Gemma 3 12B (21), Qwen 3.5 9B (22), Qwen 4 35B (23), GPT-6.1 Sol (29), Claude Opus 5.6 (29), Claude Fable 5.2 (29). They aren't in the game, to keep the list short.

The open ones ran on a laptop. Claude and GPT were asked through their makers' own command-line tools, with GPT on low effort. It's one go each on 29 questions, so it's a game and not a ranking.

Every hand of five has at least one your opponent missed, if it missed any. 
After each question you see how many people got it wrong when a published survey or study asked them. Your speed bonus drains at the speed of our first search, about 22 seconds: we timed 16 of the 29, and the rest use the middle time. The search is about three times quicker now, so you’ve got the easier clock.

</details>

---

## <a name="how"></a>2. 🧭 How it works

**An AI offers the line. Code decides whether to believe it.**

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/media/how-it-works-tall.svg">
    <img src="docs/media/how-it-works-wide.svg" width="100%" alt="How an argument gets settled. Two people argue and AssemblyAI turns it into words. Claude works out the question and two sides. Then everyone votes on their phones while Tavily searches, Claude offers a line, our code checks it is on the page word for word, Claude takes a second look, our code rules and Firecrawl photographs the page. The proof goes up on the big screen and the scores move. A frame marked Convex goes round all of it: Convex runs every step and keeps all the phones in sync.">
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
| [Convex](https://convex.dev) | Keeps every screen in step, runs the search while people vote, hosts the site | Nothing runs | `convex/` |
| [AssemblyAI](https://www.assemblyai.com) | Turns the argument into words, tells the speakers apart, and times who hogged the floor | ElevenLabs listens, or you type | `src/ears.ts`, `convex/voice.ts` |
| [Firecrawl](https://firecrawl.dev) | Opens the winning page to check the line is really there, lights it up and photographs it. If it can’t, the screen says so | The line shows as text | `convex/lib/outside.ts` |
| [Sentry](https://sentry.io) | Tells us when something breaks, and which step of a search was slow. Never what people said | The game carries on | `convex/alerts.ts` |
| Tavily | Searches, and returns each page’s full text | Firecrawl searches | `convex/lib/search.ts` |
| Claude | Turns the argument, or a pasted chat, into one question, finds the line, and takes the second look | No points lost | `convex/voice.ts`, `shared/chat.ts`, `shared/settle.ts` |
| ElevenLabs | Roxy, who argues back when you’re on your own. Google’s Gemini writes her lines | You skip to the proof | `agent/roxy.mjs`, `convex/rival.ts` |

The cloud’s voice is an ElevenLabs one too, recorded once and played from files.

<details>
<summary><b>How Roxy and her jury are kept honest</b></summary>

<br>

- **She never decides who’s right.** The search starts when you do, with the same checks as every other round.
- **A juror can only switch by quoting the side that won them over.** Code checks somebody really said it. If not, they stay put.
- **The jury isn’t told which of you is the AI.** In 36 hearings, the better lines won whoever said them, silence lost, and giving the jury orders got nowhere. [The results](eval/results/jury.json).
- **She was given eight rules and tested on each one ten times:** no invented evidence, says she’s an AI, no cruelty, drops the act if you’re upset. 80 out of 80 passed. Claude Haiku kept drifting on to the player’s side, so Gemini plays her.

</details>

<details>
<summary><b>How the link stays sealed</b></summary>

<br>

- **The server never sends the answer early.** Until the other person locks in, neither phone has it, and nor does the preview your chat app shows.
- **You can fix your own side, not theirs.** Say “that’s not what I said” and it’s sealed again with the new wording. After you both lock in, nobody can change a word.
- **A pasted chat has to be quoted.** Code checks both lines really are in the messages. In 24 tries on 12 chats, it got who said what the right way round every time, and turned down the private and the cruel ones. [Every answer](eval/results/chat.json).
- **Links last about a week.** Then the names, the sides and the forfeit are deleted.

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

The solo quiz needs no keys. The rest are listed in [`.env.example`](.env.example).

---

## <a name="limits"></a>6. 🚧 Known limits

- **It can be wrong, and so can the web.** Every proof has a link, so follow it.
- **Two real people haven’t tried it yet.** AI voices have, with room noise added: [three whole parties](eval/results/ai-parties.json), each with three more phones voting, and [six rounds against Roxy](eval/results/roxy-rounds.json). They speak more clearly than people do.
- **Live look-ups are limited each day,** because it runs on free plans and credits. The solo quiz doesn’t need them.
- **English only.**

---

Made by [Kashif Nazir](https://kashifnazir.com). The code is AI-generated under his direction. [Prior art](docs/prior-art.md) · [Credits](CREDITS.md) · [Licence](LICENSE) · [Build log](hackathon.md)
