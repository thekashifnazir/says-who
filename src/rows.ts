import type { GuestSeen } from "../shared/game";
import type { GuestStep } from "../shared/guest";

/** The making of somebody, in words. No screen in here, so it can be tested. */
const HOLDING: Record<GuestSeen["look"]["holds"], string> = { parcel: "a parcel", mug: "a mug", clipboard: "a clipboard", toolbox: "a toolbox", tray: "a tray", instrument: "an instrument", ball: "a ball", book: "a book", plant: "a plant", bag: "a bag", umbrella: "an umbrella", basket: "a basket" };
type Row = { step: GuestStep; text: string; done: boolean; fact?: { text: string; site: string; url: string } };
type Making = { topic: string; steps: { step: GuestStep }[]; guest: GuestSeen | null; fact: Row["fact"] | null };

/** What's happened so far, and what's going on now. A line's only ticked when the server says it's done. */
export function rows({ topic, steps, guest, fact }: Making): Row[] {
  const has = (s: GuestStep) => steps.some((t) => t.step === s), about = topic || "them", out: Row[] = [{ step: "heard", text: topic ? `Into ${topic}. Leave it with us.` : "Right. Leave it with us.", done: true }];
  if (fact) out.push({ step: "looked", text: fact.text, done: true, fact });
  // They've been written and dressed without it, so it isn't coming.
  else if (topic && !has("dressed")) out.push({ step: "looked", text: `Finding out about ${about}…`, done: false });
  out.push({ step: "written", text: has("written") ? "They’ve got plenty to say. Sorry." : "Working out what they’d go on about…", done: has("written") });
  if (has("written")) out.push({ step: "dressed", text: has("dressed") ? `Coat on. They’ve picked up ${guest ? HOLDING[guest.look.holds] : "something"}.` : "Looking for their coat…", done: has("dressed") });
  if (has("dressed")) out.push({ step: "voiced", text: has("voiced") ? "Practising hello in the porch…" : "Clearing their throat…", done: false });
  return out;
}
