/** What the start screen may show. Kept apart from rivals.ts so the AIs' answers stay on the server. */
export const OPPONENTS = [
  { id: "llama", level: "Easy", name: "Llama 3.1", right: 15, about: "A small open AI that runs on a laptop." },
  { id: "ministral", level: "Tricky", name: "Ministral 3", right: 23, about: "Barely bigger, much better memory." },
  { id: "haiku", level: "Cocky", name: "Claude Haiku 5.5", right: 25, about: "Quick, clever and nearly always completely certain." },
  { id: "sonnet", level: "Brutal", name: "Claude Sonnet 5.6", right: 29, about: "Didn’t miss one. You’ll have to be quicker." },
] as const;
export const OUT_OF = 29;
