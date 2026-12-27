<div align="center">

# 🚪 Have You Two Met?

**You’ve forgotten your neighbour’s name. Get it out of him without him noticing.<br>Your partner’s two minutes away, and you’ll have to introduce them.**

_Built for Build Break, December 2026_

![Convex](https://img.shields.io/badge/runs_on-Convex-ee342f)
![AssemblyAI](https://img.shields.io/badge/hears_you-AssemblyAI-2742a6)
![Firecrawl](https://img.shields.io/badge/finds_small_talk-Firecrawl-ff6f57)
![Supermemory](https://img.shields.io/badge/picks_the_gossip-Supermemory-c79200)
![Sentry](https://img.shields.io/badge/watched_by-Sentry-362d59)
![Revyl](https://img.shields.io/badge/phone_tested_by-Revyl-7a4fd0)
[![Tests](https://github.com/thekashifnazir/says-who/actions/workflows/test.yml/badge.svg)](https://github.com/thekashifnazir/says-who/actions/workflows/test.yml)

### [▶ Play it](https://enchanted-avocet-117.eu-west-1.convex.site) · [Watch the film, 2 minutes](https://youtu.be/MXZy8EAtxJc) · [Straight to the doorstep](https://enchanted-avocet-117.eu-west-1.convex.site/try)

[**How it works**](#how) · [**Partners**](#tools) · [**Proof**](#results) · [**Run it**](#run) · [**Build log**](hackathon.md)

</div>

<p align="center">
  <a href="https://youtu.be/MXZy8EAtxJc"><img src="docs/media/film.webp" width="860" alt="Watch the film, two minutes. Your neighbour on the doorstep in a paper crown, holding a pie, with a sticker: Hello, my name is, and three question marks. You’ve forgotten his name. Talk to him, out loud. Get it without asking."></a>
  <br>
  <sub>▶ Press for the film, 2 minutes. Or <a href="https://enchanted-avocet-117.eu-west-1.convex.site/try">go and meet him</a>: no sign-up, and you can type if you’d rather.</sub>
</p>

> **In 30 seconds.** You’ve chatted to him for six years and you’ve no idea what he’s called. Now he’s on your doorstep, and your partner’s coming up the path. **Talk to him, out loud, and get his name without asking for it.** Ask outright, or get it wrong, and that’s a strike. Three and the door shuts. Either way you get a Christmas card, signed with whatever you called him.

| **0** | **1.3** seconds | **25** of 30 | **700** rounds |
|:---:|:---:|:---:|:---:|
| times the AI playing him<br>is told his name<br><sub>a test reads all it’s sent</sub> | till he answers a chatty line<br><sub>live site, <a href="eval/results/speed.json">with a head start</a></sub> | times Supermemory found<br>the right gossip<br><sub>word matching got 14</sub> | played start to finish<br>on every push<br><sub>about that many, by a script</sub> |

### Try it in two minutes

| Do this | You’ll see |
|---|---|
| [Go straight to the doorstep](https://enchanted-avocet-117.eu-west-1.convex.site/try) | Him, already talking |
| Say “What does it say on your parcel?”, or tap the blue hint | A clue goes on your notepad |
| Say “Hi, Kevin.” | Strike one, unless he’s called Kevin |
| Ask “What’s in the paper today?” | A real story from the news, and the strike comes off |
| Say his name | You’ve won |
| Get it wrong when your partner asks | Green gunge |

---

## <a name="game"></a>1. 🎮 The game

**Fish for the name, without looking like you’re fishing.**

<p align="center"><img src="docs/media/play.webp" width="860" alt="Five moments on a phone. The front door, with KNOCK KNOCK! across it. The neighbour, with a clue on your notepad: starts with C. A red stamp, Strike one! That’s not his name. The same man in green gunge after “This is… Kevin”. And his Christmas card: Love from Kevin, apparently, with Kevin crossed out. It’s Clive."></p>

- **Each kind of question gets a different clue.** What’s on his mug, who shouts for him, what his wifi’s called. So what you ask is the puzzle.
- **Three strikes.** Asking his name, calling him the wrong one, or question after question with no chat.
- **Small talk takes a strike off.** That’s what the paper’s for: up to eight real stories a day, and you can turn the page.
- **Three people knock:** your neighbour, a gym regular, and your partner’s boss, who only stands for two hints. Or make up your own.
- **They talk about you.** Whoever you’ve just left rings the next one up, so your best trick might not work twice.
- **Play a friend,** and they get the secret name on their own phone.

<details>
<summary><b>What changes every time</b></summary>

<br>

The name, the order the clues come out, your partner’s coat and walk, how long they take up the path, the gossip, and the day’s paper. The best thing you said can turn up on the Christmas card, word for word. Chosen by plain code, seen only by you.

Forgetting a name isn’t a new idea for a game. [What we found when we looked](docs/prior-art.md).

</details>

---

## <a name="how"></a>2. 🧭 How it works

**He answers whatever you say. The AI playing him doesn’t know his name either.**

<picture>
  <source media="(max-width: 600px)" srcset="docs/media/how-it-works-tall.svg">
  <img src="docs/media/how-it-works-wide.svg" width="100%" alt="One question’s journey. You talk, and AssemblyAI turns it into words. Out of sight, Convex guards his name and runs the clock, Supermemory finds any gossip that fits, and Claude writes his answer with a blank, because it’s never told his name. Our own code decides if you’ve earned a clue, and checks his words. Then he says it. Behind the door, Firecrawl finds the news, ElevenLabs gives everybody a voice, Sentry raises the alarm if something breaks, and Revyl tests it on simulated phones.">
</picture>

| The AI | Plain code |
|---|---|
| Says what kind of question that was | Decides what it earns: a clue, the name or a strike |
| Writes his answer, in character | Checks it, and swaps it if it gives too much away |
| Leaves a gap where his name would go | Fills the gap, once you’ve earned it |

<details>
<summary><b>He starts thinking before you’ve finished talking</b></summary>

<br>

AssemblyAI’s words reach Convex while you’re still holding the button. When it sounds like the end of a sentence, Convex works out an answer and starts making his voice. If you turn out to have said something else, it’s thrown away, and nothing counts till you’ve really said it. (`think` in [`convex/games.ts`](convex/games.ts), tested in [`tests/ahead.test.ts`](tests/ahead.test.ts))

If it’s still taking a moment, he looks up and says “Ooh…”. There are fifteen of those each.

</details>

<details>
<summary><b>How the name’s kept secret</b></summary>

<br>

- **Your phone isn’t sent it** till the game’s over, unless he says it (`view` in [`convex/games.ts`](convex/games.ts)).
- **The AI isn’t told it.** Say the right name yourself and that’s hidden from it too ([`tests/never-told.test.ts`](tests/never-told.test.ts)).
- **Every reply’s checked.** If the gap turns up too soon, the AI gets one more go, then he says a line written in advance ([`shared/brain.ts`](shared/brain.ts)).

</details>

---

## <a name="tools"></a>3. 🔌 What each partner does

**Each has one job, and the game carries on if most of them are down.**

| Partner | Its job | Where |
|---|---|---|
| [Convex](https://convex.dev) | Runs the round, keeps the name and the clock, joins two phones, hosts the site | [`convex/`](convex/games.ts) |
| [AssemblyAI](https://www.assemblyai.com) | Turns your voice into words as you talk | [`src/ears.ts`](src/ears.ts) |
| [Firecrawl](https://firecrawl.dev) | Finds the day’s light news and photographs the real page | [`convex/news.ts`](convex/news.ts) |
| [Supermemory](https://supermemory.ai) | Picks the gossip that fits what you’ve just said, by meaning | [`convex/memory.ts`](convex/memory.ts) |
| [Sentry](https://sentry.io) | Tells us when something breaks, and what’s slow. Never what you said | [`convex/alerts.ts`](convex/alerts.ts) |
| [Revyl](https://www.revyl.com) | Plays the live site on simulated phones | [`verify/doorstep.mts`](verify/doorstep.mts) |

Claude plays the people at the door, and [ElevenLabs](https://elevenlabs.io) gives them their voices.

**We made a Convex component too.** [`convex-pausable-clock`](https://github.com/thekashifnazir/convex-pausable-clock) is a countdown you can hold, let go and move. The game runs on it, and anybody can [install it](https://www.npmjs.com/package/convex-pausable-clock).

---

## <a name="results"></a>4. 📊 Proof

**Tested by scripts, simulated phones and real players, and the players changed it most.**

| What real players hit | What we did |
|---|---|
| Not knowing what to ask | A tutorial with three kinds of question, and hints you can tap |
| No feeling of danger | Three strikes, and the door shuts |
| Answers that didn’t fit the question | Every question we suggest now gets an answer about that question, and a new clue ([`tests/lastrun.test.ts`](tests/lastrun.test.ts)) |
| Working out the name, then having to press a button | Say it and you’ve won |
| A long wait | He starts thinking early |

<details>
<summary><b>What Revyl caught, before and after</b></summary>

<br>

| | Before | After |
|---|:---:|:---:|
| Names on his face | <img src="docs/phone-test/face-before.webp" width="170" alt="Wrong names printed across his gunged face"> | <img src="docs/phone-test/face-after.webp" width="170" alt="The names in bubbles above his head"> |
| All in shadow | <img src="docs/phone-test/dark-before.webp" width="170" alt="The doorstep in deep shadow on an iPhone"> | <img src="docs/phone-test/dark-after.webp" width="170" alt="The doorstep properly lit"> |
| Half a text box | <img src="docs/phone-test/box-before.webp" width="170" alt="The box half behind Android’s keyboard bar"> | <img src="docs/phone-test/box-after.webp" width="170" alt="The whole box above the keyboard bar"> |

It passed on an iPhone and a Pixel 7 on 26 December 2026: [iPhone](docs/phone-test/2026-12-26-iphone.json), [Android](docs/phone-test/2026-12-26-android.json).

</details>

<details>
<summary><b>The numbers, and where they’re saved</b></summary>

<br>

- **Speed:** he answers a chatty line in 1.3 seconds with half a second’s head start, and 1.9 without. You hear him at 2.4 seconds, against 2.8. The middle of 12 replies each way, typed, from one laptop. [Saved here](eval/results/speed.json).
- **Memory:** 30 situations put to the real service. **25** were right, against 14 for matching words. [Every answer](eval/results/remember.json).
- **The rules:** a script plays about 700 whole rounds. Just asking always ends in three strikes, and small talk never wins ([`tests/loop.test.ts`](tests/loop.test.ts)).
- **Earlier tests:** [74 games by AI players](eval/results/play.json), and [the same game with a plain prompt](eval/COMPARE.md), both from before the strikes.

</details>

---

## <a name="run"></a>5. 🚀 Run it

**It runs on your own computer with no keys at all.** You type, and they answer with lines written in advance.

```sh
npm install
npx convex dev     # first terminal
npm run dev        # second terminal
npm test
```

Keys bring them to life. They’re listed in [`.env.example`](.env.example), and putting it online is in [`docs/going-live.md`](docs/going-live.md).

---

## <a name="limits"></a>6. 🚧 Good to know

- **It’s new.** A handful of people have played so far.
- **English only,** and the jokes are very British.
- **There’s a daily limit on games,** so nobody can use up everybody’s turns.
- **Chats and cards are deleted after about a week.**

---

Made by [Kashif Nazir](https://kashifnazir.com). The code is AI-generated under his direction. [Prior art](docs/prior-art.md) · [Credits](CREDITS.md) · [Security](SECURITY.md) · [Licence: MIT](LICENSE)
