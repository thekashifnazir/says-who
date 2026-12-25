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
export const lastName = () => read("name") ?? "";
export const keepName = (name: string) => save("name", name);
