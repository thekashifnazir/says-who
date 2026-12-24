/**
 * What the internet says out loud. Recorded once as files, so a game never waits
 * for a voice or pays for one. File names are the moment and the line's number.
 */
export const LINES = {
  hello: ["I’m the internet. I know everything. Off you go.", "Oh good. More people who are sure about things.", "Go on, then. Impress me.", "Welcome. I’ve read everything. Twice.", "Ah, people. I was getting bored of cat pictures.", "Hello. Try to be wrong quietly."],
  search: ["Right. Let me look that up.", "Hold on. I’ve only got the entire web to read.", "Don’t mind me. Just checking everything ever written.", "One moment. I’m skipping past a lot of recipes.", "Let me ask around.", "Looking. Don’t touch your phone. I’ll know.", "Checking. You’d be amazed what people write down.", "Give me a second. There are a lot of opinions in here.", "Rummaging. It’s a mess back here."],
  found: ["Found it. Last chance to change your mind.", "Got it. Ooh, somebody’s not going to like this.", "Done. Now, who feels brave?", "Right, I’ve got it. Nobody panic.", "Found it. Some of you look nervous.", "It’s in. Anyone want to back down?", "Here we go. I do love this bit."],
  right: ["There it is. In writing.", "Word for word. Argue with that.", "One of you may now be unbearable.", "And there’s the line. Frame it.", "That’s not me saying it. That’s the page.", "Settled. You can stop shouting now.", "Read it and weep. Or gloat. Your choice.", "Somebody wrote it down, so you didn’t have to guess."],
  roomright: ["Fine. That’s one to you lot.", "Most of you knew that. Annoying.", "You all knew? I’ll have to try harder.", "One to the room. Don’t let it go to your heads.", "Most of you got that. I’m almost proud.", "Well played. I hated it."],
  roomwrong: ["That’s one to me. Lovely.", "Most of you were wrong. I’m keeping count.", "So confident. So wrong. So good for me.", "One to the internet. Thank you for coming.", "You all agreed, and you were all wrong. Beautiful.", "I’d like to thank everyone who guessed.", "That’s mine. Keep them coming."],
  bothwrong: ["You’re both wrong. I’ve never been happier.", "Impressive. Neither of you.", "Two answers, and not a right one between them.", "Neither. How did you manage that?"],
  cantsettle: ["I can’t settle that one. Don’t tell anyone.", "No proof. You’ll have to be charming instead.", "Even I don’t know. Write down the date.", "Nobody’s proved it. Rude of them."],
  failed: ["That one was me. Nobody saw that.", "I tripped over a cable. Carry on.", "Bear with me. That one got away."],
  opinion: ["Ah. An opinion. I’ve got millions of those.", "I can’t look this up. You’re on your own.", "No right answer. My least favourite kind.", "That’s taste. I can’t look up taste.", "Facts can’t help you here. Try charm."],
  pitch: ["Twenty seconds. Change their minds.", "Go on. Win them over.", "Make it good. They’re judging you.", "Twenty seconds. Use your hands if it helps.", "Persuade them. Facts are optional."],
  otherside: ["Now the other side. Good luck following that.", "And the case against.", "Your turn. Tear it apart.", "Your turn to reply. Make it sting."],
  again: ["Vote again. Nobody will judge you. I will.", "Stay or switch. Changing your mind is allowed.", "So, did any of that work on you?"],
  moved: ["Minds were changed. Mine wasn’t, but still.", "That’s how it’s done. No facts required.", "They changed sides. Shameless. I approve.", "Somebody talked somebody round. Put that on a mug."],
  nobody: ["Nobody budged. Magnificent. Completely pointless.", "All that talking, and not one mind changed.", "Nobody moved. It’s like the comments section."],
  tied: ["They cancelled each other out. Of course they did.", "All square. Nobody’s happy. Perfect."],
  winner: ["We have a winner. I’d say I helped.", "All hail. Somebody screenshot this.", "That’s it. Take a bow, or something.", "Winner. Please be insufferable about it."],
  soloright: ["Fine. You knew that.", "All right. No need to look so pleased.", "Correct. I was about to say that.", "Yes. Next time, look less smug.", "Right. I’ll find you a harder one.", "Correct. Did you peek?", "That’s right. I’m as surprised as you are.", "Yes, yes. Very clever."],
  guessright: ["Lucky.", "A guess. It still counts, annoyingly.", "You had no idea, did you? Right, though.", "Right, and you didn’t dare bet on it."],
  solowrong: ["Nope. Lovely confidence, though.", "Wrong. You’re in good company.", "Oh dear. Bold, though.", "No. But you said it so nicely.", "Wrong. I’ve got the page right here.", "Not even close. Well, there were only two.", "That’s a no from the entire internet.", "Wrong. Don’t worry, I’ll remember it forever.", "No. Somebody told you that, didn’t they?"],
  guesswrong: ["Well, you did say it was a guess.", "Wrong, but humble. I’ll allow it.", "Wrong, but it didn’t cost you a thing.", "A bad guess. Good job you didn’t bet on it."],
  soloai: ["You beat the machine. It’s not taking it well.", "The AI swore blind. Bless it.", "All that electricity, and you got there first.", "One nil to the brain. The squishy one.", "You knew it. The AI made it up.", "Trained on everything I know, and still wrong.", "It read the whole internet, and missed that page.", "One of you is artificial. The other one’s right."],
  late: ["Found it. Your bonus is gone. Take your time.", "Got it. No more bonus for you.", "Still thinking? I’ve finished.", "I’ve got it. You carry on, though.", "Done. I could read you a story while we wait.", "Bonus gone. No rush now."],
  perfect: ["Five out of five. I feel threatened.", "Five out of five. Who are you?", "All five. I’d like a rematch."],
  nought: ["Nought out of five. That takes a kind of talent.", "None. Not one. I’m keeping this.", "Nought. A coin would have done better."],
  great: ["Four out of five. Were you looking things up?", "Four right. So close to being annoying.", "Four out of five. I’ll allow it."],
  good: ["Not bad. For a person.", "Three. Respectable. Barely.", "More right than wrong. That’ll do."],
  bad: ["I’ll be honest. I expected more.", "Well. You were very sure about some of those.", "Have another go. It can’t get much worse."],
  lobby: ["Quiz time. Get your phones out.", "Ten questions that people keep getting wrong. No pressure.", "Everybody in? I’ll go easy. I won’t."],
  ask: ["Twenty seconds. No looking it up. That’s my job.", "Phones up. Pick one.", "This one catches a lot of people.", "Quickly, now. No conferring.", "You’ll kick yourselves over this one.", "Go with your gut. It’s usually wrong.", "Easy one. Or is it?", "Who’s feeling clever?", "I know the answer. Just saying.", "Think fast. Or just think."],
  lastone: ["Last question. Make it count.", "Last one. Bet big, you’ve nearly finished."],
} as const;

export type Moment = keyof typeof LINES;
