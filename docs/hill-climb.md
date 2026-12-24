# Hill climb

Score it, change something, score it again. Keep the change only if the score goes up and nothing else drops.

"Players" here are AI agents using the real screens in a browser, told nothing about the code. They find confusing screens. They can't tell us if it's funny.

## Round 0: where we started (commit 6f1a52d)

| Measure | Result |
|---|---|
| Wrong verdicts, unseen arguments | 0 of 20 |
| Accessibility scan, home and solo | 0 failures |
| Fits the screen, 8 group screens at 4 sizes | 32 of 32 |
| Browser errors in full play-throughs | 0 |
| Tests | 54 pass |

## Round 1: a solo player, a party of up to ten, a code reviewer and a blind judge

**Blind judge, against the organisers' published weights:** us 7.4, week 1's winner Aloud 8.5, Talk Me Down 8.6. One AI's opinion, but the reasons were good.

| What they found | What changed |
|---|---|
| The race was fake. Real searches take 15 to 49 seconds, so everybody won | A bonus that drains away at the real speed |
| "Swear on it" was the best bet even on a coin toss | A guess is free, swearing costs as much as it pays, and scores can go below zero |
| Questions ran out by the fourth game | 16 questions became 29 |
| Nobody knew who should speak | The game picks a speaker, buzzes their phone and pays them per mind changed |
| No ending | First to 1,000, a winner's screen, then a new game with the same people |
| One script could use up a month of searches | Limits by connection and by month |
| Leaving mid-start kept the microphone on | It lets go at once. Tested with a fake microphone |
| A hostile page could fake its own picture | Our checked words are always shown with it |
| A picture could be blank and still count | The script now checks the line can be seen |
| Refreshing lost your solo game | It carries on where you were |
| The challenge link didn't say who to beat | It gives their name and score |

**After:** 61 tests, no browser errors, and an eight-phone game played to a winner with nothing overlapping at three screen sizes.

**Thrown away:** seven new questions that didn't meet the bar.

## Round 2: a new solo player, a new party of up to ten, and a second code review

Marks out of 10 from the AI players, who saw nothing but the screens:

| | Clear | Fun | Looks | Again or share |
|---|---|---|---|---|
| Solo | 8 | 7 | 9 | 6 |
| Party | 7 | 7 | 8 | 6 |

| What they found | What changed |
|---|---|
| The end was a list and a number | A card built from your worst moment, which is also what gets shared |
| "Just a guess" was never the best bet | New stakes: guess below about 60% sure, swear above 70% |
| A refresh wound the clock back | The clock remembers |
| Your friend couldn't answer back | "Send it back to Dave", and it shows both scores |
| When everybody agreed, the pitch was pointless | One of them has to argue the other side |
| A tie named one winner | A tie names everybody in it |
| A flat winner's screen | Confetti and a wooden spoon |
| One household could still use up the day | Limits by household for everything that costs money |
| A see-through cover could fool the picture check | It can't now. Tested against two covers |
| Leaving mid-argument still sent the words off | It stops there |

**One finding was our own fault:** the party saw penalties that didn't match the buttons, because the scoring changed on the server while they were mid-game. The page and the server agree now.

**After:** 68 tests, no browser errors, and nothing cut off on the big screen at the sizes we tried.

## Round 3: the blind judge again

| | First sitting | Second sitting |
|---|---|---|
| Aloud, week 1's winner | 8.5 | 8.6 |
| Talk Me Down | 8.6 | 8.8 |
| **Us, as it stands** | 7.4 | 6.4 |
| **Us, once it's live and shown working** | not asked | 8.6 |

The two sittings used different judges, so don't read too much into small changes. Ours went down because the second one marked harder for not being live.

| What they found | What changed |
|---|---|
| Four claims in our own docs said too much | Corrected, with the raw answers saved |
| A quick host could lose the page picture | It can join the reveal late |
| The cloud had nothing to lose | "You lot" against "The internet", round by round |
| The argument was hidden down the home page | Mo and Ellie are on the first screen, and the demo is a main button |
| Phones were mostly empty while waiting | They show your pick and your bet |

**What's left can't be done without going live:** real voices, real phones, and one real run of Firecrawl, AssemblyAI and Claude from inside the app.
