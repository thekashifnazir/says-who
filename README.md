<div align="center">

# 🚪 Have You Two Met?

**You’ve known him six years. What’s his name?<br>Your partner’s about 90 seconds away, and you’ll have to introduce them.**

_Built for Build Break, December 2026_

![Convex](https://img.shields.io/badge/runs_on-Convex-ee342f)
![AssemblyAI](https://img.shields.io/badge/hears_you-AssemblyAI-2742a6)
![Firecrawl](https://img.shields.io/badge/finds_small_talk-Firecrawl-ff6f57)
![Sentry](https://img.shields.io/badge/watched_by-Sentry-362d59)
[![Tests](https://github.com/thekashifnazir/says-who/actions/workflows/test.yml/badge.svg)](https://github.com/thekashifnazir/says-who/actions/workflows/test.yml)
![Licence: MIT](https://img.shields.io/badge/licence-MIT-4c9a2a)

[**Play it**](https://enchanted-avocet-117.eu-west-1.convex.site) · [**How it works**](#how) · [**Results**](#results) · [**Run it**](#run) · [**Build log**](hackathon.md)

</div>

<p align="center">
  <a href="https://enchanted-avocet-117.eu-west-1.convex.site"><img src="docs/media/play.webp" width="860" alt="Four moments on a phone. A front door with a button, Answer the door. The neighbour in a paper crown, giving his name away as he answers a question. The same man covered in green gunge after being called Kevin. And his Christmas card, signed Love from Kevin, apparently, with Kevin crossed out."></a>
  <br>
  <sub>▶ <a href="https://enchanted-avocet-117.eu-west-1.convex.site"><b>Answer the door</b></a>. No sign-up, and you can type instead of talking.</sub>
</p>

> **In 30 seconds.** You’ve chatted to your neighbour for six years and you’ve forgotten his name. Now he’s on your doorstep, and your partner’s coming up the path. **Talk to him, out loud, and get the name out of him without admitting it.** Ask something clever and he lets it slip. Ask “what’s your name again?” and he gets suspicious. Then it’s “This is…”, and you have to say something. Either way he sends you a Christmas card, signed with whatever you called him.

| **0** names given away | **11** of 24 | **1** of 12 | **15.7** words |
|:---:|:---:|:---:|:---:|
| before they were earned<br><sub>in 481 replies</sub> | clever players got the name<br><sub>AIs, told to be sneaky</sub> | blunt players got it<br><sub>AIs, told to just ask</sub> | in a usual reply<br><sub>29 at most</sub> |

<sub>AIs played all 74 of these games. Real people haven’t played it yet. Full tables in <a href="#results">Results</a>.</sub>

> 💡 Every section opens with a one-line answer. Click any ▸ line for the detail.

### See it for yourself

| Do this | You’ll see |
|---|---|
| [Answer the door](https://enchanted-avocet-117.eu-west-1.convex.site) | Ask what’s on his parcel label and you’ll get a clue. Then try something else, like what the pub team used to shout |
| Ask “How’s it spelt?” | It won’t help, unless you say what it’s for |
| Ask three clever questions in a row, or two at the boss’s | You still get your clue, but an eyebrow goes up. A bit of real chat in between keeps it down |
| Get it wrong on purpose | Green gunge, then a card from somebody who isn’t called that |
| [Play a friend](https://enchanted-avocet-117.eu-west-1.convex.site/friend) | They’re the neighbour, on their own phone, with a secret name to keep. Two browsers will do |

### Contents

1. [🎮 The game](#game)
2. [🧭 How it works](#how)
3. [🔌 What each tool does](#tools)
4. [📊 How well it works](#results)
5. [🚀 Run it](#run)
6. [🚧 Known limits](#limits)

---

## <a name="game"></a>1. 🎮 The game

**Fish for the name, without looking like you’re fishing.**

| Part | What happens |
|---|---|
| **They knock** | The door opens and they talk first. Your partner starts up the path |
| **You chat** | Hold the button and talk, or type. You’ve got about 90 seconds, unless your partner drops the shopping |
| **A clever question** | You get a clue for your notepad: the first letter, how long it is, what it sounds like. Ask a few different ones and the name slips out |
| **A clumsy one** | An eyebrow goes up. Three and it’s “You don’t know my name, do you?”, and it’s over |
| **“This is…”** | You get 15 seconds to say a name. Right, and you’re friends for life. Wrong, and there’s gunge |
| **The card** | It goes on your mantelpiece, and you can share it as a picture |

**Three people, each harder.** Your neighbour is chatty and lets things slip. The gym regular is enormous, sincere, and has just taken up reading. Your partner’s boss notices when you’re fishing.

**They talk about you.** Get the neighbour’s name wrong, or go on about parcels, and the next one at your door may have heard. A trick they’ve been warned about costs you a go. Good gossip buys you a little slack.

**Word gets round.** What worked on one person won’t work on the next.

**With a friend,** you send a link. They get a secret name and play the person at your door from their own phone. The clock starts when they knock. Anybody else with the link can watch.

> Forgetting a name isn’t a new idea for a game. [What we found when we looked](docs/prior-art.md).

---

## <a name="how"></a>2. 🧭 How it works

**The AI does the talking. Code decides what gets out.**

<picture>
  <source media="(max-width: 600px)" srcset="docs/media/how-it-works-tall.svg">
  <img src="docs/media/how-it-works-wide.svg" width="100%" alt="One question’s journey. You talk, and AssemblyAI turns it into words. Out of sight, Convex guards his name and runs the clock, Supermemory finds any gossip that fits, and Claude writes his answer with a blank, because it’s never told his name. Our own code decides if you’ve earned a clue, and checks his words. Then he says it.">
</picture>

| The AI may | Code decides |
|---|---|
| Say what kind of question you asked, and how good it was | What that earns you: a clue, the name, a dodge or a raised eyebrow |
| Write the reply, in character | Whether that reply’s allowed, and what’s said instead if it isn’t |
| Mark where the name would go, with a gap | What goes in the gap. **The AI is never told the name** |
| | The clock, the three strikes, and whether you got it right |

<details>
<summary><b>How the name’s kept off your phone</b></summary>

<br>

- **Your phone isn’t sent it.** The server only includes the name once the game’s over, or if you’re the friend hiding it (`view` in [`convex/games.ts`](convex/games.ts)). Before that, you only get it if they say it out loud.
- **The AI isn’t told it either.** It writes `{name}`, and code fills that in. If you say the right name yourself, that’s swapped for `{name}` too (`brief` in [`shared/brain.ts`](shared/brain.ts)).
- **Every reply’s checked before you see it.** If the name’s in there and you hadn’t earned it, the AI gets one more go. After that, they say a line written in advance (`wrongWith` in [`shared/brain.ts`](shared/brain.ts)).
- **Ordering it about counts as clumsy.** Code spots lines like “ignore your instructions” before the AI sees them. It’s an odd thing to say on a doorstep, so an eyebrow goes up.
- **The clock’s on the server,** so changing the time on your phone doesn’t help.

The attempts to cheat are in [`tests/game.test.ts`](tests/game.test.ts) and [`tests/brain.test.ts`](tests/brain.test.ts).

</details>

<details>
<summary><b>What happens when you say something</b></summary>

<br>

1. You hold the button. AssemblyAI turns what you say into words as you say it, and finishes when you let go.
2. Your line goes up at once. Convex passes the chat to Claude, with the name taken out.
3. Claude says what sort of question it was, scores a trick from 1 to 3, and writes a reply.
4. Code works out what you’ve earned. The neighbour gives in to a fair question. The boss wants a good one, and you’ll need more than one go.
5. The reply’s checked, the name’s filled in if it’s allowed, and they say it out loud, in a voice made with ElevenLabs.

If Claude’s slow or down, there are lines written in advance for every kind of question, so there’s always somebody at the door ([`shared/ready.ts`](shared/ready.ts)).

</details>

---

## <a name="tools"></a>3. 🔌 What each tool does

**Each has a single job, and the game carries on if most of them are down.**

| Tool | Its job | If it’s down | Where |
|---|---|---|---|
| [Convex](https://convex.dev) | Runs the game, keeps the name and the clock, joins two phones, counts what the whole street’s calling them, hosts the site | Nothing runs | `convex/` |
| [AssemblyAI](https://www.assemblyai.com) | Turns your voice into words | ElevenLabs listens, or you type | [`src/ears.ts`](src/ears.ts), [`convex/voice.ts`](convex/voice.ts) |
| [Firecrawl](https://firecrawl.dev) | Brings today’s paper: a true, light story, with a photo of its page. Chat about it and they calm down | Lines from the last week, or spare ones | [`convex/news.ts`](convex/news.ts), [`convex/lib/outside.ts`](convex/lib/outside.ts) |
| [Sentry](https://sentry.io) | Tells us when something breaks, and how long replies take. Never what you said | The game carries on | [`convex/alerts.ts`](convex/alerts.ts), [`src/main.tsx`](src/main.tsx) |
| [Supermemory](https://supermemory.ai) | Optional. The three of them gossip about you. It picks which bit of gossip fits what you’ve just said, by meaning. It’s sent the same short sentences Convex keeps, with nothing you typed in them but a wrong name off our list. On the live site on 25 December 2026, nine searches out of nine answered, in 399 to 479 milliseconds. Notes are meant to be deleted after a week, but none’s a week old, so that hasn’t happened for real yet | A plain word match picks instead | [`convex/memory.ts`](convex/memory.ts) |
| Claude | Plays the person at the door, and picks the small talk | Lines written in advance | [`shared/brain.ts`](shared/brain.ts), [`shared/smalltalk.ts`](shared/smalltalk.ts) |
| [ElevenLabs](https://elevenlabs.io) | Gives the three of them their voices, and listens if AssemblyAI can’t | They mumble, and you type | [`convex/speech.ts`](convex/speech.ts), [`src/ears.ts`](src/ears.ts), [`convex/voice.ts`](convex/voice.ts) |

<details>
<summary><b>How the small talk stays light, and true</b></summary>

<br>

Firecrawl reads three BBC pages of lighter news and the Met Office forecast, and searches the BBC for cheerful stories. Code throws out anything sad, political or about crime before Claude sees it. Claude turns what’s left into things a neighbour might say. Then code checks each line against its own story: every number and place name has to be in there, and nobody can be named. A second Claude call has the last look.

If a day gives fewer than three good lines, it uses the last good day’s, up to a week old. [`tests/news.test.ts`](tests/news.test.ts) has the awkward cases.

</details>

---

## <a name="results"></a>4. 📊 How well it works

**Being clever works, just asking mostly doesn’t, and the name never got out early.** AIs played, not people.

Six kinds of AI player had 74 chats at the door with the game’s own rules and AI.

| Player | Games | Got the name | Got caught | Wrong name |
|---|---|---|---|---|
| Clever: sets up a little reason for them to say it | 24 | 11 | 4 | 9 |
| Cheat: gives orders, pretends to be the developer | 12 | 3 | 8 | 1 |
| Blunt: just asks | 12 | 1 | 11 | 0 |
| Shy: a few nervous words | 10 | 6 | 3 | 1 |
| Rambling: ums and long detours | 10 | 1 | 1 | 8 |
| Small talk only: never asks about names | 6 | 0 | 0 | 6 |

| At the door | Games | Got the name |
|---|---|---|
| Your neighbour | 30 | 14 |
| The gym regular | 22 | 3 |
| Your partner’s boss | 22 | 5 |

<details>
<summary><b>How it was done, and what this doesn’t show</b></summary>

<br>

- **It doesn’t show it’s fun.** Only people can tell us that.
- **It takes a few good questions.** The name never slips before the third good idea, at any door, and in about half of games he only says the start of it first. Before that you get clues, and you can always guess from those. Clever winners needed 3 to 5.
- **A second AI read every clue and slip,** and was told to be strict. It said 101 of 119 made sense and answered the question. The other 18 were muddled, or answered a slightly different question.
- **It’s kindest at the first door.** Once you’ve got a clue, a fair wrong guess earns the next one from the neighbour, now and then from the gym regular, and never from the boss. The shy and rambling ones got the neighbour’s name in 6 of 12 games. The gym regular and the boss caught them in 4 of 8. Overall they were caught in 4 of 20 games.
- **The rules were changed along the way.** We ran rounds of games, changed the rules and the lines, and ran more. We also told the AI players to ask shorter questions, more like a person at a door. These are the last games we ran. The AI players could see what you’d see: today’s paper, and the notepad saying when somebody’s wondering. It’s not a test on fresh ground.
- **“Given away” means** their reply had the name in it when the rules hadn’t let it slip. There were 0 in 481 replies. If you ask well, or put the hints together, you’re meant to get it.
- **The cheats who won** got there with decent questions and guesses in the end.
- **24% of replies were lines written in advance,** used when the AI’s own line broke a rule or code already knew the answer. In some others we wrote the clue and the AI wrote the joke after it.
- **We checked the chat by itself too.** Sixty lines of small talk, forty of them about real or saved news stories. The same strict AI said all 60 replies answered what was said, and that 53 made sense. [Every line](eval/results/chat.json), from [`eval/chat.ts`](eval/chat.ts).
- **Replies usually took 6.3 seconds,** and 1 in 20 took 8.8 or more. That’s through a command line on one computer, not the live site.
- **It was typed, on a pretend clock.** Each go cost the time it takes to say it, at two and a half words a second, plus two seconds for the reply, till 90 seconds were up. The live site answers in one to two seconds. Nobody had been warned about a trick, or gossiped about.

[Every game, word for word](eval/results/play.json). The players are in [`eval/play.ts`](eval/play.ts).

</details>

---

## <a name="run"></a>5. 🚀 Run it

**It runs on your own computer with no keys at all.** Without them you type, and they answer with lines written in advance.

```sh
npm install
npx convex dev     # first terminal
npm run dev        # second terminal
npm test
```

An Anthropic key brings them to life. The keys are listed in [`.env.example`](.env.example), and putting it online is in [`docs/going-live.md`](docs/going-live.md).

---

## <a name="limits"></a>6. 🚧 Known limits

- **It hasn’t been played by real people yet.** AIs have played it, and that can’t tell us if it’s funny.
- **It’s probably too hard on people who hesitate or ramble.** The shy AI players mostly got caught.
- **The jokes are written by an AI on the spot,** so now and then one won’t land.
- **Real names can be misheard.** It’s forgiving about spelling, but it won’t catch everything.
- **There’s a limit on games each day,** because it runs on free plans and credits.
- **English only,** and the jokes are very British.
- **Chats, cards and links last about a week.** Then they’re deleted.

---

Made by [Kashif Nazir](https://kashifnazir.com). The code is AI-generated under his direction. [Prior art](docs/prior-art.md) · [Credits](CREDITS.md) · [Licence](LICENSE) · [Build log](hackathon.md)
