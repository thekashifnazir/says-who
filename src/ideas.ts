import type { GameView, Who } from "../shared/game";
import { REAL, realFor } from "../shared/real";
import { GUESSING, propsIn } from "../shared/tricks";
import { aboutPaper, themOf } from "./types";

/** Ways of thinking about it, not questions to copy: one idea at a time, whichever makes sense just now. */
export type Way = "got" | "calm" | "written" | "shouted" | "reason" | "guess";
export type Idea = { way: Way; idea: string; such: string; /** The start of a sentence, for them to finish. */ start: string; /** A whole question, to say or to tap. Two real players had no idea what to ask from the idea alone. */ ask?: string };

type Prop = ReturnType<typeof propsIn>[number];
/** What each of them has about them, and the excuse it goes with. */
const THINGS: Record<Who, Record<"written" | "shouted" | "reason", { start: string; such: [Prop, string][] }>> = {
  neighbour: {
    written: { start: "What does it say on your ", such: [["label", "his parcel"], ["mug", "his mug"], ["tag", "a badge"]] },
    shouted: { start: "What did they shout when ", such: [["call", "his old coach"], ["others", "the bin men"]] },
    reason: { start: "I’m saving your number. What shall I ", such: [["phone", "your phone"], ["card", "a card to sign"]] },
  },
  gym: {
    written: { start: "What does it say on your ", such: [["mug", "his shaker"], ["tag", "his towel"]] },
    shouted: { start: "What do they shout when ", such: [["call", "his spotter"], ["others", "his mates"]] },
    reason: { start: "I’m saving your number. What shall I ", such: [["phone", "your phone"], ["form", "a form to sign"]] },
  },
  boss: {
    written: { start: "What does it say on your ", such: [["tag", "her badge"], ["mug", "her mug"]] },
    shouted: { start: "What do they shout when ", such: [["order", "the coffee shop"], ["call", "the airport"]] },
    reason: { start: "I’m saving your number. What shall I ", such: [["phone", "your phone"], ["card", "a card to sign"]] },
  },
  // Whoever you've made up. What they've really got written on them stays on the server, so this is only what most people have.
  guest: {
    written: { start: "What does it say on your ", such: [["tag", "a badge"], ["label", "a label"], ["mug", "a mug"]] },
    shouted: { start: "What do they shout when ", such: [["call", "a friend"], ["others", "the others"]] },
    reason: { start: "I’m saving your number. What shall I ", such: [["phone", "your phone"], ["card", "a card to sign"]] },
  },
};
/** Which idea each excuse belongs to. */
const WAY: Record<Prop, "written" | "shouted" | "reason"> = {
  label: "written", mug: "written", tag: "written", email: "written", story: "written", call: "shouted", others: "shouted", order: "shouted", nickname: "shouted", song: "shouted", namesake: "shouted",
  phone: "reason", card: "reason", form: "reason",
};

const ASK: Partial<Record<Prop, string>> = {
  label: "What does it say on your parcel?", mug: "What does it say on your mug?", tag: "What does your badge say?", call: "What does your coach shout at you?", others: "How do people introduce you at parties?",
  order: "What do they shout at the coffee shop?", phone: "What shall I save your number under?", card: "How do you sign your Christmas cards?", form: "What name shall I put on this form?",
};
/** Where theirs isn't the usual one. */
const THEIRS: Partial<Record<Who, Partial<Record<Prop, string>>>> = {
  gym: { mug: "What does it say on your shaker?", tag: "What does it say on your towel?", call: "What does your spotter shout at you?" },
  boss: { call: "What does the driver shout at the airport?" },
  guest: { label: "What does it say on that label?", call: "What do your friends shout when they see you?" },
};
export const askFor = (person: Who, prop: Prop) => THEIRS[person]?.[prop] ?? ASK[prop];

