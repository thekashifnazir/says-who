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

/** The phone beside the demo is a real second player, so it needs a key of its own. */
export const besideDemo = typeof location !== "undefined" && new URLSearchParams(location.search).has("beside");

export function playerKey(): string {
  const slot = besideDemo ? "player-beside" : "player";
  const key = read(slot) ?? crypto.randomUUID();
  save(slot, key);
  return key;
}
export const lastName = () => read("name") ?? "";
export const keepName = (name: string) => save("name", name);
export const newHostKey = () => crypto.randomUUID() + crypto.randomUUID();
export const keepHostKey = (code: string, key: string) => save(`host:${code}`, key);
export const hostKey = (code: string) => read(`host:${code}`);

/** One person at the big screen: watching a recorded argument, settling their own, or arguing with Roxy. */
export type Alone = "clip" | "own" | "rival";
export const keepLive = (code: string, how: Alone) => { try { sessionStorage.setItem(`live:${code}`, how); } catch { /* it'll just be an ordinary room */ } };
export const isLive = (code: string): Alone | null => { try { const how = sessionStorage.getItem(`live:${code}`); return how === "own" || how === "rival" ? how : how ? "clip" : null; } catch { return null; } };
export const dropLive = (code: string) => { try { sessionStorage.removeItem(`live:${code}`); } catch { /* fine */ } };

/** Questions this browser has already had, so solo doesn't repeat itself. */
export function seenCards(): string[] {
  try { const list: unknown = JSON.parse(read("seen") ?? "[]"); return Array.isArray(list) ? list.filter((x) => typeof x === "string") : []; } catch { return []; }
}
export const keepSeen = (id: string) => save("seen", JSON.stringify([...new Set([...seenCards(), id])].slice(-60)));
export const readSetting = (name: string) => read(name);
export const saveSetting = save;
