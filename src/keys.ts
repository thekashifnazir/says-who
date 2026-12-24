/** Private keys kept in this browser: one that says "I'm the host", one per voter. */
function saved(name: string): string | null {
  try { return localStorage.getItem(name); } catch { return null; }
}
function save(name: string, value: string) {
  try { localStorage.setItem(name, value); } catch { /* private browsing: works until refresh */ }
}
const memory = new Map<string, string>();

export function voterKey(): string {
  const key = saved("voter") ?? memory.get("voter") ?? crypto.randomUUID();
  memory.set("voter", key);
  save("voter", key);
  return key;
}
export const newHostKey = () => crypto.randomUUID() + crypto.randomUUID();
export function keepHostKey(code: string, key: string) {
  memory.set(`host:${code}`, key);
  save(`host:${code}`, key);
}
export const hostKey = (code: string) => memory.get(`host:${code}`) ?? saved(`host:${code}`);
