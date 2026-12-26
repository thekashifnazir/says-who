/** What they say when they ring the next one up about you. It's all from the facts we keep: never your own words, and never anybody's real name. */
import type { PersonId } from "./game.ts";
import { keenOn, type Fact, type Went } from "./gossip.ts";
import { ORDER } from "./people.ts";

/** Whoever you've just left rings whoever's next. It's the one the button on the results offers you. */
export const rings = (from: PersonId): PersonId => ORDER[(ORDER.indexOf(from) + 1) % ORDER.length]!;

/** {what} is the name you used, the story or the thing they own. {keen} is what you're supposed to be so interested in. */
export const CALLS: Record<PersonId, Record<Went, string[]>> = {
  neighbour: {
    called: ["Called me {what}. Six years!", "{what}! I've lent them a ladder.", "Introduced me as {what}. I answered to it. I didn't want a fuss."],
    close: ["Started to say {what}. I pulled a face. It worked.", "Nearly called me {what}. I felt my slippers go cold."],
    right: ["Got my name right. I've told the gnome.", "They remembered! I had to hold on to the hedge.", "Knew my name. I'm having the moment framed."],
    caught: ["Forgot my name. I was stood right there.", "Hadn't a clue who I was. Lovely manners, though.", "Didn't know my name. You could hear the wheels going round."],
    silent: ["Just pointed at me. Not a word. I could hear the snow.", "Said nothing at all. I thought there'd been a power cut.", "Went ever so quiet. I nearly introduced myself."],
    trick: ["Asked me about {keen}. Nobody ever asks about {keen}.", "Very interested in {keen}. Keep an eye on that.", "It was all {keen}. I was flattered, then I wondered."],
    keen: ["On and on about {keen}. My tea went cold.", "Wouldn't stop asking about {keen}. I've never known anything like it.", "It was {keen}, {keen}, {keen}. I need a sit down."],
    story: ["We had a lovely chat about the {what} story. I cut it out.", "Knew all about the {what} story. Good company."],
    about: ["Asked after my {what}. I was touched.", "Wanted to know about the {what}. I could have gone on all night."],
  },
  gym: {
    called: ["Introduced me as {what}. I checked the mirror. Still me.", "Called me {what}. I said yes. I panicked.", "{what}, apparently. I might get it on a towel."],
    close: ["Nearly said {what}. My face did the rest.", "Went for {what}, then swerved. Great reflexes."],
    right: ["They knew my name! I've done a lap of honour.", "Got my name right. I've got something in my eye.", "Right name and everything. The whole sauna cheered."],
    caught: ["Forgot my name. I'm fine. I'm lifting it out.", "Didn't know who I was. And I'm not hard to spot.", "No idea what I'm called. I blame the headband."],
    silent: ["Pointed at me and froze. So I froze. It got intense.", "Said nothing. Great posture, though.", "Just stared. I've held shorter planks."],
    trick: ["Asked me about {keen}. I got quite into it.", "They're into {keen}. Pass it on.", "It was {keen} the whole time. I only popped round."],
    keen: ["So many questions about {keen}. I had to stretch.", "Three sets of {keen}. No rest in between.", "Wouldn't leave {keen} alone. Be ready."],
    story: ["Told me all about the {what} story. I was gripped.", "We did the {what} story. Really good chat."],
    about: ["Asked about my {what}. Nobody asks about my {what}.", "Wanted to hear about the {what}. I like them."],
  },
  boss: {
    called: ["Introduced me as {what}. I've minuted it.", "{what}. Said with such confidence. I almost admired it.", "I was {what} for a moment. It didn't suit me."],
    close: ["Began with {what}. I raised one eyebrow. It was corrected.", "Very nearly {what}. I allowed a second draft."],
    right: ["Got my name right. I've moved them up a column.", "Correct name, clearly said. Standards are rising.", "They knew my name. I was very nearly pleased."],
    caught: ["Didn't know my name, and thought I wouldn't notice.", "Forgot my name. I've opened a file.", "No idea who I was. I let them carry on. I do that."],
    silent: ["Said nothing whatsoever. It was my best meeting all week.", "Pointed at me. Pointed!", "Silence. I let it run. It was very revealing."],
    trick: ["Asked about {keen}. I know a detour when I see one.", "Showed an interest in {keen}. Noted.", "It was {keen}, of all things. You'll want to prepare."],
    keen: ["Returned to {keen} repeatedly. I've drawn a graph.", "Kept asking about {keen}. I've made it an agenda item.", "{keen}, again and again. Do have an answer ready."],
    story: ["Well informed about the {what} story. I was surprised.", "We discussed the {what} story. It was almost pleasant."],
    about: ["Asked after my {what}. Rather bold.", "Took an interest in the {what}. I've allowed it."],
  },
};
const capital = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** One line down the phone. The same every time for the same game. */
export function callFor(fact: Fact, seed: number): string {
  const some = CALLS[fact.from][fact.kind as Went]; // the call's only ever about how it went
  return capital(some[seed % some.length]!.replaceAll("{what}", () => fact.what).replaceAll("{keen}", () => keenOn(fact)));
}
/** A number out of a game's code. */
export const seedFrom = (code: string) => [...code].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
