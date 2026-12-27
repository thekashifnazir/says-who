/**
 * Does the phone really ask about the microphone, the first time somebody opens the link? And what if they say no?
 *
 *   npm run test:mic -- iphone allow
 *   npm run test:mic -- android deny
 *
 * It needs a Revyl sign-in, like doorstep.mts. It opens one round and leaves it. Pictures go in .verify/.
 */
import { mkdirSync } from "node:fs";
import { isVerifyError, open } from "@revyl/verify";

const SITE = process.env.SITE ?? "https://enchanted-avocet-117.eu-west-1.convex.site";
const phone = process.argv[2] ?? "iphone", answer = process.argv[3] ?? "allow", pictures = `.verify/mic-${phone}-${answer}`;
mkdirSync(pictures, { recursive: true });

const session = await open(phone);
let taken = 0;
const picture = (name: string) => session.screenshot({ path: `${pictures}/${++taken}-${name}.png` });
const isThere = async (what: string) => (await session.validation(what, { soft: true })).passed;
async function see(what: string, seconds = 40) {
  const until = Date.now() + seconds * 1000;
  while (!await isThere(what)) if (Date.now() > until) throw new Error(`Never saw this: ${what}`);
  console.log(`${phone}, ${answer}: ${what}`);
}
/** True if it was there to press. */
async function press(words: string, goes = 3) {
  for (let go = 1; ; go++) {
    try { await session.tap({ target: `the button that says "${words}"` }); return true; } catch (error) {
      if (!isVerifyError(error) || error.code !== "ACTION_FAILED") throw error;
      if (go >= goes) return false;
    }
  }
}

try {
  if (session.platform === "android") { await press("Stay signed out", 6); await press("No thanks", 2); } // a new phone, so Chrome says hello first
  await session.openUrl(`${SITE}/try`);
  await see("The page says \"Say yes to the microphone\" and has a button that says \"Let him hear me\"");
  await picture("before");
  if (!await press("Let him hear me")) throw new Error("Couldn't press \"Let him hear me\"");
  await see("The phone or browser is asking whether this site can use the microphone", 25);
  await picture("the-question");
  if (answer === "allow") {
    if (session.platform === "ios") await press("Allow"); else { await press("Allow this time"); await press("While using the app", 2); }
    await see("A man is on a doorstep, a countdown in seconds is at the top, and near the bottom there's a big button for talking");
  } else {
    if (!await press(session.platform === "ios" ? "Cancel" : "Never allow")) throw new Error("Couldn’t say no");
    await see("The page says the microphone's blocked or that he still can't hear you, and explains how to turn the microphone on");
  }
  await picture("after");
  console.log(`Passed: ${phone}, ${answer}.`);
} catch (error) {
  await picture("where-it-stopped").catch(() => {});
  throw error;
} finally {
  await session.close();
}
