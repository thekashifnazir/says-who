/** What the start screen may show. Kept apart from rivals.ts so the AIs' answers stay on the server. */
export const OPPONENTS = [
  { id: "llama", level: "Easy", name: "Llama 3.1", right: 7, about: "A small open AI that runs on a laptop." },
  { id: "ministral", level: "Tricky", name: "Ministral 3", right: 13, about: "Barely bigger, twice the memory." },
  { id: "haiku", level: "Cocky", name: "Claude Haiku 5.5", right: 13, about: "Quick, clever and always completely certain." },
  { id: "sonnet", level: "Brutal", name: "Claude Sonnet 5.6", right: 16, about: "Didn’t miss one. You’ll have to be quicker." },
] as const;
