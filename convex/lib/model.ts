import type { AskModel } from "./settle.ts";

/**
 * Talks to any AI service that speaks the common "chat completions" format.
 * Which one is a setting, not code: AI_BASE_URL, AI_API_KEY and AI_MODEL.
 */
export function modelFromSettings(): AskModel | null {
  const base = process.env.AI_BASE_URL;
  const key = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL;
  if (!base || !key || !model) return null;
  return async (system, user) => {
    const response = await fetch(`${base.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(40_000),
      body: JSON.stringify({
        model,
        temperature: 0,
        // Models that think first spend this budget on thinking too, so leave room.
        max_tokens: 4000,
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
      }),
    });
    if (!response.ok) throw new Error(`The AI service answered ${response.status}`);
    const data = (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
    const text = data.choices?.[0]?.message?.content;
    if (typeof text !== "string") throw new Error("The AI service sent an empty answer");
    return text;
  };
}
