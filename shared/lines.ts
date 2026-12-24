/**
 * What the internet says out loud. Recorded once as files, so a game never waits
 * for a voice or pays for one. File names are the moment and the line's number.
 */
export const LINES = {
  hello: ["I’m the internet. I know everything. Off you go.", "Oh good. More people who are sure about things."],
  search: ["Right. Let me look that up.", "Hold on. I’ve only got the entire web to read.", "Don’t mind me. Just checking everything ever written."],
  found: ["Found it. Last chance to change your mind.", "Got it. Ooh, somebody’s not going to like this.", "Done. Now, who feels brave?"],
  right: ["There it is. In writing.", "Word for word. Argue with that.", "One of you may now be unbearable."],
  roomright: ["Fine. That’s one to you lot.", "Most of you knew that. Annoying."],
  roomwrong: ["That’s one to me. Lovely.", "Most of you were wrong. I’m keeping count."],
  bothwrong: ["You’re both wrong. I’ve never been happier.", "Impressive. Neither of you."],
  cantsettle: ["I can’t settle that one. Don’t tell anyone.", "No proof. You’ll have to be charming instead."],
  failed: ["That one was me. Nobody saw that."],
  opinion: ["Ah. An opinion. I’ve got millions of those.", "I can’t look this up. You’re on your own."],
  pitch: ["Twenty seconds. Change their minds.", "Go on. Win them over."],
  otherside: ["Now the other side. Good luck following that.", "And the case against."],
  again: ["Vote again. Nobody will judge you. I will."],
  moved: ["Minds were changed. Mine wasn’t, but still.", "That’s how it’s done. No facts required."],
  nobody: ["Nobody budged. Magnificent. Completely pointless."],
  tied: ["They cancelled each other out. Of course they did."],
  winner: ["We have a winner. I’d say I helped.", "All hail. Somebody screenshot this."],
  soloright: ["Fine. You knew that.", "All right. No need to look so pleased.", "Correct. I was about to say that."],
  guessright: ["Lucky."],
  solowrong: ["Nope. Lovely confidence, though.", "Wrong. You’re in good company.", "Oh dear. Bold, though."],
  guesswrong: ["Well, you did say it was a guess.", "Wrong, but humble. I’ll allow it."],
  soloai: ["You beat the machine. It’s not taking it well.", "The AI swore blind. Bless it.", "All that electricity, and you got there first.", "One nil to the brain. The squishy one."],
  late: ["Found it. Your bonus is gone. Take your time.", "Got it. No more bonus for you."],
  perfect: ["Five out of five. I feel threatened."],
  nought: ["Nought out of five. That takes a kind of talent."],
  great: ["Four out of five. Were you looking things up?"],
  good: ["Not bad. For a person."],
  bad: ["I’ll be honest. I expected more."],
} as const;

export type Moment = keyof typeof LINES;
