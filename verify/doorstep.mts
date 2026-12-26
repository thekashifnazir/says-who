/**
 * The whole visit, on a phone in Revyl's cloud, against the live site: learn it by tapping, answer the door, ask him
 * something, give up, and look at how it went.
 *
 *   npm run test:phone              an iPhone
 *   npm run test:phone -- android   an Android phone
 *
 * It needs a Revyl sign-in on this computer (`npx @revyl/verify login`). It plays one real round. Pictures go in .verify/.
 */
import { mkdirSync } from "node:fs";
import { isVerifyError, open } from "@revyl/verify";

const SITE = process.env.SITE ?? "https://enchanted-avocet-117.eu-west-1.convex.site";
const phone = process.argv[2] ?? "iphone", pictures = `.verify/${phone}`;
mkdirSync(pictures, { recursive: true });

const session = await open(phone);
let taken = 0;
const picture = (name: string) => session.screenshot({ path: `${pictures}/${String(++taken).padStart(2, "0")}-${name}.png` });
const see = (what: string) => session.validation(what);
const isThere = async (what: string) => (await session.validation(what, { soft: true })).passed;

/** Taps a button by its words. It might still be on its way, so it gets a few goes. ACTION_FAILED means nothing was tapped. */
async function press(words: string, goes = 4) {
  for (let go = 1; ; go++) {
    try { return await session.tap({ target: `the button that says "${words}"` }); } catch (error) {
      if (!isVerifyError(error) || error.code !== "ACTION_FAILED" || go >= goes) throw error;
    }
  }
}
/** For the browser's own questions, which don't always come up. */
async function pressIfAsked(words: string) {
  try { await press(words, 1); } catch (error) { if (!isVerifyError(error) || error.code !== "ACTION_FAILED") throw error; }
}

/** An empty box is hard to spot in a busy picture. The button beside it isn't, so type just to the left of that. */
async function type(words: string) {
  const { y } = await session.locate("the button that says \"Say it\""), { width } = await session.screenSize();
  await session.type({ x: Math.round(width * 0.34), y }, words);
}

try {
  if (session.platform === "android") { await pressIfAsked("Stay signed out"); await pressIfAsked("No thanks"); }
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
  await press("Type instead");
  const question = "What does it say on that parcel?";
  await type(question);
  // An iPhone simulator can lose the first thing that's typed, while its keyboard's still arriving.
  if (!await isThere("The text box to the left of the \"Say it\" button has a question about a parcel in it")) await type(question);
  await press("Say it");
  await see("The page shows \"You said\" with a question about a parcel, and the man at the door has answered in his speech bubble, with no thinking dots");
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
  if (!await isThere("A button that says \"How it went\" is on the screen")) await session.swipe("up");
  await press("How it went");
  await see("The page shows \"You said\" next to \"Really called\", with a name under \"Really called\"");
  await picture("how-it-went");
  console.log(`Passed on ${phone}: ${session.steps.filter((s) => s.passed).length} checks.`);
} catch (error) {
  await picture("where-it-stopped").catch(() => {});
  throw error;
} finally {
  await session.close();
}
