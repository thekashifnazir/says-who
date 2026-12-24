import type { Proof } from "./settle.ts";
import type { Stake } from "./scoring.ts";

type Demo = {
  question: string; a: string; b: string; aName: string; bName: string; note: string;
  lines: { side: "a" | "b"; text: string }[];
  crowd: { name: string; side: "a" | "b"; stake: Stake }[];
  verdict: { outcome: "a" | "b" | "both_wrong" | "cant_settle"; reason: string; proofs: Proof[]; thrownOut: number };
};

/** Works with no keys and no microphone. The verdict is a real one, copied from a check on 24 December 2026. */
export const DEMO: Demo = {
  question: "Can you see the Great Wall of China from space?",
  a: "You can’t", b: "You can", aName: "Mo", bName: "Ellie",
  lines: [
    { side: "b", text: "You can see the Great Wall of China from space." },
    { side: "a", text: "You can’t." },
    { side: "b", text: "You can! It’s massive." },
    { side: "a", text: "It’s long. It’s not wide. That’s like seeing a hair from a plane." },
    { side: "b", text: "Everybody knows you can." },
    { side: "a", text: "Says who?" },
  ],
  crowd: [{ name: "Priya", side: "b", stake: 3 }, { name: "Kofi", side: "a", stake: 2 }],
  note: "Scripted: the argument, and Priya and Kofi. Real: the proof, from a check saved on 24 December 2026.",
  verdict: {
    outcome: "a", reason: "4 separate sites say so.", thrownOut: 0,
    proofs: [
      { supports: "a", title: "No, You Can't See the Great Wall of China from Space", url: "https://www.scientificamerican.com/article/no-you-cant-see-the-great-wall-of-china-from-space/", quote: "No, You Can’t See the Great Wall of China from Space" },
      { supports: "a", title: "Can you see the Great Wall of China from space?", url: "https://www.britannica.com/question/Can-you-see-the-Great-Wall-of-China-from-space", quote: "You typically can’t see the Great Wall of China from space." },
      { supports: "a", title: "Can you really see the Great Wall of China from space?", url: "https://www.skyatnightmagazine.com/space-science/can-you-see-great-wall-china-from-space", quote: "The truth is that the Great Wall of China cannot be seen from space." },
    ],
  },
};
