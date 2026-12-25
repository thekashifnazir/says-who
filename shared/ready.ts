import type { PersonId } from "./game.ts";

/**
 * Lines written by hand. The AI writes its own slips and hints, to fit the exact question, and sees two of these for the style.
 * They stand in when it's slow or off, and `any` and `hint` fit whatever was asked.
 * nudge: the neighbour's free first go. clumsy, then wary: plain questions. near: a trick that wasn't quite good enough.
 * same: a trick they've already used. told: a hint they've already had. miss: a wrong guess the neighbour doesn't mind. news: you've picked up on his story.
 */

export const TRICKS = ["label", "phone", "call", "mug", "tag", "form", "email", "nickname", "others", "card", "song", "namesake", "order", "story", "other"] as const;
export type Trick = (typeof TRICKS)[number];
/** beats is syllables, last is the last letter. */
export const CLUES = ["letter", "count", "beats", "last", "rhyme", "vowels"] as const;
export type Clue = (typeof CLUES)[number];
/** The ones people try most, so they've got the most lines. */
export const COMMON_TRICKS = ["label", "phone", "call", "mug", "tag", "form"] as const;
export type CommonTrick = (typeof COMMON_TRICKS)[number];

export type Lines = {
  slip: Record<Exclude<Trick, "other">, string[]>;
  any: string[];
  /** For what people shout, when it isn't at a match. */
  shout: string[];
  clue: Record<CommonTrick, Record<Exclude<Clue, "vowels">, string[]>>;
  hint: Record<Clue, string[]>;
  worn: string[]; clumsy: string[]; wary: string[]; nudge: string[]; near: string[]; same: string[]; told: string[]; miss: string[]; news: string[]; spelling: string[]; chat: string[];
  rude: string[]; nonsense: string[]; right: string[]; caught: string[]; again: string[];
};

/** What to call each trick's prop: "We've done the parcel." */
export const PROP: Record<Trick, string> = {
  label: "parcel", phone: "phone", call: "shouting", mug: "mug", tag: "badge", form: "signing", email: "email", nickname: "nickname", others: "introduction",
  card: "card", song: "singing", namesake: "famous one", order: "order", story: "story", other: "question",
};

