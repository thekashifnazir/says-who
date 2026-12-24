/** Private keys kept in this browser: one that says "I'm the host", one that says "I'm this player". */
function saved(name: string): string | null {
  try { return localStorage.getItem(name); } catch { return null; }
}
function save(name: string, value: string) {
  memory.set(name, value);
  try { localStorage.setItem(name, value); } catch { /* private browsing: works until refresh */ }
}
const memory = new Map<string, string>();
const read = (name: string) => memory.get(name) ?? saved(name);

export function playerKey(): string {
  const key = read("player") ?? crypto.randomUUID();
  save("player", key);
  return key;
}
export const lastName = () => read("name") ?? "";
export const keepName = (name: string) => save("name", name);
export const newHostKey = () => crypto.randomUUID() + crypto.randomUUID();
export const keepHostKey = (code: string, key: string) => save(`host:${code}`, key);
export const hostKey = (code: string) => read(`host:${code}`);

/** Questions this browser has already had, so solo doesn't repeat itself. */
export function seenCards(): string[] {
  try { const list: unknown = JSON.parse(read("seen") ?? "[]"); return Array.isArray(list) ? list.filter((x) => typeof x === "string") : []; } catch { return []; }
}
export const keepSeen = (id: string) => save("seen", JSON.stringify([...new Set([...seenCards(), id])].slice(-60)));
export const readSetting = (name: string) => read(name);
export const saveSetting = save;
