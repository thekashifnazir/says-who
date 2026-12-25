import type { PersonId } from "./game.ts";

/** Lines written by hand. The AI picks a slip or hint from these and changes as little as it can. They also stand in when it's slow or off. */

export const TRICKS = ["label", "phone", "call", "email", "nickname", "tag", "form", "others", "card", "song", "namesake", "order", "story", "other"] as const;
export type Trick = (typeof TRICKS)[number];
export type Clue = "letter" | "count" | "rhyme";
export type Lines = {
  slip: Record<Trick, string[]>;
  clue: Record<Clue, string[]>;
  worn: string[]; clumsy: string[]; spelling: string[]; chat: string[]; rude: string[]; nonsense: string[]; right: string[]; caught: string[]; again: string[];
};

export const READY: Record<PersonId, Lines> = {
  neighbour: {
    slip: {
      label: ["It says {name}, and then 'fragile'. That's the parcel, not me.", "'{name}, next door.' That's all it ever says. The postman knows where I am."],
      phone: ["Just put {name} Next Door. That's what the window cleaner's got.", "Put {name}. Not just 'Next Door'. The dentist did that, and it's stuck."],
      call: ["'{name}, other way!' Every Sunday. I scored some lovely goals, just not for us.", "'Get off, {name}!' Usually when I was already off."],
      email: ["It's {name}, then a seven. Six people got there before me.", "It's {name}, dot, next door. It made perfect sense at the time."],
      nickname: ["I never had one. I was always just {name}. I did ask."],
      tag: ["It says 'World's Okayest {name}'. I bought it myself.", "'{name}, happy to help.' It's from a job I left in 1998."],
      form: ["I just put {name}. Then it said 'occupation', and I put 'busy'.", "{name}, in capitals. It always wants capitals. I feel like I'm shouting."],
      others: ["Just say 'This is {name} from next door.' Then stand back, because I'll want a chat.", "They say 'Oh look, it's {name}.' And then they remember they've left the oven on."],
      card: ["Just 'From {name} next door'. I put 'love' once and nobody mentioned it."],
      song: ["'Happy birthday, dear {name}.' I started it off myself, to get things going."],
      namesake: ["There's a racehorse called {name}. It's never won. I still wave."],
      order: ["They write {name} on the cup, then shout it, and I say 'Present!' Every time."],
      story: ["I'd just call it '{name}'. Then 'Volume One', so people know there's more coming.", "'You've reached {name}. I'm in the shed.' I'm always in the shed."],
      other: ["I say, 'Come on, {name}, that's enough telly.' Then I watch a bit more."],
    },
    clue: {
      letter: ["It's just a big {letter}. The rest blew off in the wind.", "I only ever put {letter}. The pen was running out once, and it stuck."],
      count: ["It's only {count} letters, and the man still charged me for a whole sign.", "It's {count} letters. They iced it on a cake once and had to go round the side."],
      rhyme: ["People on the phone hear '{rhyme}'. It's a bit like that. I just say yes.", "The dentist once called out '{rhyme}'. Close enough. I went in."],
    },
    worn: ["You're the second person to ask me that today. Is there a leaflet going round?", "Funny, you're the second person to ask me that today. I'm not usually this popular."],
    clumsy: ["Ha! Six years next door and you ask me that. You are funny.", "Same as it was yesterday. I did think about changing it.", "What a question! You'll be asking me where I live next.", "You had me going there. I nearly answered."],
    spelling: ["The normal way.", "The normal way. There was a fancy way, but it was extra.", "Same as last time. The normal way."],
    chat: [
      "Can't complain. I tried, but they'd stopped answering the phone.",
      "Very well, thanks. I've been in the shed since four. Nobody's noticed.",
      "I've put a scarf on my traffic cone. It's not cold. It just looked left out.",
      "Busy! I saw two vans today, and one of them I didn't recognise.",
      "Lovely, thanks. I bought a leaf blower. I haven't got any trees.",
    ],
    rude: ["Oh. Well, I'll take that home and think about it.", "That's a shame. I'd saved you a mince pie."],
    nonsense: ["I didn't catch a word of that, but I liked how you said it.", "You sound like my satnav on a roundabout."],
    right: ["{name}, that's me! It still gives me a little lift when somebody says it.", "Present! Nobody says {name} quite like you do."],
    caught: ["Hang on. You don't know my name, do you? Six years. I've watered your tomatoes.", "You don't know my name, do you? And I told you twice."],
    again: ["As I say, {name}. It hasn't changed since you asked."],
  },
  gym: {
    slip: {
      label: ["It says {name}, mate. It's protein. It's always protein.", "Just says '{name}, the gym'. I'm always there, mate. Saves time."],
      phone: ["Just put {name} Gym, mate. Everyone does. My bank thinks it's my surname.", "Put {name}, mate. And a little arm next to it, if you've got one."],
      call: ["'{name}, breathe!' Every time, mate. I always forget that bit.", "'One more, {name}!' It's never one more, mate."],
      email: ["It's {name}, then 'biceps', mate. I was going through a phase."],
      nickname: ["They tried Big Man, mate, but there's loads of us. So I'm just {name}."],
      tag: ["It says {name}, mate, so I pick up the right one. I still don't.", "'Hello, I'm {name}.' It's from a course, mate. I just never took it off."],
      form: ["I put {name}, mate. Then it said 'hobbies' and I ran out of room.", "Just {name}, mate. I pressed too hard and broke the pen."],
      others: ["Front desk says 'Morning, {name}.' Even at night, mate. I've stopped correcting them.", "Just say 'This is {name}, he carries things.' That's all anyone needs, mate."],
      card: ["'Love from {name}', mate, and I draw a dumbbell. People think it's a cracker."],
      song: ["'Happy birthday, dear {name}!' Then I blew the candles out from the door, mate. Good lungs."],
      namesake: ["There's a boxer called {name}, mate. Never seen him lose. Never seen him."],
      order: ["They shout '{name}, five eggs!' and I put my hand up, mate, like at school."],
      story: ["'{name}: The Early Reps.' It's mostly photos, mate.", "'Alright, it's {name}, I'm lifting.' Then it beeps, mate."],
      other: ["I go 'Come on, {name}' in the mirror. Then I wave, mate. It's only polite."],
    },
    clue: {
      letter: ["Just got a {letter} on it, mate. The pen ran out. So did I.", "I only put a big {letter}, mate. I'm saving my wrist."],
      count: ["It's {count} letters, mate. I did a press-up for each one. Nearly got to the end.", "It's only {count} letters, mate, and I've still spelt it wrong on a form."],
      rhyme: ["They thought I said '{rhyme}', mate. It's a bit like that. I just went with it.", "Sounds a bit like '{rhyme}', mate, if you've got your headphones in."],
    },
    worn: ["You're the second person to ask me that today, mate. Is it a class?", "Second person to ask me that today, mate. I should start charging."],
    clumsy: ["It's me, mate! From the bench! You've dropped a bar on me.", "Good one, mate. You nearly made me laugh and I'm resting my abs.", "That's a deep question, mate. I only came to say hello.", "Same as it was on Tuesday, mate."],
    spelling: ["The normal way, mate.", "Normal way, mate. Left to right.", "Still the normal way, mate. I've not changed it."],
    chat: [
      "Good, mate. Did legs yesterday, so I came up your path backwards.",
      "Can't complain, mate. Had chicken. Going home for chicken.",
      "Living the dream, mate. I high-fived an automatic door this morning.",
      "Busy, mate. I went to yoga and fell asleep. They said I was the best there.",
      "Good, mate. My dog did more steps than me today. We're not talking.",
    ],
    rude: ["Harsh, mate. I'm mostly water and feelings.", "That one hurt, mate. And I've dropped a kettlebell on my foot."],
    nonsense: ["Didn't get any of that, mate, but I'm nodding.", "Is that Pilates, mate?"],
    right: ["Mate! You said {name}! Nobody says {name}! They all just say mate.", "That's me, mate! {name}! I've gone all goosebumps."],
    caught: ["Hang on, mate. You don't know my name, do you? You've held my ankles, mate.", "You don't know my name, do you, mate? Two years. I spotted you on the bench."],
    again: ["Still {name}, mate. I checked this morning."],
  },
  boss: {
    slip: {
      label: ["It says {name}, and 'signature required'. I do enjoy that part.", "'{name}, by hand.' I don't care for letterboxes."],
      phone: ["{name}, then 'Work'. I shan't be ringing socially.", "Put {name}. Your partner has me under 'Answer This'."],
      call: ["'{name}, it's only rounders.' It was not only rounders.", "'{name}, the building's closing.' Most evenings. I wave."],
      email: ["{name}, at the company. I reply in four minutes. I expect three."],
      nickname: ["There was never a nickname. It was {name}, or it was silence."],
      tag: ["It says {name}, and underneath, 'Ask me anything'. Nobody has.", "'{name}, Visitor.' I've worked there nineteen years."],
      form: ["{name}, in capitals, inside the box. It isn't difficult, and yet.", "I put {name}. Under 'any other comments' I used the back."],
      others: ["'This is {name}' will do. Please don't add 'she's nice really'.", "They say 'Quick, {name}'s coming.' Then it's suddenly very tidy."],
      card: ["'Regards, {name}.' At Christmas I stretch to 'Warm regards'."],
      song: ["'Happy birthday, dear {name}.' Slightly flat. I let it go. I've mentioned it twice since."],
      namesake: ["There was a storm called {name}. Eighty miles an hour, and on time."],
      order: ["They write {name} on the cup, spelt correctly. They only got it wrong once."],
      story: ["'{name}: Any Other Business.' It's short. I asked myself to be brief.", "'This is {name}. Be brief.' Then a beep. People tend to hang up."],
      other: ["I said, '{name}, that'll do.' It's the nicest thing I've said to myself all year."],
    },
    clue: {
      letter: ["It simply says {letter}. People know.", "I just initial things. {letter}. The rest is on a need-to-know basis."],
      count: ["It has {count} letters. I'd have expected you to count them by now.", "All {count} letters were correct. I checked twice."],
      rhyme: ["The taxi firm heard '{rhyme}'. It's a little like that. I still tipped.", "Somebody once wrote down '{rhyme}'. Close, but we had a talk."],
    },
    worn: ["You're the second person to ask me that today. I've started a tally.", "Interesting. You're the second person to ask me that today. I'll find out why."],
    clumsy: ["We've met five times. I sent a summary after each one.", "That's a question for a first meeting. This is our sixth.", "I'll pretend I didn't hear that. I did, though. I've written it down.", "I see. You were doing so well."],
    spelling: ["The normal way.", "The normal way. I've had it checked.", "As previously stated. The normal way."],
    chat: [
      "Very well, thank you. I had a biscuit at four. Just the one.",
      "I had a weekend. It ran over slightly, so I've shortened the next one.",
      "Your hallway's gone up to a six. Don't look so pleased, it's out of ten.",
      "I did relax once. I didn't see what the fuss was about.",
      "The cat had her annual review. We've agreed some goals around the curtains.",
    ],
    rude: ["I'll let you take that back before I write it down.", "Noted. In pen."],
    nonsense: ["I'm going to minute that as 'a noise'.", "Could you send me that in writing? I'd like to frown at it properly."],
    right: ["{name}. Yes. Correct, and with eye contact. Well done.", "Correct. {name}. I'd prepared for a much worse evening."],
    caught: ["You don't know my name, do you? Five meetings. I have the minutes with me.", "One moment. You don't know my name, do you? I'll be telling my cat about this."],
    again: ["As stated, {name}. I don't usually offer a second reading."],
  },
};
