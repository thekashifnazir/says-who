# Pass mark, set before the first run

Written 24 December 2026, before any search or model call on these 20.

- 15 arguments have a right side. 5 should end in "can't settle this".
- **Pass:** 0 wrong verdicts out of 20, and at least 12 of the 15 settled.
- A wrong verdict means naming the losing side, or naming any side on the 5 that can't be settled.
- Every settled verdict must carry a quote that code finds on the source page.
- One tuned rerun is allowed if it fails, and it's reported as a rerun. After that, stop.
- These answers were written by an AI from general knowledge and aren't independently checked.

## After run 1 (24 December)

Run 1: 0 wrong, 11 settled. **Failed by one.** Search spent its slots on Reddit, Facebook and Quora, which the code refuses as proof.
The one allowed rerun changes the search only: it now leaves those sites out and asks for 5 results. The judging code and prompts are untouched.

A second set (`claims-holdout.json`) was written before the rerun. Same pass mark, run once, nothing tuned on it.

## Results (24 December 2026, Claude Haiku as the test model)

| Run | Settled of 15 | Wrong | Notes |
|---|---|---|---|
| Run 1, first set | 11 | 0 | Failed by one |
| Run 2, first set, new search | 14 | 0 | The one allowed rerun. Pass |
| Unseen set, first go | 13 | 1 strict | Passed as first scored. Said "both wrong" about tea or coffee |
| After the taste fix, first set | 15 | 0 | |
| After the taste fix, second set | 13 | 1 strict | Said "both wrong" about Edinburgh or Moscow |
| Final code, first set, twice | 14, 15 | 0, 0 | |
| Final code, second set, twice | 14, 13 | 0, 0 | |

**Strict:** the first scorer only counted naming a side. Telling someone who's right that they're both wrong is also a wrong verdict, so it now counts, and old runs were rescored.
The app now needs two separate sites before it says "both wrong".

**Limits:** both sets have now been tuned on. A fresh unseen set was still needed at this point, and came later. The questions are common pub facts with saved pages, not live arguments. The answers were written by an AI and not independently checked.

## After an independent review (24 December, later)

A reviewer showed that a line could lose its "it's a myth that...". Code now shows the page's whole sentence, never the AI's wording, and the second look also sees the text around it.

| Run | Settled of 15 | Wrong |
|---|---|---|
| Whole-sentence rules, first set | 15 | 0 |
| Whole-sentence rules, second set | 14 | 0 |

Both sets had been tuned on before this. Still to do: a fresh set, with the live model.

## A fresh set nobody had tuned on (24 December, 2am)

Twenty new arguments, written before anything was searched and run once: 13 with a right side, 2 where both are wrong, 5 with no answer.

| | Result |
|---|---|
| Right side | 13 of 13 |
| Both wrong | 0 of 2, both ended "can't settle" |
| No answer | 5 of 5 left alone |
| **Wrong verdicts** | **0 of 20** |

**What this doesn't show:** it used Claude Haiku through the command line, not the live app, and most pages were fetched directly rather than through Firecrawl. One right answer leaned on a forum post. Forums are now refused as proof, a change made after this run. Sources are in `claims-fresh-sources.md`.

## Comparisons, and the first live runs (24 December, morning)

The first real check through the app got Big Ben right in 14 seconds. The second, "which has more known moons, Jupiter or Saturn?", ended "can't settle". NASA's page gives both numbers, but no one sentence compares them.

| Change | Settled of 43 | Wrong of 60 | |
|---|---|---|---|
| Told the main instructions they could use two lines | 36 | 2 | Thrown away |
| Left them alone, and added a separate step for comparisons | 41 | 0 | Worked about two times in three on the live model |
| Clearer rule on dates, and one more go if it finds nothing | 41 | 0 | Kept. 12 of 12 on the live model, same saved pages |

The separate step only counts when no single line did the job. Both lines have to be on the same page, word for word, with a number in each, and a second look has to agree they measure the same thing. Results are in `results/pair-*.json`. All three sets had been used before, so this shows nothing broke, not how it does on new questions.

## Live, on new arguments (24 December, midday)

An independent AI auditor wrote 14 new arguments and ran each once through the app with its real services. Never the wrong side, 10 right results, and 4 refusals it should have settled. Middle time 15 seconds, slowest 22. Every question and answer is in `results/live-14.json`.

**What changed after that:** it searches for both answers as well as the question, reads a bullet together with its opening line, puts the best source first, and lets three separate sites outvote one.

**Rerun of all 60 saved arguments:** 41 of 43 settled, **1 wrong**. "Adults have between 206 and 213 bones" was taken as proof of 212. The same question had come out right in every earlier version we kept, and 12 more tries gave no wrong answers, so it's rare rather than new. Code now refuses a line that only gives a range around an answer. Results are in `results/odd-*.json`, and `results/range-claims.json` is the first set again with that rule.

**The four refusals, run again:** all four right, in 6 to 12 seconds, searching with Tavily. We already knew these four, so it shows the fixes work, not how it does on new arguments. Results are in `results/live-4-again.json`.

**The other 40 saved arguments, after the range rule:** 27 of 28 settled, none wrong (`results/range-holdout.json`, `results/range-fresh.json`). With `range-claims.json`, that's all 60: 42 of 43 settled, none wrong.

## Searching with Tavily (24 December, afternoon)

Tavily now does the searching and Firecrawl photographs the winning page. 26 arguments through the live services, once each: 25 right, none wrong, 1 refused (the year the Titanic sank, where both sides were wrong). Usual time 7 seconds. 16 of them were new, written by the AI that builds the app with the answers set down first: 15 right. Results are in `results/live-tavily.json`.

**25 December, hearsay rule:** a line that only says what people believe ("Most accounts credit...") no longer counts unless it goes on to put it right. All 60 saved arguments: 40 of 43 settled, **none wrong** (`results/hearsay-claims.json`, `hearsay-holdout.json`, `hearsay-fresh.json`). The rule threw out nothing in those runs, so the two fewer settled than last time come from the model answering differently.

**25 December, with the taste check added beside it:** the finder and the second look weren't touched. All 60 saved arguments: 41 of 43 settled, **none wrong** (`results/link-claims.json`, `link-claims-holdout.json`, `link-claims-fresh.json`). The taste check on its own: 98 facts, none sent to a poll, and 16 of 17 matters of taste spotted (`results/taste.json`).

**25 December, personal pages no longer count as their university:** all 60 saved arguments again: 40 of 43 settled, **none wrong** (`results/strong-claims.json`, `strong-claims-holdout.json`, `strong-claims-fresh.json`).

**25 December, a bold word no longer sticks to the next one:** all 60 again: 41 of 43 settled, **none wrong** (`results/bold-claims.json`, `bold-claims-holdout.json`, `bold-claims-fresh.json`).

**25 December, quiz pages no longer count, and clues added beside it:** the finder and the second look weren't touched. All 60 again: 40 of 43 settled, **none wrong** (`results/clued-claims.json`, `clued-claims-holdout.json`, `clued-claims-fresh.json`).
