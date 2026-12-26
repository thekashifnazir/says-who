/**
 * The whole visit, on a phone in Revyl's cloud, against the live site: learn it by tapping, answer the door, ask him
 * something, give up, and look at how it went.
 *
 *   npm run test:phone              an iPhone
 *   npm run test:phone -- android   an Android phone
 *
 * It needs a Revyl sign-in on this computer (`npx @revyl/verify login`). It plays one real round. Pictures and a result go in .verify/.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { isVerifyError, open } from "@revyl/verify";

const SITE = process.env.SITE ?? "https://enchanted-avocet-117.eu-west-1.convex.site";
const phone = process.argv[2] ?? "iphone", pictures = `.verify/${phone}`;
mkdirSync(pictures, { recursive: true });

const session = await open(phone);
let taken = 0;
const picture = (name: string) => session.screenshot({ path: `${pictures}/${String(++taken).padStart(2, "0")}-${name}.png` });
const isThere = async (what: string) => (await session.validation(what, { soft: true })).passed;
const seen: string[] = [], started = new Date();
let sentWith = "";
/** Waits for something to be on the screen. He takes a moment to answer, and an ending takes a moment to play. */
async function see(what: string, seconds = 40) {
  const until = Date.now() + seconds * 1000;
  while (!await isThere(what)) if (Date.now() > until) throw new Error(`Never saw this: ${what}`);
  seen.push(what);
}

/** Taps a button by its words. It might still be on its way, so it gets a few goes. ACTION_FAILED means nothing was tapped. */
async function press(words: string, goes = 4) {
  for (let go = 1; ; go++) {
    try { return await session.tap({ target: `the button that says "${words}"` }); } catch (error) {
      if (!isVerifyError(error) || error.code !== "ACTION_FAILED" || go >= goes) throw error;
    }
  }
}
/** For the browser's own questions, which don't always come up. */
async function pressIfAsked(words: string, goes = 2) {
  try { await press(words, goes); } catch (error) { if (!isVerifyError(error) || error.code !== "ACTION_FAILED") throw error; }
}

/** Where something is, by the first of these that can be found. */
async function find(...ways: string[]) {
  for (const [i, way] of ways.entries()) {
    try { return await session.locate(way); } catch (error) { if (!isVerifyError(error) || error.code !== "ACTION_FAILED" || i === ways.length - 1) throw error; }
  }
  throw new Error("Nothing to look for");
}
/**
 * An empty box is hard to spot in a busy picture. The button beside it isn't, so type just to the left of that. The page can
 * move as a keyboard arrives, so if the tap misses, look again.
 */
async function type(words: string, goes = 3) {
  for (let go = 1; ; go++) {
    const { y } = await find("the button that says \"Say it\"", "the words \"Say something\"", "the bottom of the page, just above the white keyboard strip"), { width } = await session.screenSize();
    try { await session.type({ x: Math.round(width * 0.34), y }, words); return; } catch (error) {
      if (!isVerifyError(error) || error.code !== "ACTION_FAILED" || go >= goes) throw error;
    }
  }
}
/** The button if it can be found, or Enter, like anybody with a keyboard. Says which, so a hidden button doesn't go unnoticed. */
async function send() {
  try { await press("Say it", 2); return "the button"; } catch (error) {
    if (!isVerifyError(error) || error.code !== "ACTION_FAILED") throw error;
    await session.pressKey("enter"); return "Enter, because the button couldn't be found";
  }
}

/** What happened, with nothing in it about whose Revyl account it was. */
function save(passed: boolean, stopped?: string) {
  const result = { site: SITE, phone: `${phone}, simulated by Revyl`, started, seconds: Math.round((Date.now() - +started) / 1000), passed, ...(stopped ? { stopped } : {}), ...(sentWith ? { sentWith } : {}), seen };
  writeFileSync(`${pictures}/result.json`, `${JSON.stringify(result, null, 2)}\n`);
}

try {
  if (session.platform === "android") { await pressIfAsked("Stay signed out", 8); await pressIfAsked("No thanks"); } // a new phone, so Chrome says hello first
  await session.openUrl(SITE);
  await see("A front door is on the screen, with a button that says \"First time? Show me how\"");
  await picture("front-door");

  // How to play, by tapping. Each thing to say only turns up once the one before it has worked.
  await press("First time? Show me how");
  await press("What’s on that parcel?");
  await press("What does your coach shout?");
  await press("What’s in the paper today?");
  await press("So, who is he?");
  await press("Keith");
  await see("The page says \"That’s it!\" and there is a button that says \"Answer the door\"");
  await picture("learnt-it");

  // A real round, with a real clock.
  await press("Answer the door");
  if (await isThere("A question about using the microphone is on the screen")) {
    if (session.platform === "ios") await press("Allow");
    else { await press("Allow this time"); await pressIfAsked("Only this time"); }
  }
  await press("The small keyboard button on the right-hand end of the big talk button");
  const question = "What does it say on that parcel?";
  await type(question);
  // An iPhone simulator can lose the first thing that's typed, while its keyboard's still arriving.
  if (!await isThere("The text box near the bottom has a question about a parcel in it, even if part of the box is covered")) await type(question);
  sentWith = await send();
  await see("The man's speech bubble answers the question \"What does it say on that parcel?\": it says what's written on his parcel or its label. There are no thinking dots");
  await picture("he-answered");

  // The way out.
  await press("Menu");
  await see("A menu is open with the buttons \"Carry on\", \"Start again\", \"Give up\" and \"Main menu\"");
  await press("Give up");
  await see("The page asks \"Give up?\" and says he’ll tell you his name");
  await press("Give up"); // and yes, we're sure
  await see("A big heading says \"You gave up.\"");
  await picture("gave-up");

  // The results, and what's folded away underneath.
  for (let i = 0; i < 5 && !await isThere("A button that says \"How it went\" is on the screen"); i++) await session.swipe("up");
  await press("How it went");
  await see("The page shows \"You said\" next to \"Really called\", with a name under \"Really called\"");
  await picture("how-it-went");
  save(true);
  console.log(`Passed on ${phone}: ${seen.length} checks.`);
} catch (error) {
  save(false, error instanceof Error ? error.message.replace(/https?:\S+/g, "") : "");
  await picture("where-it-stopped").catch(() => {});
  throw error;
} finally {
  await session.close();
}
