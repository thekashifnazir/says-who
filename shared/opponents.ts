/** What the start screen may show, easiest first. Kept apart from rivals.ts so the AIs' answers stay on the server. */
export const OPPONENTS = [
  { id: "llama", name: "Llama 3.1", right: 15, about: "Meta’s, small enough for a laptop. Wrong about half the time." },
  { id: "qwen", name: "Qwen 2.5", right: 17, about: "Alibaba’s, and the smallest here. Always has a go." },
  { id: "ministral", name: "Ministral 3", right: 23, about: "Mistral’s. Laptop sized, with a much better memory." },
  { id: "gemma", name: "Gemma 4", right: 25, about: "Google’s, and it runs on a laptop too." },
  { id: "inkling", name: "Inkling 2 Mini", right: 25, about: "From Thinking Machines. Small, but it’s read a lot." },
  { id: "haiku", name: "Claude Haiku 5.5", right: 25, about: "Anthropic’s quick one. Certain about everything, even when it’s wrong." },
  { id: "gpt", name: "GPT-6 Luna", right: 27, about: "OpenAI’s quick one. Hard to catch out." },
  { id: "sonnet", name: "Claude Sonnet 5.6", right: 29, about: "Anthropic’s. Didn’t miss one, so bet well." },
] as const;
export const OUT_OF = 29;
