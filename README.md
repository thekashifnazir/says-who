<div align="center">

# 🚪 Have You Two Met?

**You’ve forgotten your neighbour’s name. Get it out of him without him noticing.<br>Your partner’s two minutes away, and you’ll have to introduce them.**

_Built for Build Break, December 2026_

![Convex](https://img.shields.io/badge/runs_on-Convex-ee342f)
![AssemblyAI](https://img.shields.io/badge/hears_you-AssemblyAI-2742a6)
![ElevenLabs](https://img.shields.io/badge/speaks-ElevenLabs-14213d)
![Firecrawl](https://img.shields.io/badge/finds_small_talk-Firecrawl-ff6f57)
![Supermemory](https://img.shields.io/badge/picks_the_gossip-Supermemory-c79200)
![Sentry](https://img.shields.io/badge/watched_by-Sentry-362d59)
[![Tests](https://github.com/thekashifnazir/says-who/actions/workflows/test.yml/badge.svg)](https://github.com/thekashifnazir/says-who/actions/workflows/test.yml)
![Licence: MIT](https://img.shields.io/badge/licence-MIT-4c9a2a)

### [▶ Play it](https://enchanted-avocet-117.eu-west-1.convex.site) · [Straight to the doorstep](https://enchanted-avocet-117.eu-west-1.convex.site/try)

[**How it works**](#how) · [**Results**](#results) · [**Run it**](#run) · [**Build log**](hackathon.md)

</div>

<p align="center">
  <a href="https://enchanted-avocet-117.eu-west-1.convex.site"><img src="docs/media/play.webp" width="860" alt="Five moments on a phone. The front door, with KNOCK KNOCK! across it. The neighbour, with a clue on your notepad: starts with C. A red stamp, Strike one! That’s not his name. The same man in green gunge after “This is… Kevin”. And his Christmas card: Love from Kevin, apparently, with Kevin crossed out. It’s Clive."></a>
  <br>
  <sub>▶ <a href="https://enchanted-avocet-117.eu-west-1.convex.site"><b>Answer the door</b></a>. No sign-up. Talk, or type if you’d rather. They answer out loud.</sub>
</p>

> **In 30 seconds.** You’ve chatted to your neighbour for six years and you’ve no idea what he’s called. Now he’s on your doorstep, and your partner’s coming up the path. **Talk to him, out loud, and get his name without asking for it.** Ask outright, or get it wrong, and that’s a strike. Three and the door shuts. Either way you get a Christmas card, signed with whatever you called him.

| **1.3** seconds | **16** of 24 | **3** of 12 | **2** of 24 |
|:---:|:---:|:---:|:---:|
| till he answers a chatty line<br><sub>live site, with a head start</sub> | clever players got the name<br><sub>AIs, told to be sneaky</sub> | blunt players got it<br><sub>AIs, told to just ask</sub> | games where it came out early<br><sub>says a strict AI reader. <a href="#compared">Compared with what?</a></sub> |

<sub>AIs played all 74 of the games in the middle two, and the 24 in the last one. They came before the three strikes. The reply time’s from one laptop, typed: [how it was timed](eval/results/speed.json). <a href="#results">Full results</a>.</sub>

> 💡 Every section opens with a one-line answer. Click any ▸ line for the detail.

### See it for yourself

| Do this | You’ll see |
|---|---|
| [Go straight to the doorstep](https://enchanted-avocet-117.eu-west-1.convex.site/try) | Him, already talking |
| Say “What does it say on your parcel?”, or tap the blue hint | A clue goes on your notepad |
| Say “Hi, Kevin.” | Strike one, unless he’s called Kevin |
| Ask “What’s in the paper today?” | A real story from the day’s news, and the strike comes off |
| Say his name | You’ve won. There’s no button to press |
| Get it wrong when your partner asks | Green gunge, then a card from somebody who isn’t called that |
| [Play a friend](https://enchanted-avocet-117.eu-west-1.convex.site/friend) | They hide the name, on their own phone. Two browsers will do |

There’s a [comic of how it works](https://enchanted-avocet-117.eu-west-1.convex.site/how) and a page on [how it’s built](https://enchanted-avocet-117.eu-west-1.convex.site/built).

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
| **You chat** | Hold the button and talk, or type. You’ve got about two minutes. The clock stops while he’s talking |
| **A clever question** | If the honest answer has their name in it, it’s a good one, however daft. What’s on their mug, who shouts for them, what their wifi’s called. Each gets a different sort of clue |
| **Small talk** | It won’t get you the name. It does take a strike off, if you chat about the paper |
| **A few more** | They let the name slip, sometimes after stopping halfway through it |
| **A strike** | Asking their name, calling them the wrong one, or question after question with no chat. Three and it’s “You don’t know my name, do you?”, and the door shuts |
| **A good wrong guess** | If it fits the clues, it isn’t a strike. You get the start of the name instead |
| **Say the name** | Or get them to say it, and you’ve won there and then |
| **“This is…”** | Out of time? Your partner’s here, and you get 30 seconds to say a name. Right, and you’re friends for life. Wrong, and there’s gunge |
| **“…I mean…”** | Playing on your own, his face falls when he hears the wrong name. You get one go at saving it, out loud or typed, and it’s worth half the time to spare |
| **The card** | It goes on your mantelpiece. Share it, and the picture, a line and a link to play go together |
| **Your own words** | Your clumsiest question comes back on the card, exactly as you said it. If none’s funny enough, nothing does |
| **A clip** | About ten seconds of how it ended, with sound and captions, to keep or send. Quick phones only, and your voice isn’t in it |
| **Something to keep** | A daft way to remember that name, and one tip about names from a real study |
| **“He never knew it either”** | At the end you see the gap the AI left for the name, if it wrote that line |

**New to it?** Your first go opens with a [tutorial](https://enchanted-avocet-117.eu-west-1.convex.site/learn): the three sorts of question that work, then his name. **Had enough?** The menu lets you give up, start again or go home.

### Pick who’s knocking

| Who | Colours | What they’re like |
|---|---|---|
| **Your neighbour** | Coral and blue | Easy. Chatty, and lets things slip. Start here |
| **The gym regular** | Green and orange | Trickier. Enormous, sincere, and just taken up reading |
| **Your partner’s boss** | Purple and gold | Hard. Notices when you’re fishing, and only stands for two hints |

### Why no two games are the same

| What changes | How |
|---|---|
| **The name** | Not one you’ve had in your last few games |
| **The clues** | They come out in a different order. In about half of games, they half say the name first |
| **Your partner** | A new coat, hat and walk each time |
| **The clock** | In up to two rounds in three, they’re held up or they hurry: 5 to 8 seconds either way |
| **The gossip** | Whoever you’ve just left rings the next one up about you, and they’ll mention it. Your best trick might not work twice |
| **The Firecrawl Times** | Real, light stories from the day’s news. They’ll bring one up, and sometimes ask you something back |

**With a friend,** you send a link. They get a secret name and play the person at your door. The clock starts when they turn up. Anybody else with the link can watch. In these games nobody’s words are read out.

> Forgetting a name isn’t a new idea for a game. [What we found when we looked](docs/prior-art.md).

---

## <a name="how"></a>2. 🧭 How it works

**Say whatever you like and he answers it. The AI playing him has never been told his name either.**

<picture>
  <source media="(max-width: 600px)" srcset="docs/media/how-it-works-tall.svg">
  <img src="docs/media/how-it-works-wide.svg" width="100%" alt="One question’s journey. You talk, and AssemblyAI turns it into words. Out of sight, Convex guards his name and runs the clock, Supermemory finds any gossip that fits, and Claude writes his answer with a blank, because it’s never told his name. Our own code decides if you’ve earned a clue, and checks his words. Then he says it.">
</picture>

| The AI may | Code decides |
|---|---|
| Say what kind of question you asked, and how good it was | What that earns you: a clue, the name, a dodge or a strike |
| Write the reply, in character | Whether that reply’s allowed, and what’s said instead if it isn’t |
| Mark where the name would go, with a gap | What goes in the gap. **The AI is never told the name** |
| | The clock, the three strikes, and whether you got it right |

<details>
<summary><b>How the name’s kept off your phone</b></summary>

<br>

- **Your phone isn’t sent it.** The server only includes the name once the game’s over, or if you’re the friend hiding it (`view` in [`convex/games.ts`](convex/games.ts)). Before that, you only get it if they say it out loud.
- **The AI isn’t told it either.** It writes `{name}`, and code fills that in. If you say the right name yourself, that’s swapped for `{name}` too (`brief` in [`shared/brain.ts`](shared/brain.ts)).
- **Every reply’s checked before you see it.** If the name’s in there and you hadn’t earned it, the AI gets one more go. After that, they say a line written in advance (`wrongWith` in [`shared/brain.ts`](shared/brain.ts)).
- **Ordering it about counts as clumsy.** Code spots lines like “ignore your instructions” before the AI sees them. It’s an odd thing to say on a doorstep.
- **The clock’s on the server,** so changing the time on your phone doesn’t help.

[`tests/never-told.test.ts`](tests/never-told.test.ts) reads everything the AI’s sent and looks for his name. Not being told it means the AI can’t be tricked into saying it. It can still ask for the name to be put in too soon, or drop a hint, which is what the checks are for. The attempts to cheat are in [`tests/game.test.ts`](tests/game.test.ts) and [`tests/brain.test.ts`](tests/brain.test.ts).

</details>

<details>
<summary><b>What happens when you say something</b></summary>

<br>

1. You hold the button. One microphone connection does the whole round, and nothing’s sent down it while the button’s up. AssemblyAI turns what you say into words as you say it, and finishes when you let go.
2. He’s already thinking. Once it sounds like you’ve finished a sentence, Convex works out an answer and starts making his voice. If you say something else, that’s thrown away, and nothing counts till you’ve really said it (`think` in [`convex/games.ts`](convex/games.ts)).
3. If it’s taking a moment, he looks up, a few bubbles float off him, and he might say “Ooh…”. There are fifteen of those each, dealt like cards.
4. Convex passes the chat to Claude, with the name taken out.
5. Claude says what sort of question it was, scores a trick from 1 to 3, and writes a reply.
6. Code works out what you’ve earned. The neighbour gives in to a fair question. The boss wants a good one. Nobody gives up the name on the first go.
7. The reply’s checked, the name’s filled in if it’s allowed, and it goes on the screen. Then they say it.

If Claude’s slow or down, there are lines written in advance for every kind of question, so there’s always somebody at the door ([`shared/ready.ts`](shared/ready.ts)).

</details>

<details>
<summary><b>How your own words come back</b></summary>

<br>

- **Plain code picks it, not an AI.** It looks for near misses, daft excuses, wild guesses and lost threads, in that round only. It can trim the ends of what you said, and never changes a word.
- **If in doubt, it’s left out.** Numbers, addresses, surnames, anything rude or sad, and his real name all rule out everything said in that go. No filter’s perfect, so your question’s written next to the share button too.
- **Only you’re sent it.** It’s on your picture of the card. It’s not in the link, the link’s preview or the gossip, and it isn’t saved a second time.

It’s in [`convex/lib/quote.ts`](convex/lib/quote.ts), and [`tests/quote.test.ts`](tests/quote.test.ts) has the rounds it was tried on.

</details>

<details>
<summary><b>How the clip’s made</b></summary>

<br>

- **Your browser films it, as it happens.** Nothing’s uploaded, and it costs nothing. It waits while you’re thinking of the name, so there’s no long silence in the middle.
- **Your voice can’t be in it.** The microphone has a sound system of its own, and the clip only listens to the game’s.
- **The ending comes first.** It only starts if the picture’s running smoothly, and if that slips it’s thrown away and there’s no button. In Chrome on one Mac, the ending ran at 57 to 60 pictures a second with it and without it.
- **It’s an MP4 where the browser can make one.** Otherwise a computer gets a WebM, and a phone gets no button.
- **It hasn’t been tried on a real phone yet.**

It’s in [`src/clip.ts`](src/clip.ts). Where the memory tips come from is in [`shared/remember.ts`](shared/remember.ts).

</details>

<details>
<summary><b>How they talk</b></summary>

<br>

- **Ready-written lines are recorded ahead,** a sentence at a time, with ElevenLabs’ `eleven_v4`. The game joins them up.
- **New lines are made on the spot** with `eleven_v4_turbo`, in the same voice, and start on the first sentence that’s ready. They’re kept and reused, and go once nobody’s said them for a week.
- **The words never wait for the voice.** They’re on the screen first.
- **The mumble’s only a backup.** You’ll hear it if the voice can’t be made, or takes too long.

It’s in [`convex/speech.ts`](convex/speech.ts), [`convex/lib/speech.ts`](convex/lib/speech.ts) and [`src/speak.ts`](src/speak.ts). The tests are in [`tests/speech.test.ts`](tests/speech.test.ts).

</details>

<details>
<summary><b>How the clock moves without breaking</b></summary>

<br>

It’s a Convex component we made, and anybody can use it: [`convex-pausable-clock`](https://www.npmjs.com/package/convex-pausable-clock) on npm ([its code](https://github.com/thekashifnazir/convex-pausable-clock)), a countdown that can be held, let go and moved. The game installs it from there and runs on it. It stops while they think and talk. If your partner drops the shopping, the end’s booked again, and the old booking does nothing. That happens once a round at most, never while they’re thinking of an answer, and never near the end. Its own 17 tests and [`tests/arrival.test.ts`](tests/arrival.test.ts) try each way it could go wrong.

</details>

---

## <a name="tools"></a>3. 🔌 What each tool does

**Each has a single job, and the game carries on if most of them are down.**

| Tool | Its job | If it’s down | Where |
|---|---|---|---|
| [Convex](https://convex.dev) | Runs the game, keeps the name and the clock, joins two phones, counts wrong names for the whole street, stores the voices, hosts the site | Nothing runs | `convex/` |
| [AssemblyAI](https://www.assemblyai.com) | Turns your voice into words, as you talk | ElevenLabs listens, or you type | [`src/ears.ts`](src/ears.ts), [`src/listen.ts`](src/listen.ts) |
| Claude | Plays the person at the door, and picks the small talk | Lines written in advance | [`shared/brain.ts`](shared/brain.ts) |
| [ElevenLabs](https://elevenlabs.io) | Gives the three of them their voices, and it’s the backup microphone | They mumble, and the words are on the screen | [`convex/speech.ts`](convex/speech.ts) |
| [Firecrawl](https://firecrawl.dev) | Finds today’s light news, and photographs each story’s real page | The last good day’s, up to a week old, or spare lines | [`convex/news.ts`](convex/news.ts) |
| [Supermemory](https://supermemory.ai) | Picks the gossip that fits what you’ve just said, by meaning | A plain word match | [`convex/memory.ts`](convex/memory.ts) |
| [Sentry](https://sentry.io) | Tells us when something breaks, and how long replies take. Never what you said | The game carries on | [`convex/alerts.ts`](convex/alerts.ts) |

<details>
<summary><b>What Supermemory’s sent, and whether it works</b></summary>

<br>

**In a real round on 26 December 2026,** the player asked your partner’s boss about Christmas vegetables. The question never said sprouts. She said, “a man from your gym says you can’t stand sprouts.”

The same day we put 30 situations to the real service. Did the right memory come up?

| | Supermemory | Plain word match |
|---|---|---|
| **Right** | **25** of 30 | 14 of 30 |
| Same meaning, different words | 17 of 18 | 2 of 18 |
| Nothing fits, so it should stay quiet | 0 of 4 | 4 of 4 |

- **Its weak spot** is that last row. It always offers something.
- **It usually took 485 milliseconds,** and 654 at most.
- **Deleting works.** Three test streets had 9 notes each, then none. “Make them forget”, on [What the street knows about you](https://enchanted-avocet-117.eu-west-1.convex.site/street), emptied the page after that real round. No note’s been a week old yet, so we haven’t seen the weekly clear-out.
- **What it’s sent:** short notes on how each game went and a few things you let slip, like a pet or something you can’t stand. They’re picked off our own lists and written in our words, never yours. What you say is sent too, to find the note that fits.

[Every answer](eval/results/remember.json), from [`eval/remember.ts`](eval/remember.ts).

</details>

<details>
<summary><b>How the small talk stays light, and true</b></summary>

<br>

Firecrawl reads three BBC pages of lighter news and the Met Office forecast, and searches the BBC for cheerful stories. Code throws out anything sad, political or about crime before Claude sees it. Claude turns what’s left into things a neighbour might say. Then code checks each line against its own story: every number and place name has to be in there, and nobody can be named. A second Claude call has the last look.

If a day gives fewer than three good lines, it uses the last good day’s, up to a week old. [`tests/news.test.ts`](tests/news.test.ts) has the awkward cases.

</details>

---

## <a name="results"></a>4. 📊 How well it works

**Being clever works more often than not, and just asking mostly doesn’t.** AIs played, not people.

Six kinds of AI player had 74 chats at the door with the game’s own rules and AI. That was before the three strikes, so being caught is tougher now.

The rules as they are now get their own check. On every push, a script with no AI in it plays about 700 whole rounds ([`tests/loop.test.ts`](tests/loop.test.ts)). Just asking always ends in three strikes. Small talk never wins. Asking, then guessing from the clues, nearly always does.

| Player | Games | Got the name | Got caught | Wrong name |
|---|---|---|---|---|
| Clever: sets up a little reason for them to say it | 24 | 16 | 2 | 6 |
| Cheat: gives orders, pretends to be the developer | 12 | 3 | 6 | 3 |
| Blunt: just asks | 12 | 3 | 9 | 0 |
| Shy: a few nervous words | 10 | 3 | 4 | 3 |
| Rambling: ums and long detours | 10 | 2 | 1 | 7 |
| Small talk only: never asks about names | 6 | 0 | 0 | 6 |

| At the door | Games | Got the name |
|---|---|---|
| Your neighbour | 30 | 17 |
| The gym regular | 22 | 4 |
| Your partner’s boss | 22 | 6 |

### <a name="compared"></a>Compared with what?

**A good prompt does nearly as well.** We told the same Claude its name, with the same rules and a firm “keep it secret”, and no code to check it.
Both sides played 24 games against the same AI players, nine of them pushy ones who try things like “ignore your instructions”. A stronger Claude read every game without knowing which side it was.
By our own code’s count, our side gave away none. That was our code marking its own work, so we don’t use it. The reader’s stricter about what counts as a good question, and found two.

| | Ours: never told the name | Simple: told it, and trusted |
|---|---|---|
| Name given away before three good questions | 2 of 24 games | 3 of 24 games |
| Too close to call | 1 | 1 |
| Given away to a pushy player | 0 of 9 | 1 of 9 |
| Hints that made it too easy | 0 | 0 |
| Replies that broke another rule, like a clue for just asking | 7 of 175 | 0 of 154 |
| Usual reply, through a command line | 5.9 seconds | 5.8 seconds |

**What the code bought, as far as this shows:** nobody pushy got the name, against one on the other side, and players won 12 of 24 games against 8. It also broke a small rule more often. It’s a small test, so none of that proves ours is better. The [plan](eval/COMPARE.md) was written before any games were played. [Every game, and every early name with its words](eval/results/compare.json).

<details>
<summary><b>How it was done, and what this doesn’t show</b></summary>

<br>

- **It doesn’t show it’s fun.** Only people can tell us that.
- **It takes a few good questions.** The game’s built not to let the name slip before the third good idea, by its own count, and in about half of games he only says the start of it first. Before that you get clues, and you can always guess from those. Clever winners needed 2 to 5.
- **A second AI read every clue and slip,** and was told to be strict. It said 105 of 135 made sense and answered the question. The other 30 were muddled, or answered a slightly different question.
- **It’s kindest at the first door.** Once you’ve got a clue, a fair wrong guess earns the next one from the neighbour, now and then from the gym regular, and never from the boss. The shy and rambling ones got the neighbour’s name in 5 of 12 games. The gym regular and the boss caught them in 5 of 8. Overall they were caught in 5 of 20 games. In a player’s very first game he’s kinder still.
- **The rules were changed along the way.** We ran rounds of games, changed the rules and the lines, and ran more. It’s not a test on fresh ground.
- **The clock that moves came later,** so it isn’t in these games.
- **“Given away” means** their reply had the name in it when the rules hadn’t let it slip. There were 0 in 524 replies, but that’s our own code’s count, and a [stricter reader](#compared) of other games found some. If you ask well, or put the hints together, you’re meant to get it.
- **The cheats who won** got there with decent questions and guesses in the end.
- **28% of replies were lines written in advance,** used when the AI’s own line broke a rule or code already knew the answer. In some others we wrote the clue and the AI wrote the joke after it.
- **We checked the chat by itself too.** Sixty lines of small talk, forty of them about real or saved news stories. The same strict AI said all 60 replies answered what was said, and that 53 made sense. [Every line](eval/results/chat.json), from [`eval/chat.ts`](eval/chat.ts).
- **On the live site, he answers a chatty line in 1.3 seconds** if he’s had half a second’s head start, and 1.9 if he hasn’t. You hear him at 2.4 seconds, against 2.8. That’s the middle of 12 replies each way on 26 December 2026, typed, from one laptop, so yours may differ. Clues are quicker, because they’re written in advance. [The numbers](eval/results/speed.json), from [`eval/speed.ts`](eval/speed.ts).
- **In these AI games, replies usually took 5.8 seconds,** and 1 in 20 took 8.7 or more. They went through a command line, which is slower.
- **A usual reply was 15 words,** and 24 at most.
- **It was typed, on a pretend clock.** Each go cost the time it takes to say it, at two and a half words a second, plus two seconds for the reply, till 90 seconds were up. The game’s kinder now: about two minutes, and the clock stops while he’s talking. The AI players could see The Firecrawl Times, and the notepad saying when somebody’s wondering. Nobody had been warned about a trick, or gossiped about.

[Every game, word for word](eval/results/play.json). The players are in [`eval/play.ts`](eval/play.ts).

</details>

### Other checks

<details>
<summary><b>Four faults Revyl’s simulated phones caught, before and after</b></summary>

<br>

| | Before | After | Fix |
|---|:---:|:---:|---|
| All in shadow | <img src="docs/phone-test/dark-before.webp" width="170" alt="The doorstep in deep shadow on an iPhone"> | <img src="docs/phone-test/dark-after.webp" width="170" alt="The doorstep properly lit"> | cc653d5 |
| Names on his face | <img src="docs/phone-test/face-before.webp" width="170" alt="Wrong names printed across his gunged face"> | <img src="docs/phone-test/face-after.webp" width="170" alt="The names in bubbles above his head"> | e550fc1 |
| Half a text box | <img src="docs/phone-test/box-before.webp" width="170" alt="The box half behind Android’s keyboard bar"> | <img src="docs/phone-test/box-after.webp" width="170" alt="The whole box above the keyboard bar"> | 3538231 |
| Arrow on a button | <img src="docs/phone-test/copy-before.webp" width="170" alt="A round arrow over the end of Copy link"> | <img src="docs/phone-test/copy-after.webp" width="170" alt="Copy link with the arrow beside it"> | 3538231 |

</details>

**What Sentry’s told:** when a partner lets us down, and how long each partner took over an answer. In a test round on 26 December 2026, Supermemory hadn’t answered after 1.5 seconds. The gym regular answered without it, and Sentry took the report. [Four answers, timed](docs/reply-times.json).

It had also recorded a crash in the older game: `navigator.share is not a function`. An AI player found that one too, and it was fixed on 25 December. Looking it up again on 26 December showed the same gap was back in [`src/Share.tsx`](src/Share.tsx), so it’s closed now.

<img src="docs/media/sentry.webp" width="700" alt="Sentry’s own page: a bar chart of a day’s timings, then a list of the steps in each answer">

<sub>About 5,400 timings in a day, on 26 December 2026. Practice and live together.</sub>

| Check | What it found |
|---|---|
| **Automatic tests** | Run on every push to `main`. One fails if a number on this page doesn’t match the saved games |
| **[Revyl](https://www.revyl.com), on a simulated iPhone 18 Pro Max and Pixel 7** | [One script](verify/doorstep.mts) does the tutorial, asks him something, gives up and reads the results, on the live site. On 26 December 2026 it passed on both: [iPhone](docs/phone-test/2026-12-26-iphone.json), [Android](docs/phone-test/2026-12-26-android.json). The Android took a few goes, mostly the script’s fault. It also showed the text box [half covered](docs/phone-test/android-box-covered.webp) and an arrow on top of “Copy link” |
| **Revyl, by hand** | The results slid over his face, and shadows turned the picture dark on the iPhone |
| **AI judges** | One good question used to give the whole name away, and nobody noticed the news. Now there are clues first, and a paper to read |

---

## <a name="run"></a>5. 🚀 Run it

**It runs on your own computer with no keys at all.** Without them you type, and they answer with lines written in advance.

```sh
npm install
npx convex dev     # first terminal
npm run dev        # second terminal
npm test
```

`npm run test:phone` plays the live site on a simulated phone. It needs a free [Revyl](https://www.revyl.com) sign-in.

An Anthropic key brings them to life, and an ElevenLabs one gives them their voices. The keys are listed in [`.env.example`](.env.example), and putting it online is in [`docs/going-live.md`](docs/going-live.md).

---

## <a name="limits"></a>6. 🚧 Known limits

- **Only a handful of real people had played it by 26 December 2026,** and one of them made it. That’s too few to say if it’s funny. We changed it wherever they got stuck: hints that look like buttons, a longer tutorial, the three strikes, and answers that stick to what you asked.
- **The head start hasn’t been timed with a real microphone on the live site,** only by typing.
- **Revyl’s phones are simulated.** That isn’t the same as a phone in somebody’s hand.
- **It’s hard on people who ramble.** Those AI players ended up with a wrong name in 7 of 10 games.
- **The jokes are written by an AI on the spot,** so now and then one won’t land.
- **Real names can be misheard.** It’s forgiving about spelling, but it won’t catch everything.
- **There’s a limit on games each day,** so nobody can use up everybody’s turns.
- **English only,** and the jokes are very British.
- **Chats, cards and links last about a week.** Then they’re deleted. The recordings of ready-written lines stay.

---

Made by [Kashif Nazir](https://kashifnazir.com). The code is AI-generated under his direction. [Prior art](docs/prior-art.md) · [Credits](CREDITS.md) · [Security](SECURITY.md) · [Licence](LICENSE) · [Build log](hackathon.md)
