import type { GuestSeen } from "../shared/game";
import type { GuestStep } from "../shared/guest";

/** The making of somebody, in words. No screen in here, so it can be tested. */
const HOLDING: Record<GuestSeen["look"]["holds"], string> = { parcel: "a parcel", mug: "a mug", clipboard: "a clipboard", toolbox: "a toolbox", tray: "a tray", instrument: "an instrument", ball: "a ball", book: "a book", plant: "a plant", bag: "a bag", umbrella: "an umbrella", basket: "a basket" };
type Row = { step: GuestStep; text: string; done: boolean; fact?: { text: string; site: string; url: string } };
type Making = { topic: string; steps: { step: GuestStep }[]; guest: GuestSeen | null; fact: Row["fact"] | null; looking: boolean };

/** What's happened so far, and what's going on now. A line's only ticked when the server says it's done. */
export function rows({ topic, steps, guest, fact, looking }: Making): Row[] {
  const has = (s: GuestStep) => steps.some((t) => t.step === s), out: Row[] = [{ step: "heard", text: topic ? `Into ${topic}. Leave it with us.` : "Right. Leave it with us.", done: true }];
  if (fact) out.push({ step: "looked", text: fact.text, done: true, fact });
  else if (topic && looking) out.push({ step: "looked", text: `Finding out about ${topic}…`, done: false });
  // These two are really going on side by side, so either can finish first.
  out.push({ step: "written", text: has("written") ? "They’ve got plenty to say. Sorry." : "Working out what they’d go on about…", done: has("written") });
  out.push({ step: "dressed", text: has("dressed") ? `Coat on.${guest ? ` They’ve picked up ${HOLDING[guest.look.holds]}.` : ""}` : "Looking for their coat…", done: has("dressed") });
  if (has("voiced")) out.push({ step: "voiced", text: "Practising hello in the porch…", done: false });
  return out;
}
