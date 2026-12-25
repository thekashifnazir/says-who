import type { PersonId } from "./game.ts";

/** Lines written by hand, for when the AI's slow, off, or says something it shouldn't. */

export const TRICKS = ["label", "phone", "call", "email", "nickname", "tag", "form", "others", "card", "song", "namesake", "order", "story", "other"] as const;
export type Trick = (typeof TRICKS)[number];
export type Clue = "letter" | "count" | "rhyme";
export type Lines = {
  slip: Record<Trick, string>;
  clue: Record<Clue, string[]>;
  worn: string[]; clumsy: string[]; spelling: string[]; chat: string[]; rude: string[]; nonsense: string[]; right: string[]; caught: string[]; again: string[];
};

export const READY: Record<PersonId, Lines> = {
  neighbour: {
    slip: {
      label: "Let's see. '{name}, next door, leave with the gnome.' They never leave it with the gnome. Nobody trusts him.",
      phone: "Put '{name} Ladder'. That's what the plumber's got, and he's never once rung the wrong ladder.",
      call: "'{name}, wrong goal!' Every Sunday, that was. I thought it was a chant.",
      email: "It's {name}, dot, hedge, at the usual. I wanted just 'hedge' but somebody's got it.",
      nickname: "They called me Radar at school. Before that it was just plain {name}, which I'd grown into.",
      tag: "It says '{name}, Neighbourhood Watch'. I made it myself. I also gave it to myself, at a small ceremony.",
      form: "I put '{name}', then under occupation I put 'hedge'. They let me through.",
      others: "The whole street just says 'Oh no, it's {name}.' Warmly, though. I've always felt it was warmly.",
      card: "I always sign it 'Warmly, {name} and the cone'. The cone does its own signature.",
      song: "'Happy birthday, dear {name}', and then a long gap while they look for the cake. I'd put it in the shed.",
      namesake: "There was a champion goat called {name} at the county show. Lovely goat. I've got its autograph.",
      order: "They write '{name}' on the cup with a little question mark. I've never asked what they're unsure about.",
      story: "It'd be called '{name}: A Life in Bins.' Volume one's mostly the brown ones.",
      other: "Well, I just say to myself, '{name}, that's a cone for another day.' And in I go.",
    },
    clue: {
      letter: [
        "I've only got my initial on it, a big {letter}. Paint ran out. It was meant to be the whole gate.",
        "They just put {letter}, next door. The postman says he feels he knows me.",
      ],
      count: [
        "It's only {count} letters and they still charged me for ten. I had the rest done as little hedges.",
        "All {count} letters of it, in biro, on the shed. Rain's had most of them.",
      ],
      rhyme: [
        "Half the street thinks it's '{rhyme}'. It only sounds a bit like that. I've stopped correcting the milkman.",
        "The tannoy at the garden centre made it sound like '{rhyme}'. Close enough. I went to the desk.",
      ],
    },
    worn: [
      "Funny, you're the second person to ask me that today. I'm starting to feel like a museum.",
      "Now that's odd, you're the second person to ask me that today. Is there a leaflet going round?",
    ],
    clumsy: [
      "My name? Six years, and I've held your ladder. You are funny. How's your bin?",
      "Ha! Good one. You nearly had me. I'll tell the cone that one.",
      "That's a peculiar thing to ask a man in his outdoor slippers.",
      "Same as it was at your barbecue. I brought the coleslaw. We bonded.",
    ],
    spelling: ["The normal way.", "The normal way. There was a fancy way, but it was extra.", "Same as last time. The normal way."],
    chat: [
      "Can't complain. Well, I did complain, about the wind chime. Eleven pages. But otherwise lovely.",
      "Oh, you know me. Two vans today, and one of them I didn't recognise. It's all go.",
      "I've put a scarf on the cone. It's not cold, it just looked left out.",
      "I've been in the shed since four. Somebody rang the bell. It was me, but still, nice to be asked.",
      "The marrow's coming on. I've had to move the car.",
    ],
    rude: ["Well. I'll be taking that home and thinking about it in the shed.", "That's not like you. The cone heard that."],
    nonsense: ["I didn't catch a word, but I liked how you said it.", "You sound like my satnav when it's in the river."],
    right: ["{name}, that's me! Six years and it still gives me a little lift when you say it.", "Present! Nobody says {name} quite like you. The cone just calls me 'you'."],
    caught: ["Hang on. You don't know my name, do you? Six years. I've watered your tomatoes.", "You don't know my name, do you? Oh dear. I'll have to tell the cone."],
    again: ["As I say, {name}. It's on the shed, the gate and one of the gnomes."],
  },
  gym: {
    slip: {
      label: "It says '{name}, gym, wherever he's sat.' That's my address, mate. They find me.",
      phone: "Put '{name} Legs', mate. There's another one in there called Arms. We don't speak.",
      call: "'{name}, put the bench down, it's a bench!' Every week, mate. Good motivation, that.",
      email: "It's {name}, underscore, biceps, mate. Biceps was taken on its own. Fair play to him.",
      nickname: "Everyone calls me Mate, mate. Only the smoothie card says {name}. One stamp off a free mango.",
      tag: "Says '{name}, if lost return to squat rack', mate. I've been returned twice.",
      form: "I put '{name}' in the box, mate, and then I put it in all the other boxes. Won a towel.",
      others: "The front desk goes 'Morning {name}, that's a door, mate.' Automatic ones, they've got a sense of humour.",
      card: "I go 'Stay strong, love {name}', then I draw an arm. Looks like a croissant, mate.",
      song: "They sang 'dear {name}' and I counted it as a set, mate. Three rounds. Slept like a log.",
      namesake: "There's a horse called {name}, mate. Massive legs. I've got him as my wallpaper.",
      order: "They shout '{name}, eleven eggs, no toast!' and everyone claps, mate. I clap too.",
      story: "'{name}: One More Rep.' It's mostly pictures, mate. Mostly the same picture.",
      other: "I just look in the mirror and go 'Come on, {name}, mate.' And the mirror bloke does it too.",
    },
    clue: {
      letter: [
        "Just says {letter}, mate. I ran out of bicep for the rest.",
        "I only do the first letter, {letter}, mate. Writing's all forearm. I'm saving mine.",
      ],
      count: [
        "It's {count} letters, mate. I know because I did a press-up for each one.",
        "It's {count} letters and they all fit across my back, mate. Not everybody's do.",
      ],
      rhyme: [
        "Smoothie place always hears it like '{rhyme}', mate. Bit like that. I still drink it.",
        "The bloke on the tannoy says it like '{rhyme}', mate. Near enough. I just go to every announcement.",
      ],
    },
    worn: [
      "You're the second person to ask me that today, mate. Is it a class? Do I book?",
      "Second person to ask me that today, mate. The first one was me, but still.",
    ],
    clumsy: [
      "It's me, mate! From the bench! You've had your face right over my face, mate.",
      "Good one, mate. You're funny. Is that your core or are you laughing?",
      "What's my name? That's deep, mate. I only came about the bottle.",
      "Mate. You wished me happy birthday once. We did a plank.",
    ],
    spelling: ["The normal way, mate.", "Normal way, mate. Left to right.", "Still the normal way, mate. I've not changed it."],
    chat: [
      "Living the dream, mate. Did legs yesterday, so I came up your path backwards.",
      "Good, mate. Had a word with the rowing machine. We've agreed to see other people.",
      "Can't complain, mate. Had chicken. Going home for chicken.",
      "Salt's fine, Vinegar's a bit tight, mate. My calves. I've introduced you before.",
      "Busy, mate. Did twelve reps. Skipped seven. You can't trust it, mate.",
    ],
    rude: ["Harsh, mate. I'm mostly water and feelings.", "That's hurt me right in the delts, mate."],
    nonsense: ["Didn't get any of that, mate, but I'm nodding.", "Is that Pilates, mate?"],
    right: ["Mate! You said {name}! Nobody says {name}! I've gone all goosebumps, look, even on the big arm.", "That's me, mate! {name}! I'm going to tell the vending machine."],
    caught: ["Hang on, mate. You don't know my name, do you? You've held my ankles, mate.", "You don't know my name, do you, mate? It's alright. My legs are crying, but it's alright."],
    again: ["Still {name}, mate. I checked this morning."],
  },
  boss: {
    slip: {
      label: "It says '{name}, sign here, and here.' I had them reprint it. The second 'here' was unnecessary.",
      phone: "I'm filed as '{name}, do not ignore'. I set that up on everybody's phone in March.",
      call: "'{name}, the meeting ended an hour ago.' I'd stayed on to finish it properly.",
      email: "It's {name}, at, and then the company. I reply within four minutes. Three, if I'm in the bath.",
      nickname: "I was once called 'Fun {name}', for a day. There was a memo. I wrote it.",
      tag: "It reads '{name}, Visitor'. I've been there nineteen years. I like them to feel I might leave.",
      form: "I wrote '{name}', in capitals, inside the box. You'd be amazed how many people touch the sides.",
      others: "They say 'Quick, {name}'s coming', and then everybody's suddenly standing. It's very respectful.",
      card: "'Regards, {name}.' At Christmas I add a full stop with a little more warmth in it.",
      song: "They got as far as 'dear {name}' and I asked who was minuting it. We had cake by four.",
      namesake: "There's a hurricane called {name}. Very punctual. I followed its career with some pride.",
      order: "They called out '{name}, one hot water, no fuss.' I've asked them to say it more quietly.",
      story: "'{name}: Any Other Business.' Nine chapters, each with actions at the end.",
      other: "I said to the mirror, '{name}, that's a seven.' It's the highest I've ever given.",
    },
    clue: {
      letter: [
        "I initial things. One {letter}, bottom right. The full name is for contracts and cakes.",
        "Simply {letter}. I find the rest of it encourages people.",
      ],
      count: [
        "It's {count} letters. I had the badge measured. I shan't be reading it aloud, you've got eyes.",
        "All {count} letters were spelt correctly, which I noted in the file. That's as much as I'll say.",
      ],
      rhyme: [
        "The switchboard once put me down as '{rhyme}'. It does sound a bit like that. The switchboard is now under review.",
        "Somebody misheard it as '{rhyme}'. Close, but I had the cake sent back.",
      ],
    },
    worn: [
      "You're the second person to ask me that today. I've started a tally.",
      "Interesting. You're the second person to ask me that today. I'll be raising it.",
    ],
    clumsy: [
      "We've met five times. I sent a summary after each one.",
      "That's a question for a first meeting. This is our sixth. I'll make a note.",
      "I see. I'll put that under 'concerns', next to your gutter.",
      "It was on the agenda I posted through your door. Item one.",
    ],
    spelling: ["The normal way.", "The normal way. I've had it checked.", "As previously stated. The normal way."],
    chat: [
      "Very well, thank you. I had a biscuit at four. I announced it.",
      "The cat's review went badly. We've agreed some goals around the curtains.",
      "I had a weekend. It ran over slightly, so I've shortened the next one.",
      "Your hallway's gone up to a six. Don't look pleased, it's out of ten.",
      "I did relax once. It was in the diary as 'other'.",
    ],
    rude: ["I'll let you take that back before I write it down.", "Noted. In pen."],
    nonsense: ["I'm going to minute that as 'a noise'.", "Could you send me that in writing? I'd like to frown at it properly."],
    right: ["{name}. Yes. Pronounced correctly, and with eye contact. Your hallway is now a seven.", "Correct. {name}. I'd prepared for a much worse evening."],
    caught: ["You don't know my name, do you? Five meetings. I have the minutes with me.", "One moment. You don't know my name, do you? I'll be updating the quiche form."],
    again: ["As stated, {name}. I don't usually offer a second reading."],
  },
};
