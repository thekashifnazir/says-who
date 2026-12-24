/** What the start screen may show. Kept apart from rivals.ts so the AIs' answers stay on the server. */
export const OPPONENTS = [
  { id: "llama", name: "Llama 3.1", right: 7, about: "8 billion parameters. Runs on a laptop." },
  { id: "ministral", name: "Ministral 3", right: 13, about: "8.9 billion parameters. Runs on a laptop." },
  { id: "haiku", name: "Claude Haiku 5.5", right: 13, about: "Quick, clever and always completely certain." },
  { id: "sonnet", name: "Claude Sonnet 5.6", right: 16, about: "Didn’t miss one. A draw is a win." },
] as const;
