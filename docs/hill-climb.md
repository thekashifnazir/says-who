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
