/** When the paper should put its head round the door: once a round. All in milliseconds, and no screen in here, so it can be tested. */
export const STAYS = 7000;
const SETTLED = 2500;

type Now = {
  /** Since the round began, since anybody last said anything, and since a key was last pressed. */ since: number; quiet: number; typed: number;
  eyebrows: number; /** He's brought the news up himself. */ mentioned: boolean; /** You've chatted about it already. */ chatted: boolean;
  /** They're new, and haven't said anything yet. One thing at a time. */ shy: boolean;
};
export function due(shown: boolean, now: Now): boolean {
  if (shown || now.chatted || now.typed < 2500 || now.quiet < 900) return false; // wait for a gap
  return now.mentioned || now.eyebrows > 0 || (!now.shy && now.since > SETTLED);
}