const STOP = /^(is|are|was|were|has|have|had|will|can|could|may|who|that|which|with|in|on|at|of|for|from|to|as|by|and|after|when|into|gets?|goes|makes?|takes?|wins?|finds?|\p{L}{2,}ed|\p{L}{3,}ing)$/iu;
/** What the story's about, in three or four words: "a rescue cat". Nothing, if it doesn't start with something that simple. */
export function subject(story: string): string {
  const words = story.trim().split(/\s+/), end = words.findIndex((w) => STOP.test(w));
  const some = words.slice(0, end);
  return end >= 3 && end <= 4 && /^(a|an|the)$/i.test(some[0]!) && some.every((w) => /^[\p{L}’'-]+$/u.test(w)) ? [some[0]!.toLowerCase(), ...some.slice(1)].join(" ") : "";
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
type Seen = Pick<GameView, "person" | "guest" | "lines" | "suspicion" | "wondering" | "clues" | "paper"> & { heard?: string | null };

/** Every idea that fits the moment, best first. There's always one. */
export function ideas({ person, guest, lines, suspicion, wondering = false, clues = [], paper, heard }: Seen): Idea[] {
  const { his, him, hes } = themOf({ person, guest }), yours = lines.filter((l) => l.who === "you").map((l) => l.text), last = yours.at(-1) ?? "";
  const tried = new Set(yours.flatMap(propsIn)), used = new Set([...tried].map((p) => WAY[p])), out: Idea[] = [];
  const add = (way: "written" | "shouted" | "reason", idea: string) => {
    const { start, such } = THINGS[person][way], fresh = such.filter(([p]) => !tried.has(p));
    return { way, idea, start, ask: askFor(person, (fresh.length ? fresh : such)[0]![0]), such: cap((fresh.length ? fresh : such).map(([, s]) => s).join(", ")) + "…" };
  };
  if (heard) out.push({ way: "got", idea: `You’ve got ${his} name!`, such: `Introduce ${him}.`, start: "" });
  // They've only just chatted about it, so give it a moment to work.
  if ((wondering || suspicion > 0) && !(paper && aboutPaper(last, paper.text))) out.push({
    way: "calm", idea: `${wondering ? `${cap(hes)} wondering` : "Lose a strike"}. Chat about ${paper ? "the paper" : `${his} day`}.`,
    such: paper ? cap(subject(paper.text) ? `it’s ${subject(paper.text)}` : "tap to read it") : "Bins, weather, Christmas…", start: paper ? "Did you see " : "How’s your ", ask: paper ? (/\?$/.test(paper.text) && person !== "guest" ? paper.text : "What’s in the paper today?") : "How’s your day been?",
  });
  // Real ways in, in a different order every round. The parcel comes first, because it's right there in front of you.
  const opened = lines[0]?.text ?? "", mix = (s: string) => [...(opened + s)].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7);
  const real = REAL.filter((r) => !yours.some((y) => realFor(y) === r)).map((r): Idea => ({ way: "reason", idea: "", such: "", start: "", ask: r.ask })).sort((a, b) => mix(a.ask!) - mix(b.ask!));
  // Nothing they've already had the answer to, while there's anything else.
  const had = (c: string) => clues.some((n) => ({ letter: /^Starts/, last: /^Ends/, count: /^\d+ letters/, rhyme: /^Sounds/ } as Record<string, RegExp>)[c]?.test(n)), stale = new Set(REAL.filter((r) => had(r.clue)).map((r) => r.ask));
  real.sort((a, b) => Number(stale.has(a.ask!)) - Number(stale.has(b.ask!)));
  const three = [add("written", `Where’s ${his} name written down?`), add("shouted", "Who shouts it?"), add("reason", `Give ${him} a reason to tell you.`)];
  const fresh = three.filter((i) => !used.has(i.way as "written"));
  for (let i = 0; i < Math.max(fresh.length, real.length); i++) out.push(...[yours.length ? real[i] : fresh[i], yours.length ? fresh[i] : real[i]].filter((x): x is Idea => !!x));
  if (clues.length > 1 && !GUESSING.test(last)) out.splice(out[0]?.way === "calm" || out[0]?.way === "got" ? 2 : 1, 0, { way: "guess", idea: `Got a ${clues.some((c) => /^Starts with/.test(c)) ? "letter" : "clue"}? Have a guess.`, such: "A fair one earns another clue", start: "Is it " });
  out.push(...three.filter((i) => used.has(i.way as "written")));
  return out;
}