export const READY: Record<PersonId, Lines> = {
  neighbour: {
    slip: {
      label: [
        "It says 'To {name}, fragile'. I've never been so insulted.",
        "'{name}, leave behind the gnome.' So now the gnome's got all my post.",
        "It says {name}, in biro, then a little arrow. The arrow's pointing at number nine.",
        "{name}, first class. That's only the stamp, but I've taken it personally.",
        "It's just slippers. '{name}, size nine, urgent.' I was having a difficult week.",
        "'{name}, please sign.' I signed it 'thank you'. The courier looked at it for ages.",
      ],
      phone: [
        "Just put {name} Next Door. That's what the window cleaner's got.",
        "Put {name}, then a picture of a hedge. I'll know it's me.",
        "Save it under {name}. I ring at seven in the morning, so keep the volume down.",
        "The plumber's got me as '{name} Don't Answer'. I think it's a system.",
        "Put '{name} and Ladder'. We come as a pair.",
        "{name}, with a thumbs up. My phone did that once and I've never got it off.",
      ],
      call: [
        "'{name}, other way!' Every Sunday. I scored some lovely goals, just not for us.",
        "'Get off, {name}!' Usually when I was already off.",
        "'Pass it, {name}!' I did, once. It went in a pond.",
        "'{name}, that's the corner flag!' I'd been marking it all afternoon.",
        "'Wake up, {name}!' I was in goal. It gets very peaceful in goal.",
        "'{name}, you're offside!' It was half time. I was getting the oranges.",
      ],
      mug: [
        "It says 'World's Okayest {name}'. I bought it myself.",
        "'{name}'s. Hands off.' I live alone, but you can't be too careful.",
        "It used to say 'Best Neighbour'. Number nine crossed it out and put '{name}'.",
        "'Keep calm, it's only {name}.' The postman gave me that. He'd had a long year.",
        "It says {name}, in gold. I drink out of the other one, to keep it nice.",
        "'Property of {name}.' I retired with it up my jumper.",
      ],
      tag: [
        "'{name}, happy to help.' It's from a job I left in 1998.",
        "'{name}, Neighbourhood Watch.' I made it myself. I also swore myself in.",
        "It says 'Hello, I'm {name}'. I wear it in the garden, for the new pigeons.",
        "'{name}, Judge.' It was marrows. Nobody's spoken to me since.",
        "It says '{name}'s Office'. That's the shed. I take it very seriously.",
        "It's the bowls club. '{name}, Reserve.' Eleven years I've nearly played.",
      ],
      form: [
        "I just put {name}. Then it said 'occupation', and I put 'busy'.",
        "{name}, in capitals. It always wants capitals. I feel like I'm shouting.",
        "There you go. {name}, with a squiggle. The squiggle's new, I've been practising.",
        "I'll put {name}, and under 'reason for visit' I'll put 'passing'.",
        "I signed one about the bus stop. '{name}', nine times. I felt strongly.",
        "{name}, there. I never read the rest. That's how I got a timeshare in Rhyl.",
      ],
      email: ["It's {name}, then a seven. Six people got there before me.", "It's {name}, dot, next door. It made perfect sense at the time."],
      nickname: ["I never had one. I was always just {name}. I did ask.", "They called me Speedy for a day. Then they saw me run, and it was back to {name}."],
      others: ["Just say 'This is {name} from next door.' Then stand back, because I'll want a chat.", "I'd say 'my neighbour {name}', and then I'd leave a gap for applause."],
      card: ["Just 'From {name} next door'. I put 'love' once and nobody mentioned it.", "'Best wishes, {name}, and see you at the bins.' It's worked for years."],
      song: ["'Happy birthday, dear {name}.' I started it off myself, to get things going.", "They sang 'dear {name}' in three different keys. I joined in with a fourth."],
      namesake: ["There's a racehorse called {name}. It's never won. I still wave."],
      order: ["They write {name} on it, then shout it, and I say 'Present!' Every time.", "They put {name}, with a question mark. I don't know what they're unsure about."],
      story: ["I'd just call it '{name}'. Then 'Volume One', so people know there's more coming.", "'{name}: The Shed Years.' It's mostly about the shed."],
    },
    any: [
      "That'd be '{name}'. It's plain, but it's done me well.", "Oh, just '{name}'. Nobody's ever put much work into it.", "Just '{name}'. I did suggest something grander, but it didn't catch on.",
      "'{name}', same as ever. I like to keep things simple.",
    ],
    shout: [
      "Everybody just shouts '{name}!' and hopes.", "It's '{name}!', and then usually a sigh. I know that sigh's for me.", "'{name}!', nice and loud. Next door's dog comes as well.",
      "Just '{name}!', twice. I like to wait for the second one.",
    ],
    clue: {
      label: {
        letter: ["It just says {letter}. The courier gave up after that. It was raining.", "There's a big {letter}, and the rest's under the tape. They do love their tape."],
        count: ["There are {count} letters on it, and they've still spelt the road wrong."],
        beats: ["The courier shouts it from the gate. It's only {beats}, and he still runs out of breath."],
        last: ["The rain's had most of it. It ends with a {last}, if that helps."],
        rhyme: ["The courier reads it out like '{rhyme}'. It's a bit like that. I just sign."],
      },
      phone: {
        letter: ["Just put {letter}. That's what the milkman does.", "I'm only {letter} in the window cleaner's phone. He's a busy man."],
        count: ["It's {count} letters, if your phone charges by the letter. Mine might."],
        beats: ["Just say it to the phone. It's only {beats}. Mine rang the dentist."],
        last: ["My phone only shows the end of it. It ends with a {last}. I've sat on it."],
        rhyme: ["My phone hears it as '{rhyme}'. It's a bit like that. I've stopped arguing."],
      },
      call: {
        letter: ["They only ever got as far as '{letter}', and then the ball hit me.", "It was a long '{letter}', then a whistle. I never heard the rest."],
        count: ["The scoreboard had room for all {count} letters. It never needed it."],
        beats: ["It's {beats}, and they could make it last the whole length of the pitch."],
        last: ["I only ever heard the end. It ends with a {last}. I was facing the other way."],
        rhyme: ["From the far end it sounded like '{rhyme}'. It's a bit like that. I waved."],
      },
      mug: {
        letter: ["It's got a big {letter} on it. The rest came off in the dishwasher.", "Just a {letter}. The shop had run out of whole ones."],
        count: ["It's got all {count} letters on, right round to the handle. I turn it as I drink."],
        beats: ["It's only {beats}, but they've written it huge. I can read it from the shed."],
        last: ["The handle's in the way. You can just see it ends with a {last}."],
        rhyme: ["The lady in the shop wrote '{rhyme}'. It sounds a bit like that. I'd already paid."],
      },
      tag: {
        letter: ["It's only got {letter} on it. We shared badges, to save money.", "There was only room for {letter}. The rest of it was the logo."],
        count: ["They had to squeeze all {count} letters on. The last one's round the back."],
        beats: ["It's only {beats}, and people still read the badge twice."],
        last: ["The pin's gone through most of it. It ends with a {last}, though."],
        rhyme: ["The badge lady heard '{rhyme}'. It's a bit like that. I wore it all day."],
      },
      form: {
        letter: ["I only ever put {letter}. It saves ink.", "I'll just do a {letter}. The full one goes off the edge."],
        count: ["There's a little box for each one. I fill in {count} letters and feel I've achieved something."],
        beats: ["I say it as I write it. It's {beats}, so I'm never long."],
        last: ["It's all squiggle till the end. It ends with a {last}. That's my best bit."],
        rhyme: ["The man at the desk wrote '{rhyme}'. It sounds a bit like that, so I let it go."],
      },
    },
    hint: {
      letter: ["It starts with a {letter}, and that's usually as far as anybody gets.", "Mostly just the {letter}. Then they see me coming and save their breath.", "It begins with a {letter}. I'd tell you the rest, but I like a bit of mystery."],
      count: ["It's only {count} letters. I counted them once, waiting for a bus.", "It's {count} letters, and I've used every one of them."],
      beats: ["It's {beats}. I timed it once. I'd run out of vans to count.", "It's only {beats}, and people still get bored halfway."],
      last: ["It ends with a {last}. That's always the bit people swallow.", "I only ever hear the end of it. It ends with a {last}. My ears are saving themselves."],
      rhyme: ["Most people make it sound like '{rhyme}'. It's a bit like that. I just say yes.", "It comes out a bit like '{rhyme}'. It's near enough. I always turn round."],
      vowels: ["It's got {vowels} in it. I noticed that in the bath."],
    },
    worn: [
      "You're the second person to ask me that today. Is there a leaflet going round?", "Funny, you're the second person to ask me that today. I'm not usually this popular.",
      "Second person to ask me that today! The first one had a clipboard.",
    ],
    clumsy: [
      "Ha! Six years next door and you ask me that. You are funny.", "Same as it was yesterday. I did think about changing it.", "You'll be asking me where I live next.",
      "That's a bit direct, for a doorstep. I've only got my slippers on.",
    ],
    wary: ["Hang on. That's twice now. Is everything all right?", "You're being a bit odd about my name. Should I be worried?", "Now why would you need to ask me that?"],
    nudge: [
      "Ha! I'll let you off that one, just this once. It's on my parcel, if you're stuck.",
      "Six years, and you ask me that! First one's free. My mug knows the answer.",
      "I'll pretend I didn't hear that. Just this once, mind. Ask what they shout at me at football.",
      "I'll let you off, just this once. It's in the plumber's phone, if that helps.",
      "First one's free, but I'll start to wonder. It's on my old work badge, you know.",
    ],
    near: [
      "Ooh, nearly! You almost had something out of me there.", "Close! I'd opened my mouth and everything.", "So near. There was an answer to that, and I've just swallowed it.",
      "Not quite! That one bounced off the cardigan.",
    ],
    same: [
      "We've done the {prop}. It's told you all it knows.", "The {prop} again? You'll make it big-headed.", "You're very taken with that {prop}. Ask me about something else, I'm feeling left out.",
      "Let the {prop} have a rest. I've got plenty of other things.",
    ],
    told: ["You've had that one! It hasn't moved since.", "I've told you that bit already. I'd have to charge you for a second look.", "Same as when I told you before. You want to write these things down."],
    miss: ["Not that one! Good effort, though.", "Ooh, no. I'd have liked that one, mind.", "No, but you said it nicely.", "Not even close! I'm enjoying this."],
    news: [
      "Isn't it marvellous? I read it twice, and then I read it to the cone.", "I knew you'd like that one! Number nine just shut the window.", "Oh, you've made my week, asking about that. Nobody ever does.",
      "I could talk about that till bin day. You're good company, you are.",
    ],
    spelling: ["The normal way.", "Normally. There was a fancy version, but it was extra.", "Same as when you last asked. I haven't had it changed."],
    chat: [
      "Can't complain. I tried, but they'd stopped answering the phone.",
      "Very well, thanks. I've been in the shed since four. Nobody's noticed.",
      "I've put a scarf on my traffic cone. It's not cold. It just looked left out.",
      "Busy! I saw two vans today, and one of them I didn't recognise.",
      "Lovely, thanks. I bought a leaf blower. I haven't got any trees.",
      "I grew a marrow this year. It's bigger than I'd planned for.",
      "Not bad at all. I'm in my outdoor slippers, so it must be a good day.",
      "All quiet on the street. I checked both ends.",
      "My hedge was meant to be a swan. It's a kettle now, and I'm fine with it.",
      "Mustn't grumble. I've got a list, but I mustn't.",
    ],
    rude: ["Oh. Well, I'll take that home and think about it.", "That's a shame. I'd saved you a mince pie."],
    nonsense: ["I didn't catch a word of that, but I liked how you said it.", "You sound like my satnav on a roundabout."],
    right: ["{name}, that's me! It still gives me a little lift when somebody says it.", "Present! Nobody says {name} quite like you do."],
    caught: ["Hang on. You don't know my name, do you? Six years. I've watered your tomatoes.", "You don't know my name, do you? And I told you twice.", "Oh. You don't know my name, do you? I've lent you a ladder."],
    again: ["As I say, {name}. It hasn't changed since you asked.", "Still {name}! I'd have told you if I'd switched."],
  },
  gym: {
    slip: {
      label: [
        "It says {name}, mate. It's protein. It's always protein.",
        "'{name}, the gym.' I'm always there, mate. Saves time.",
        "'To {name}, heavy item.' I carried it in, mate. I carried the courier in too.",
        "It says {name}, mate, then 'this way up'. I'm never sure if that's for me.",
        "'{name}, leave with the vending machine.' We look out for each other, mate.",
        "It's socks, mate. '{name}, extra large.' I've got big ankles.",
      ],
      phone: [
        "Just put {name} Gym, mate. My bank thinks it's my surname.",
        "Put {name}, mate. And a little arm next to it, if you've got one.",
        "Save me as {name}, mate. If I ring and it's just breathing, I'm on the treadmill.",
        "Everyone's got me as '{name} Moving House', mate. I do love a sofa.",
        "Put {name}, mate. I only text thumbs up. My thumbs are too big for words.",
        "{name}, mate, then a chicken. That's my picture. It's a good one of the chicken.",
      ],
      call: [
        "'{name}, breathe!' Every time, mate. I always forget that bit.",
        "'One more, {name}!' It's never one more, mate.",
        "'{name}, that's the fire exit!' It was just the nearest door, mate.",
        "'Put it down, {name}!' It was the reception desk, mate. I thought it was a machine.",
        "'{name}, we're shut!' Every night, mate. I turn the lights off for them.",
        "'{name}, other leg!' That was yoga, mate. I'd got comfy on the first one.",
      ],
      mug: [
        "It says {name}, mate, so I pick up the right one. I still don't.",
        "'{name}'s Gains.' It's got soup in, mate.",
        "It says 'Strongest {name}', mate. There was only me in for it.",
        "{name}, in marker, mate. The smoothie place draws a little muscle next to it.",
        "'If lost, return to {name}.' That's just the shaker, mate. I've got one for me as well.",
        "It had {name} on, mate, and then I gripped it. It's two mugs now.",
      ],
      tag: [
        "'Hello, I'm {name}.' It's from a course, mate. I just never took it off.",
        "Locker says '{name}, do not feed', mate. That was the staff. They know me.",
        "It says {name}, mate. I put it on upside down, so I can read it.",
        "'{name}, Trainee.' Nine years, mate. I don't like to rush.",
        "I've got my own locker, mate. '{name}'s Chicken.' It's more of a fridge.",
        "My towel's got {name} sewn in, mate. It's got its own towel now.",
      ],
      form: [
        "I put {name}, mate. Then it said 'hobbies' and I ran out of room.",
        "Just {name}, mate. I pressed too hard and broke the pen.",
        "{name}, mate. Under 'emergency contact' I put the dog. He's very calm.",
        "I put '{name}, left-handed', mate. I'm not. My right arm was tired.",
        "I sign {name}, then I flex, mate. They say the flex isn't needed.",
        "There, mate. {name}. All in one go. I normally rest halfway.",
      ],
      email: ["It's {name}, then 'biceps', mate. I was going through a phase.", "{name}, underscore, legs, mate. Arms was taken."],
      nickname: ["They tried Big Man, mate, but there's loads of us. So I'm just {name}.", "Everyone calls me mate, mate. Only the dentist says {name}."],
      others: ["Just say 'This is {name}, he carries things.' That's all anyone needs, mate.", "Say '{name} from the gym', mate. Then I'll do a little lunge."],
      card: ["'Love from {name}', mate, and I draw a dumbbell. People think it's a cracker.", "I put 'Stay strong, {name}', mate. It was to a toddler."],
      song: ["'Happy birthday, dear {name}!' Then I blew the candles out from the door, mate. Good lungs.", "They got to 'dear {name}', mate, and I counted it as a rep."],
      namesake: ["There's a horse called {name}, mate. Lovely legs. I've got him as my wallpaper."],
      order: ["They shout '{name}, five eggs!' and I put my hand up, mate, like at school.", "'{name}, no bun, no salad, no plate.' That's how it comes, mate."],
      story: ["'{name}: The Early Reps.' It's mostly photos, mate.", "'{name}, One More Set.' It's a pop-up book, mate."],
    },
    any: [
      "That'd be '{name}', mate. I've not got a spare.", "Just '{name}', mate. I like to travel light.", "It's '{name}', mate. Always has been. I'm very loyal.", "'{name}', mate. That's the whole set.",
    ],
    shout: [
      "It's just '{name}!', mate. Every time. I still look round.", "Always '{name}!', mate. Short and loud, like a sprint.", "'{name}!' And then they point at what I've knocked over, mate.",
      "Just '{name}!', mate. Then they stand well back.",
    ],
    clue: {
      label: {
        letter: ["Just says {letter}, mate. The rest came off when I hugged it.", "There's a {letter} and a muddy thumb, mate. The thumb's mine."],
        count: ["It's {count} letters, mate, and they still took it to the swimming pool."],
        beats: ["Courier shouts it up the stairs, mate. It's {beats}. I'm down before he's done."],
        last: ["I've ripped the front off, mate. It ends with a {last}. I was excited."],
        rhyme: ["Courier says it like '{rhyme}', mate. It's a bit like that. I just open the door."],
      },
      phone: {
        letter: ["Put a big {letter}, mate. That's all my thumb can manage.", "I'm just {letter} in the group chat, mate. It's mostly pictures of eggs."],
        count: ["It's {count} letters, mate. I did a press-up for each one. Nearly got to the end."],
        beats: ["It's only {beats}, mate. I say it to my phone and it rings a pizza place."],
        last: ["My screen's cracked, mate. I can just see it ends with a {last}."],
        rhyme: ["My phone hears '{rhyme}', mate. It's a bit like that. It's trying its best."],
      },
      call: {
        letter: ["He gets as far as '{letter}', mate, and then I've dropped it.", "It's just '{letter}!' across the car park, mate. I come running. I love running."],
        count: ["It's {count} letters, mate. The cheerleaders had to borrow a man."],
        beats: ["It's {beats}, mate. I lift on the first bit."],
        last: ["I've got my headphones in, mate. I only catch the end. It ends with a {last}."],
        rhyme: ["Coach says it like '{rhyme}', mate. It's a bit like that. He's got a whistle in."],
      },
      mug: {
        letter: ["It's got {letter} on it, mate. I wore the rest off with my grip.", "Big {letter}, mate. The smoothie place likes to get on with it."],
        count: ["All {count} letters fit on it, mate, and there's still room for a chicken."],
        beats: ["They call it out when it's ready. It's {beats}, mate, and I still miss it."],
        last: ["My hand's round it, mate. You can just see it ends with a {last}."],
        rhyme: ["They wrote '{rhyme}' on it, mate. It sounds a bit like that. I still drank it."],
      },
      tag: {
        letter: ["It's just got {letter} on it, mate. I leaned on the rest.", "There's a {letter} on it, mate. The rest's behind my arm."],
        count: ["It's {count} letters, mate. They did it in tape. I helped with the tearing."],
        beats: ["It's {beats}, mate. I say it to the locker, but it still wants the key."],
        last: ["It's a bit bent, mate. That was me. You can see it ends with a {last}."],
        rhyme: ["It says '{rhyme}', mate. It's a bit like that. I didn't want a fuss."],
      },
      form: {
        letter: ["I only put a {letter}, mate. I'm saving my wrist.", "I do a massive {letter}, mate, and then there's no paper left."],
        count: ["It's {count} letters, mate. That's one good set."],
        beats: ["I say it while I write it, mate. It's {beats}. Then I have a rest."],
        last: ["I start at the back, mate, to surprise it. It ends with a {last}."],
        rhyme: ["Front desk typed '{rhyme}', mate. It's a bit like that. I've got the card and everything."],
      },
    },
    hint: {
      letter: ["Starts with a {letter}, mate. I'm usually moving by the time they get to the rest.", "It's a {letter}, mate, and then a lot of puffing.", "Begins with a {letter}, mate. That's my warm-up letter."],
      count: ["It's {count} letters, mate. I count them to get to sleep.", "It's {count} letters, mate. That's a light set."],
      beats: ["It's {beats}, mate. I clapped it out once, and someone joined in.", "It's only {beats}, mate. I can say it with a mouthful of chicken."],
      last: ["It ends with a {last}, mate. I always run out of breath before that bit.", "It ends with a {last}, mate. I like a strong finish."],
      rhyme: ["Comes out a bit like '{rhyme}', mate. I just go with it.", "Some people make it sound like '{rhyme}', mate. It's a bit like that. I still wave."],
      vowels: ["It's got {vowels} in it, mate. I had to ask what they were."],
    },
    worn: ["You're the second person to ask me that today, mate. Is it a class?", "Second person to ask me that today, mate. I should start charging.", "You're the second one today, mate. Did you two come together?"],
    clumsy: ["It's me, mate! From the bench! You've dropped a bar on me.", "Good one, mate. You nearly made me laugh and I'm resting my abs.", "That's a deep question, mate. I only came to say hello.", "Same as it was on Tuesday, mate."],
    wary: ["Hang on, mate. Why do you keep asking me that?", "You've gone a bit funny, mate. You do know who I am?", "That's twice, mate. I'm not quick, but I can count to two."],
    nudge: [],
    near: ["Nearly, mate! Good form. Bit more weight on it next time.", "Close, mate. I felt something twitch, but it was my leg.", "Ooh, you nearly had me, mate. Go again.", "That was half a rep, mate. It doesn't count."],
    same: [
      "Same machine twice, mate? You've got to mix it up.", "We've done the {prop}, mate. Let it rest. That's when it grows.", "Not the {prop} again, mate. You'll only get big on one side.",
      "The {prop}'s tired, mate. Try me on something else.",
    ],
    told: ["You've had that one, mate. No doubling up.", "Already done that bit, mate. You've got to count your reps.", "I told you that one, mate. I'd not normally remember either."],
    miss: [],
    news: [
      "I know, mate! I read it out to the whole sauna.", "You saw that too, mate? We've got so much in common.", "That's made my day, mate. I've told the dog and everything.", "Best thing I've read all week, mate. I did an extra set about it.",
    ],
    spelling: ["The normal way, mate.", "Normally, mate. Left to right.", "Same as before, mate. I've not touched it."],
    chat: [
      "Good, mate. Did legs yesterday, so I came up your path backwards.",
      "Can't complain, mate. Had chicken. Going home for chicken.",
      "Living the dream, mate. I high-fived an automatic door this morning.",
      "Busy, mate. I went to yoga and fell asleep. They said I was the best there.",
      "Good, mate. My dog did more steps than me today. We're not talking.",
      "Not bad, mate. I got all the shopping in with one trip. It wasn't my shopping.",
      "Alright, mate. I've only got one dumbbell at home, so I'm bigger on the left.",
      "Really good, mate. I'm one stamp off a free smoothie.",
      "Bit tired, mate. I sat down to rest and it turned out to be a bike.",
      "Yeah, good, mate. I did ten minutes in the sauna. I'd left my coat on.",
    ],
    rude: ["Harsh, mate. I'm mostly water and feelings.", "That one hurt, mate. And I've dropped a kettlebell on my foot."],
    nonsense: ["Didn't get any of that, mate, but I'm nodding.", "Is that Pilates, mate?"],
    right: ["Mate! You said {name}! Nobody says {name}! They all just say mate.", "That's me, mate! {name}! I've gone all goosebumps."],
    caught: [
      "Hang on, mate. You don't know my name, do you? You've held my ankles, mate.", "You don't know my name, do you, mate? Two years. I spotted you on the bench.",
      "You don't know my name, do you, mate? It's alright. I'll just go and lift something.",
    ],
    again: ["Still {name}, mate. I checked this morning.", "{name}, mate. Same one as before."],
  },
  boss: {
    slip: {
      label: [
        "It says {name}, and 'signature required'. I do enjoy that part.",
        "'{name}, by hand.' I don't care for letterboxes.",
        "'{name}, urgent.' It was a ruler. I'd been estimating all week.",
        "It says {name}. I post them to myself, so I know it's been done properly.",
        "'To {name}, with apologies.' The stationery people know what they did.",
        "{name}, second class. I've rung them about the wording.",
      ],
      phone: [
        "{name}, then 'Work'. I shan't be ringing socially.",
        "Put {name}. Your partner has me under 'Answer This'.",
        "I'm {name}. No picture, please. I've seen what people choose.",
        "Save it as {name}. I ring once. I consider that plenty.",
        "{name}, under 'Favourites'. I'll check.",
        "Most people have '{name}, Sit Up Straight'. I can hear slouching.",
      ],
      call: [
        "'{name}, it's only rounders.' It was not only rounders.",
        "'{name}, the building's closing.' Most evenings. I wave.",
        "'{name}, put the cone down.' I was improving the car park.",
        "'Let someone else win, {name}.' It was musical chairs. I'd brought my own chair.",
        "They announced '{name} to the front desk'. I was already there, tidying it.",
        "'{name}, it's a sponsored walk.' I'd finished, and gone round again.",
      ],
      mug: [
        "It says {name}, and underneath, 'Ask me anything'. Nobody has.",
        "'{name}'s. Not yours.' It has never once gone missing.",
        "'{name}, Employee of the Month.' I was on the panel. It was unanimous.",
        "It says {name}. The other side says 'Noted'. I turn it round in meetings.",
        "'Thank you, {name}.' It's from the team. I corrected the comma.",
        "Mine says {name}. The one for guests says 'Briefly'.",
      ],
      tag: [
        "'{name}, Visitor.' I've worked there nineteen years.",
        "It says {name}. I polish it on Sundays. It's practically a holiday.",
        "'{name}, Fire Warden.' I've held four drills this week. Nobody's dared ask why.",
        "My door says {name}, then 'Knock', then 'Why?'",
        "It reads '{name}, Head of'. They never finished it, and I've never let on.",
        "My locker says {name}. It holds an umbrella, and a sterner umbrella.",
      ],
      form: [
        "{name}, in capitals, inside the box. It isn't difficult, and yet.",
        "I put {name}. Under 'any other comments' I used the back.",
        "There. {name}. Dated, timed, and I've straightened your doormat.",
        "I've signed it {name}. I also corrected page two.",
        "{name}. My signature's very clear. It won an argument once.",
        "I'll write {name}, and the time I arrived. It was early, so do keep that.",
      ],
      email: ["{name}, at the company. I reply in four minutes. I expect three.", "It's {name}, all lower case. It's the only time I allow it."],
      nickname: ["There was never a nickname. It was {name}, or it was silence.", "Somebody tried shortening it once. It's {name}. He's in another building now."],
      others: ["'This is {name}' will do. Please don't add 'she's nice really'.", "Say '{name}', then pause. People like a moment to straighten up."],
      card: ["'Regards, {name}.' At Christmas I stretch to 'Warm regards'.", "I put 'Yours, {name}'. I don't mean it, but it's the correct form."],
      song: ["'Happy birthday, dear {name}.' Slightly flat. I let it go. I've mentioned it twice since.", "They sang 'dear {name}' and I conducted. Somebody had to."],
      namesake: ["There was a storm called {name}. Eighty miles an hour, and on time."],
      order: ["They write {name} on the cup, spelt correctly. They only got it wrong once.", "'{name}, one hot water, no fuss.' I've asked them to say it more quietly."],
      story: ["'{name}: Any Other Business.' It's short. I asked myself to be brief.", "'{name}, Volume One: The Agenda.' The rest is appendices."],
    },
    any: [
      "Simply '{name}'. Nobody has ever needed to add to it.", "That would be '{name}'. I see no reason to decorate it.", "Just '{name}'. Anything longer and I'd want it in writing.", "'{name}', of course. I chose the font myself.",
    ],
    shout: [
      "It's always '{name}!', and then a pause, while people stand up straight.", "'{name}!', once, clearly. I don't answer to repeats.", "'{name}!', but quietly. Nobody has ever quite shouted it.", "Only '{name}!' They tend to stop there and reconsider.",
    ],
    clue: {
      label: {
        letter: ["It simply says {letter}. The post room knows.", "There's a {letter} on it. The rest was considered excessive."],
        count: ["It has {count} letters. I measured the label myself."],
        beats: ["The post room say it out loud, for practice. It's {beats}. They've improved."],
        last: ["The stamp's covering it. It ends with a {last}, and I've written to them."],
        rhyme: ["The post room once wrote '{rhyme}'. It's a little like that. We had a talk."],
      },
      phone: {
        letter: ["Just {letter}. Your partner's phone seems to shake when it comes up.", "Put {letter}. Anything longer looks like a friendship."],
        count: ["It has {count} letters. Do use them all. I've seen how people text."],
        beats: ["It's {beats}. My telephone manages it, and that's got a cord."],
        last: ["Your screen will cut it short. It ends with a {last}. I don't care to be trimmed."],
        rhyme: ["The taxi firm heard '{rhyme}'. It's a little like that. I still tipped."],
      },
      call: {
        letter: ["They got as far as '{letter}', and I was already standing behind them.", "A firm '{letter}', and then silence. People tend to sit down."],
        count: ["All {count} letters, up on the scoreboard. I'd checked the bulbs."],
        beats: ["It's {beats}. They tend to whisper it, and then everybody's tidying."],
        last: ["I only caught the end. It ends with a {last}. They were running."],
        rhyme: ["The tannoy made it sound like '{rhyme}'. It's a little like that. I had the tannoy replaced."],
      },
      mug: {
        letter: ["It has a {letter} on it. Everybody else's has a kitten.", "Just {letter}. I don't explain myself to crockery."],
        count: ["There are {count} letters on it, evenly spaced. I took a ruler to the shop."],
        beats: ["It's {beats}. They say it quietly, put the tea down and leave."],
        last: ["The handle hides most of it. It ends with a {last}. I face it outwards."],
        rhyme: ["They printed '{rhyme}' the first time. It's a little like that. I kept it as evidence."],
      },
      tag: {
        letter: ["It says {letter}. If you need the rest, you're in the wrong meeting.", "It has a {letter} on it. People seem to find that enough."],
        count: ["There are {count} letters on it. I asked for even spacing."],
        beats: ["It's {beats}. The lift announces it when I get in. I arranged that."],
        last: ["My lanyard twists. You'd only see that it ends with a {last}."],
        rhyme: ["The first one said '{rhyme}'. It's a little like that. I wore it all day, in silence."],
      },
      form: {
        letter: ["I just initial things. {letter}. The rest is on a need-to-know basis.", "Just {letter}. I find a full signature encourages people."],
        count: ["I use {count} letters and the box has room for twenty. I've asked them why."],
        beats: ["It's {beats}. I say it as I sign, for the witnesses."],
        last: ["My pen ran dry at the start. It ends with a {last}, beautifully."],
        rhyme: ["The clerk wrote '{rhyme}'. It's a little like that. He writes more slowly now."],
      },
    },
    hint: {
      letter: ["It begins with {letter}. I'll leave the rest as an exercise.", "They start with {letter}, and I'm usually in the room by then.", "{letter}, and then I raise an eyebrow, and they stop."],
      count: ["It has {count} letters. I'd have expected you to count them by now.", "There are {count} letters. I don't use them all with just anybody."],
      beats: ["It's {beats}. I've timed people who make it longer.", "It takes {beats}, and I expect all of it."],
      last: ["It ends with a {last}. I like a firm finish.", "It ends with a {last}. People trail off before that, and I notice."],
      rhyme: ["People make it sound like '{rhyme}'. It's a little like that. I correct them once.", "It's been misheard as '{rhyme}'. It's a little like that. I've sent a correction."],
      vowels: ["It has {vowels}. I'd have settled for fewer."],
    },
    worn: ["You're the second person to ask me that today. I've started a tally.", "Interesting. You're the second person to ask me that today. I'll find out why.", "You're the second today. Somebody's been talking, and I'll find out who."],
    clumsy: ["We've met five times. I sent a summary after each one.", "That's a question for a first meeting. This is our sixth.", "I'll pretend I didn't hear that. I did, though. I've written it down.", "I see. You were doing so well."],
    wary: ["That's the second time. I do keep count.", "You're avoiding something. I interview people for a living.", "I'm going to ask you one question in a moment. Do prepare."],
    nudge: [],
    near: ["Close. I'd give that a six.", "Nearly. I could see what you were doing, which was the trouble.", "A reasonable attempt. I've marked it 'almost'.", "Almost. You rushed the middle."],
    same: [
      "We've covered the {prop}. Do keep up with your own questions.", "The {prop} again. I'd expected a second idea.", "That item's closed. The {prop} has nothing to add.", "You've had your answer on the {prop}. Move along to the next one.",
    ],
    told: ["I've already told you that. It was very clear at the time.", "That was covered. I shan't be reading it out again.", "Asked and answered. Do take notes."],
    miss: [],
    news: [
      "Quite. I've waited all day for somebody to raise that.", "You follow the news. I'm moving your hallway up a mark.", "I enjoyed that one. I smiled. There were witnesses.", "Exactly. I cut it out and filed it under 'pleasant'.",
    ],
    spelling: ["The normal way.", "Normally. I've had it checked.", "As previously stated."],
    chat: [
      "Very well, thank you. I had a biscuit at four. Just the one.",
      "I had a weekend. It ran over slightly, so I've shortened the next one.",
      "Your hallway's gone up to a six. Don't look so pleased, it's out of ten.",
      "I did relax once. I didn't see what the fuss was about.",
      "The cat had her annual review. We've agreed some goals around the curtains.",
      "I went to a barbecue. I took the minutes, since nobody else had.",
      "Perfectly well. I've ironed my gardening gloves, so that's Sunday done.",
      "I came second in a sandcastle contest. I've asked to see the scoring.",
      "Busy. The Secret Santa spreadsheet now has nine tabs.",
      "I'm on holiday, technically. I've told everybody how to reach me.",
    ],
    rude: ["I'll let you take that back before I write it down.", "Noted. In pen."],
    nonsense: ["I'm going to minute that as 'a noise'.", "Could you send me that in writing? I'd like to frown at it properly."],
    right: ["{name}. Yes. Correct, and with eye contact. Well done.", "Correct. {name}. I'd prepared for a much worse evening."],
    caught: [
      "You don't know my name, do you? Five meetings. I have the minutes with me.", "One moment. You don't know my name, do you? I'll be telling my cat about this.",
      "You don't know my name, do you? I did wonder. I've had it down as likely.",
    ],
    again: ["As stated, {name}. I don't usually offer a second reading.", "{name}. That's now in the record twice."],
  },
};
