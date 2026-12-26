/** When the paper should put its head round the door. All in milliseconds, and no screen in here, so it can be tested. */
export type Shown = { first: boolean; /** How many times it's come back to help. */ helped: number; /** How many eyebrows were up the last time it did. */ at: number };
export const FRESH: Shown = { first: false, helped: 0, at: 0 };
export const STAYS = 7000;
const HELPS = 2, SETTLED = 2500;

type Now = {
  /** Since the round began, since anybody last said anything, and since a key was last pressed. */ since: number; quiet: number; typed: number;
  eyebrows: number; /** He's brought the news up himself. */ mentioned: boolean; /** You've chatted about it already. */ chatted: boolean;
};
/** "news" is hello, here's the paper. "calm" is you're in trouble, chat about this. */
export function due(shown: Shown, now: Now): "news" | "calm" | null {
  if (now.typed < 2500 || now.quiet < 900) return null; // wait for a gap
  if (now.eyebrows > shown.at && !now.chatted && shown.helped < HELPS) return "calm";
  return !shown.first && !now.chatted && (now.mentioned || now.since > SETTLED) ? "news" : null;
}
export const showing = (shown: Shown, what: "news" | "calm", eyebrows: number): Shown => ({ first: true, helped: shown.helped + (what === "calm" ? 1 : 0), at: what === "calm" ? eyebrows : shown.at });
