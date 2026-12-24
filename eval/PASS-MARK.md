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
