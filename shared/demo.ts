import type { Proof } from "../convex/lib/settle.ts";

/** Works with no keys and no microphone. The verdict is copied from eval/results/run-1.json. */
type Demo = {
  question: string; a: string; b: string; aName: string; bName: string; note: string; sites: string[];
  lines: { side: "a" | "b"; text: string }[];
  verdict: { outcome: "a" | "b" | "both_wrong" | "cant_settle"; reason: string; proofs: Proof[]; thrownOut: number };
};

export const DEMO: Demo = {
  "question": "Which have been around longer, sharks or trees?",
  "a": "Sharks",
  "b": "Trees",
  "aName": "Mo",
  "bName": "Ellie",
  "lines": [
    {
      "side": "a",
      "text": "Sharks are older than trees, you know."
    },
    {
      "side": "b",
      "text": "Than which trees?"
    },
    {
      "side": "a",
      "text": "Any trees. All of them."
    },
    {
      "side": "b",
      "text": "Trees have been here forever. That’s the whole point of trees."
    },
    {
      "side": "a",
      "text": "Not as long as sharks."
    },
    {
      "side": "b",
      "text": "Says who?"
    }
  ],
  "sites": ["nhm.ac.uk", "smithsonianmag.com"],
  "note": "The argument is scripted. The proof is a real check saved on 24 December 2026.",
  "verdict": {
    "outcome": "a",
    "reason": "2 separate sites say so.",
    "proofs": [
      {
        "url": "https://www.nhm.ac.uk/discover/shark-evolution-a-450-million-year-timeline.html",
        "title": "Shark evolution: a 450 million year timeline",
        "quote": "Sharks have been around for hundreds of millions of years, appearing in the fossil record before trees even existed",
        "supports": "a"
      },
      {
        "url": "https://www.smithsonianmag.com/smart-news/respect-sharks-are-older-than-trees-3818/",
        "title": "Respect: Sharks are Older than Trees",
        "quote": "Fun fact of the day: Sharks are older than trees.",
        "supports": "a"
      }
    ],
    "thrownOut": 0
  }
};
