/** Asks the AI one thing and gets its words back. Tests and the app each bring their own. */
export type AskModel = (system: string, user: string) => Promise<string>;

/** The first {...} in what it said, or null if there isn't a usable one. */
export function readJson(text: string): Record<string, unknown> | null {
  const start = text.indexOf("{"), end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const value: unknown = JSON.parse(text.slice(start, end + 1));
    return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch { return null; }
}
