/** A private key kept in this browser says "I'm this player". There are no accounts. */
const memory = new Map<string, string>();
export function read(name: string): string | null {
  try { return memory.get(name) ?? localStorage.getItem(name); } catch { return memory.get(name) ?? null; }
}
export function save(name: string, value: string) {
  memory.set(name, value);
  try { localStorage.setItem(name, value); } catch { /* private browsing: works until refresh */ }
}

export function playerKey(): string {
  const key = read("player") ?? crypto.randomUUID();
  save("player", key);
  return key;
}

/** Nobody's played in this browser, or been shown how. The other two were kept before there was a lesson. */
export const isNew = () => !read("played") && !["neighbour", "gym", "boss"].some((who) => read(`first ${who}`) || read(`best ${who}`));
export const hasPlayed = () => save("played", "yes");

/** They've been to "Who have you forgotten?", so there's no need to keep asking. */
export const hasForgotten = () => Boolean(read("forgot"));
export const forgetting = () => save("forgot", "yes");

/** Talking or typing: whatever they used last time. */
export const prefersTyping = () => read("say") === "type";
export const keepTyping = (typing: boolean) => save("say", typing ? "type" : "talk");

/** Set when the browser says no to the microphone, so the next screen can say so. */
export const mic = { refused: false };

/** Games this page has just started, so we know how much time there should be on the clock. */
export const fresh = new Set<string>();
