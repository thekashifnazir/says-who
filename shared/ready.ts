import type { PersonId } from "./game.ts";
import type { Cagey } from "./suggested.ts";

/**
 * Lines written by hand. The AI writes its own slips and hints, to fit the exact question, and sees two of these for the style.
 * They stand in when it's slow or off. `any` fits whatever was asked, and `hint` answers "what letter does it start with?".
 * nudge: the neighbour's free first go. clumsy, then wary: plain questions. near: a trick that wasn't quite good enough.
 * same: a trick they've already used. told: a hint they've already had. miss: a wrong guess they don't mind. news: you've picked up on his story.
 */

export const TRICKS = ["label", "phone", "call", "mug", "tag", "form", "email", "nickname", "others", "card", "song", "namesake", "order", "story", "other"] as const;
export type Trick = (typeof TRICKS)[number];
/** start is the first two or three letters, beats is syllables, last is the last letter. */
export const CLUES = ["letter", "start", "count", "beats", "last", "rhyme", "vowels"] as const;
export type Clue = (typeof CLUES)[number];
/** The ones people try most, so they've got the most lines. */
export const COMMON_TRICKS = ["label", "phone", "call", "mug", "tag", "form"] as const;
/**
 * What they want you to do: read something out, sign it, say it out loud, spell it, tell them what to put,
 * tell them how to introduce you, or tell them what other people call out. Each lets a different clue out naturally.
 */
export const FORMS = ["read", "sign", "say", "spell", "put", "introduce", "others"] as const;
export type Form = (typeof FORMS)[number];

export type Lines = {
  slip: Record<Exclude<Trick, "other">, string[]>;
  /** For saying it out loud, and spelling it. {spelt} is K, E, I, T, H. */
  say: string[];
  spell: string[];
  any: string[];
  /** For what people shout, when it isn't at a match. */
  shout: string[];
  clue: Record<Form, Partial<Record<Clue, string[]>>>;
  hint: Record<Exclude<Clue, "start">, string[]>;
  /** Said after any clue. Each has to make sense whatever was asked. */
  after: Record<"letter" | "count" | "rhyme" | "last", string[]>;
  /** How they usually sign things, when there's nothing to sign just now. */
  habit: Record<"letter" | "last" | "count", string>;
  /** "If you had your own shop, what would it be called?" */
  brand: { slip: string } & Record<"letter" | "rhyme" | "count", string>;
  /** "What's the C short for?" The first time, that's a fair question. */
  rest: Record<"rhyme" | "last", string>;
  /** Asking for the rest of it again. */
  more: string[];
  /** They've gone on a bit, and there was no question in it. */
  ramble: string[];
  /** Wrong guesses once there's a clue out. `no` is for one name, two, or more. `tease` is for ignoring the clue. */
  guess: { no: string[][]; help: Record<"letter" | "start" | "count" | "last" | "rhyme", string>; tease: string[]; many: string[] };
  /** "Is it a long one or a short one?" */
  size: string;
  /** Not today. There's a question that does work on the end. */
  cagey: Record<Cagey, string>;
  /** Points them at something that does work. */
  tip: string[];
  /** "How's it spelt?" on its own only gets a joke, so say what would work. */
  reason: string;
  /** When they ask what rhymes, and nothing does, or they've had it already. */
  noRhyme: string; rhymeAgain: string;
  /** A clever question with a relative in it. The answer's only ever about himself. */
  kinClue: Record<"letter" | "count" | "last" | "rhyme" | "vowels", string>;
  /** For when the AI's no use: any question at all, anything they've said, and anybody's family. */
  ask: string[]; nod: string[]; kin: string[];
  /** The name's out, and they're still asking about it. */
  enough: string[];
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
        "It says {name}, in biro. Somebody's pressed very hard.",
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
        "It says '{name}, Champion'. I don't say what of. People can wonder.",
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
      card: ["Just 'From {name} next door'. I put 'love' once and nobody mentioned it.", "'Best wishes, {name}, and see you at the bins.' That's all I ever write."],
      song: ["'Happy birthday, dear {name}.' I started it off myself, to get things going.", "They sang 'dear {name}' in three different keys. I joined in with a fourth."],
      namesake: [
        "There's a racehorse called {name}. I've written to them twice.",
        "There's a racehorse called {name}. I still wave.",
        "There's a racehorse called {name}. We've never met, but I feel we'd get on.",
        "There's a canal boat called {name}. I've written to them twice.",
        "There's a canal boat called {name}. I still wave.",
        "There's a canal boat called {name}. We've never met, but I feel we'd get on.",
        "There was a goat called {name}, at the farm park. I've written to them twice.",
        "There was a goat called {name}, at the farm park. I still wave.",
        "There was a goat called {name}, at the farm park. We've never met, but I feel we'd get on.",
        "There's a lollipop man called {name} two towns over. I've written to them twice.",
        "There's a lollipop man called {name} two towns over. I still wave.",
        "There's a lollipop man called {name} two towns over. We've never met, but I feel we'd get on.",
      ],
      order: ["They write {name} on it, then shout it, and I say 'Present!' Every time.", "'{name}, with sprinkles.' On a tea. I like to be asked about it."],
      story: ["I'd just call it '{name}'. Then 'Volume One', so people know there's more coming.", "'{name}: The Shed Years.' It's mostly about the shed."],
    },
    say: ["It's {name}! There, I've said it.", "{name}! There. They'll have heard that at number nine.", "It's {name}! Only me! I always say 'only me'. It saves worrying people."],
    spell: ["{name}. {spelt}. The normal way.", "{spelt}. {name}! It's all in there."],
    any: [
      "That'd be '{name}'. It's plain, but it's done me well.", "Oh, just '{name}'. Nobody's ever put much work into it.", "Just '{name}'. I did suggest something grander, but it didn't catch on.",
      "'{name}', same as ever. I like to keep things simple.",
    ],
    shout: [
      "Everybody just shouts '{name}!' and hopes.", "It's '{name}!', and then usually a sigh. I know that sigh's for me.", "'{name}!', nice and loud. Next door's dog comes as well.",
      "Just '{name}!', twice. I like to wait for the second one.",
    ],
    clue: {
      read: {
        letter: ["Just my initial, a big {letter}. It saves on ink.", "Only a {letter}. It's a good strong letter, mind.", "It just says {letter}. I think it's rather smart."],
        count: ["It's got my name on, in full. All {count} letters.", "That's my name, all {count} letters, done ever so neatly."],
        last: ["It's my name, nice and clear, and it ends with a {last}."],
      },
      sign: {
        letter: ["There you go. A big {letter} and a squiggle. I'm very proud of the squiggle.", "I'll just put a {letter}. My full one takes all afternoon."],
        count: ["There. My whole name, all {count} letters, and I stayed inside the line."],
        last: ["There you go. It's mostly squiggle, but my name ends with a lovely neat {last}."],
      },
      say: {
        letter: ["It starts with {letter}. Sorry, hiccups. I get them when people are listening.", "It starts with {letter}. Oh, look, a van! Sorry, I've lost my thread."],
        rhyme: ["Sorry, mouthful of mince pie. My name sounds a bit like '{rhyme}'."],
      },
      spell: {
        letter: ["It starts with a big {letter}. After that I just follow my nose."],
        last: ["All the usual letters, in the usual order. My name ends with a {last}."],
        count: ["Just the normal way. My name's {count} letters, so it won't take long."],
        vowels: ["The normal way. My name's got {vowels} in it. I'd start with those."],
      },
      put: {
        letter: ["Just put {letter}. That's what the milkman does.", "Put me under {letter}. I'll know it's me."],
        rhyme: ["Put my full name in. It sounds a bit like '{rhyme}', if that helps."],
        count: ["Put my full name in. It's only {count} letters, so it won't take long."],
      },
      introduce: {
        letter: ["Just say {letter}. It makes me sound like a spy."],
        rhyme: ["Give them my full name. It sounds a bit like '{rhyme}', if that helps."],
        count: ["Give them my full name. It's only {count} letters. Even I can manage it."],
      },
      others: {
        letter: ["Just my initial, {letter}. They like to save their breath.", "Only my initial, {letter}. I still turn round every time."],
        count: ["They use my full name. It's only {count} letters, so it's no trouble."],
        rhyme: ["They shout my name. It sounds a bit like '{rhyme}' when it's loud."],
        last: ["I only ever catch the end of my name. It ends with a {last}. My hearing's a bit slow."],
      },
    },
    hint: {
      letter: ["It starts with a {letter}. I've always thought that was a good strong start.", "It begins with a {letter}. I got it on a biscuit once."],
      count: ["My name's {count} letters long. I counted once, waiting for a bus."],
      rhyme: ["My name sounds a bit like '{rhyme}'. I've thought about writing a poem."],
      last: ["My name ends with a {last}. I'm told that's the best bit."],
      beats: ["My name's {beats}. I clapped it out once, and next door clapped back."],
      vowels: ["There are {vowels} in my name. I counted them on the bus."],
    },
    after: {
      letter: ["It's a good strong letter, mind.", "I've always been rather fond of it.", "It's done me very well over the years.", "Simple, but I like it.", "I don't like to make a fuss about it.", "It's easy to remember, that.", "It's never given me any trouble.", "I'm told it suits me.", "You can't go wrong with that.", "It's all I've ever needed.", "I've no complaints about it."],
      count: ["I counted them once, waiting for a bus.", "I've never felt I needed more.", "I use every one of them.", "It's a nice tidy length, I think.", "I think that's plenty for anybody.", "I like to get my money's worth.", "I wouldn't know what to do with any more.", "I've checked it twice."],
      rhyme: ["It's got a nice ring to it, I think.", "It's quite a cheerful sound.", "I've been meaning to write a poem.", "I've never found a use for that.", "I hadn't noticed till somebody told me.", "It's handy for limericks."],
      last: ["I like the way it finishes.", "That's always been my favourite bit.", "It rounds it off nicely.", "I always slow down for that bit.", "It stops very neatly, I think.", "People do tend to rush it."],
    },
    habit: { letter: "I always put a big {letter} and a squiggle. I'm very proud of the squiggle.", last: "It's mostly squiggle, but my name always ends with a lovely neat {last}.", count: "I put my whole name, all {count} letters. I like people to get their money's worth." },
    brand: {"letter": "I'd just call it {letter}. It'd look very smart on the front.", "rhyme": "I'd name it after me. It sounds a bit like '{rhyme}', so people would remember it.", "count": "I'd name it after me. That's only {count} letters, so it'd be cheap to paint.", "slip": "I'd call it '{name}'. Then I'd stand outside and point at it."},
    rest: { rhyme: "That'd be telling! It sounds a bit like '{rhyme}', though, if that's any help.", last: "That'd be telling! It ends with a {last}, though. I'll give you that for nothing." },
    more: ["You'd like the rest, wouldn't you? Try me another way.", "That's all you're getting out of that one. Ask me about something else.", "Ooh, you nearly had the whole thing then. Come at it from the side."],
    ramble: ["You do go on. I like that. Most people only give me the weather.", "I got lost somewhere in the middle there, but I enjoyed the walk.", "That was a lot. Do you want to come round again and pick your favourite bit?", "I followed most of that. Was there a question in it?"],
    cagey: {"introduce": "Oh, don't introduce me. I like to make an entrance.", "sign": "I'm not signing anything today. I've got butter on my hands.", "order": "I'm not discussing my order. It's complicated.", "email": "Not my email. I've forgotten the password and we're not speaking.", "nickname": "I'd rather not go into school. There was an incident with a recorder.", "song": "No singing today. Number nine's complained.", "home": "I'm not telling you what they shout at home. It's mostly about my slippers.", "spell": "I don't do spelling after four o'clock."},
    tip: ["Ask me {tip}.", "Try asking me {tip}.", "You could ask me {tip}."],
    reason: "If it's for a card or something, do say.",
    noRhyme: "I can't think of a thing that rhymes with it. I've tried, in the bath.",
    rhymeAgain: "It still sounds a bit like '{rhyme}'. I've not found a better one.",
    kinClue: {"letter": "Anything meant for me just gets a big {letter}. It's worked so far.", "count": "I only answer to my full name, all {count} letters. I like the exercise.", "last": "I only ever hear the end of my name. It ends with a {last}.", "rhyme": "I listen out for my name. It sounds a bit like '{rhyme}'.", "vowels": "I just listen for my name. It's got {vowels} in it, and I wait for them all."},
    enough: ["You've got my name, you don't need the set.", "You've already had my name. Were you hoping for a spare?", "That's two goes at my name. I've only got the one.", "You know my name now. I'm all out of clues.", "I've told you my name. What are you doing, collecting them?", "You've had my name once tonight. It doesn't get any longer.", "My name again? Anybody would think you'd lost the first one.", "You've got it already! I can't make it any more my name than it is."],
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
      "Six years, and you ask me that! First one's free. It's written on my parcel, look.",
      "I'll pretend I didn't hear that. Just this once, mind. Ask what they shout at me at football.",
      "I'll let you off, just this once. Ask me what it says on my mug.",
      "First one's free, but I'll start to wonder. Have a look at my old work badge.",
    ],
    near: [
      "Ooh, nearly! You almost had something out of me there.", "Close! I'd opened my mouth and everything.", "So near. There was an answer to that, and I've just swallowed it.",
      "Not quite! That one bounced off the cardigan.",
    ],
    same: ["We've done the {prop}. It's told you all it knows.", "The {prop} again? You'll make it big-headed.", "You asked me that a minute ago. I've not had time to change it.", "You're very taken with that {prop}. I'm starting to feel left out.", "Same question, same answer. I'm very reliable like that.", "You've asked about the {prop} already. Do you want to buy it?"],
    told: ["You've had that one! It hasn't moved since.", "I've told you that bit already. I'd have to charge you for a second look.", "Same as when I told you before. You want to write these things down."],
    miss: ["Not that one! Good effort, though.", "Ooh, no. I'd have liked that one, mind.", "No, but you said it nicely.", "Not even close! I'm enjoying this."],
    news: ["I've thought about it most of the day. I've got no further.", "I'll be telling number nine about it, whether they like it or not.", "I've got more to say on that, but I'd need a chair."],
    ask: ["I'd have to think about that. I do my best thinking in the shed.", "Do you know, nobody's ever asked me that. I'm rather flattered.", "That's a good one. I'll sleep on it and pop a note through the door."],
    nod: ["I'll have to tell number nine that. They'll be livid.", "Well, I'm glad somebody's said it.", "I know just what you mean. I'm nodding, look."],
    kin: ["You're kind to ask. I'd sooner hear about you. Actually, I'd sooner tell you about my hedge.", "That's a nice thing to ask. I'm much better on hedges, though.", "Bless you for asking. I'll swap you that for some news about bins.", "Oh, you're thoughtful. I'd only go on, so ask me about the shed instead.", "What a kind question. I'm saving my best material, and it's mostly gnomes.", "You do ask nice things. Let's stick to what I know, which is ladders.", "Thank you for asking. I'd rather talk about my slippers, if it's all the same.", "You're a good neighbour, asking that. Now ask me something about guttering."],
    guess: { no: [["No, not that one.", "Ooh, no. Nice try, though."], ["Neither, I'm afraid.", "Not either of those, no."], ["None of those, I'm afraid.", "That's a good long list, but no."]], help: {letter: "It starts with a {letter}, if that helps.", start: "It starts with {start}, if that helps.", "count": "It's got {count} letters, if that helps.", "last": "It ends with a {last}, if that helps.", "rhyme": "It sounds a bit like '{rhyme}', if that helps."}, tease: ["That doesn't even start with the right letter! Were you listening?", "You've picked the wrong letter altogether. I did tell you.", "Have another look at what I told you. You're in the wrong bit of the alphabet."], many: ["One at a time! It's not a raffle. Which one are you going for?", "Steady on, that's half the phone book. Pick one."] },
    size: "It's {count} letters. I've always thought of that as medium.",
    spelling: ["The normal way.", "Normally. There was a fancy version, but it was extra.", "Same as when you last asked. I haven't had it changed."],
    chat: [
      "Can't complain. I tried, but the form was four pages long.",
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
    right: ["That's me! {name}. It still gives me a little lift when somebody says it.", "Yes! {name}. I knew you'd get there. Well, I hoped.", "{name}, that's the one! I'm ever so pleased."],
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
        "I put {name}, mate, and then I kept going. I'd got into a rhythm.",
        "I sign {name}, then I flex, mate. They say the flex isn't needed.",
        "There, mate. {name}. All in one go. I normally rest halfway.",
      ],
      email: ["It's {name}, then 'biceps', mate. I was going through a phase.", "{name}, underscore, legs, mate. Arms was taken."],
      nickname: ["They tried Big Man, mate, but there's loads of us. So I'm just {name}.", "Everyone calls me mate, mate. Only the dentist says {name}."],
      others: ["Just say 'This is {name}, he carries things.' That's all anyone needs, mate.", "Say '{name} from the gym', mate. Then I'll do a little lunge."],
      card: ["'Love from {name}', mate, and I draw a dumbbell. People think it's a cracker.", "I put 'Stay strong, {name}', mate. It was to a toddler."],
      song: ["'Happy birthday, dear {name}!' Then I blew the candles out from the door, mate. Good lungs.", "They got to 'dear {name}', mate, and I counted it as a rep."],
      namesake: [
        "There's a horse called {name}, mate. Very strong. I've got it as my wallpaper.",
        "There's a horse called {name}, mate. I went to see it on my day off.",
        "There's a horse called {name}, mate. I like to think we'd train together.",
        "There's a crane called {name}, mate, down at the docks. Very strong. I've got it as my wallpaper.",
        "There's a crane called {name}, mate, down at the docks. I went to see it on my day off.",
        "There's a crane called {name}, mate, down at the docks. I like to think we'd train together.",
        "There's a bull called {name}, mate, up at the farm. Very strong. I've got it as my wallpaper.",
        "There's a bull called {name}, mate, up at the farm. I went to see it on my day off.",
        "There's a bull called {name}, mate, up at the farm. I like to think we'd train together.",
        "There's a tug boat called {name}, mate. Very strong. I've got it as my wallpaper.",
        "There's a tug boat called {name}, mate. I went to see it on my day off.",
        "There's a tug boat called {name}, mate. I like to think we'd train together.",
      ],
      order: ["They shout '{name}, five eggs!' and I put my hand up, mate, like at school.", "'{name}, no bun, no salad, no plate.' That's how it comes, mate."],
      story: ["'{name}: The Early Reps.' It's mostly photos, mate.", "'{name}, One More Set.' It's a pop-up book, mate."],
    },
    say: ["{name}, mate! Sorry, that came out like a warm-up.", "It's {name}, mate! I think I've set a car alarm off.", "{name}! There you go, mate. Loud enough?"],
    spell: ["{name}, mate. {spelt}. The normal way.", "{spelt}. {name}, mate! I need a sit down now."],
    any: [
      "That'd be '{name}', mate. Plain and simple.", "Just '{name}', mate. I like to travel light.", "It's '{name}', mate. Nice and easy.", "'{name}', mate. That's the whole set.",
    ],
    shout: [
      "It's just '{name}!', mate. Every time. I still look round.", "Always '{name}!', mate. Short and loud, like a sprint.", "'{name}!' And then they point at what I've knocked over, mate.",
      "Just '{name}!', mate. Then they stand well back.",
    ],
    clue: {
      read: {
        letter: ["Just my initial, mate. Big {letter}. It does the job.", "It's got a {letter} on it, mate. Short, but strong.", "Only a {letter}, mate. It's a good solid letter, though."],
        count: ["It's got my name on in full, mate. All {count} letters.", "That's my name, mate, all {count} letters. One good set."],
        last: ["It's my name, mate, and it ends with a {last}."],
      },
      sign: {
        letter: ["There, mate. A big {letter}. I'm saving my wrist for Thursday.", "I'll just do a {letter}, mate. I put my whole back into it."],
        count: ["There, mate. My whole name, all {count} letters, and I only rested once."],
        last: ["There, mate. That's my name, and it ends with a {last}."],
      },
      say: {
        letter: ["It starts with {letter}, mate. Sorry, I forgot to breathe.", "It starts with {letter}. Hang on, mate, cramp. Give me a second."],
        rhyme: ["Sorry, mate, mouth full of chicken. My name sounds a bit like '{rhyme}' when I'm eating."],
      },
      spell: {
        letter: ["Starts with a big {letter}, mate. The rest just follows it in."],
        last: ["Normal letters, mate, nothing heavy. My name ends with a {last}."],
        count: ["The normal way, mate. My name's {count} letters. One quick set."],
        vowels: ["The normal way, mate. My name's got {vowels} in it. Start light."],
      },
      put: {
        letter: ["Just put {letter}, mate. I'll know it's me.", "Stick me under {letter}, mate. I'll know it's me."],
        rhyme: ["Put my full name in, mate. It sounds a bit like '{rhyme}', if that helps."],
        count: ["Put my full name in, mate. It's only {count} letters, so it won't take long."],
      },
      introduce: {
        letter: ["Just say {letter}, mate. They'll get the idea."],
        rhyme: ["Give them my full name, mate. It sounds a bit like '{rhyme}', if that helps."],
        count: ["Give them my full name, mate. It's only {count} letters, so no need to warm up."],
      },
      others: {
        letter: ["Just my initial, mate, {letter}. They're usually out of breath.", "Only my initial, mate. {letter}. It's quicker."],
        count: ["They use my full name, mate. It's only {count} letters, so it's quick."],
        rhyme: ["They shout my name, mate. It sounds a bit like '{rhyme}' when it's loud."],
        last: ["I'm usually out of breath, mate. I only catch the end of my name. It ends with a {last}."],
      },
    },
    hint: {
      letter: ["Starts with a {letter}, mate. Big strong letter, that.", "It's a {letter}, mate. I've got it on a towel."],
      count: ["My name's {count} letters, mate. That's a light set."],
      rhyme: ["My name sounds a bit like '{rhyme}', mate. That's how the dog learnt it."],
      last: ["My name ends with a {last}, mate. I like a strong finish."],
      beats: ["My name's {beats}, mate. I breathe out on the last one."],
      vowels: ["There are {vowels} in my name, mate. I had to ask which ones they were."],
    },
    after: {
      letter: ["It's a good solid letter.", "Best one in the alphabet, that.", "You can't go wrong with that.", "It does the job, mate.", "It's got good posture, mate.", "It's never let me down, mate.", "I like it, mate. Nice and strong.", "Can't go wrong with that, mate.", "It holds its shape, mate.", "Keeps it quick, mate."],
      count: ["That's a nice light set.", "I count them to get to sleep.", "No spare ones.", "I can say it in one breath.", "I can do that many press-ups, mate. Slowly.", "That's a warm-up, mate.", "I count them on the rower, mate.", "No wasted effort, mate."],
      rhyme: ["It's got a nice ring to it.", "I quite like it, to be honest.", "It's easy to shout, that.", "It's good to run to, mate.", "I hum it on the bike, mate.", "It works well as a grunt, mate."],
      last: ["I like a strong finish.", "That's my favourite bit.", "It's a good solid ending.", "Strong finish, mate.", "I always push through to the end, mate.", "That's the cool-down, mate."],
    },
    habit: { letter: "I always put a big {letter}, mate, and a drawing of an arm.", last: "It's mostly scribble, mate, but my name always ends with a big {last}.", count: "I put my whole name, mate, all {count} letters. Then I have a sit down." },
    brand: {"letter": "I'd just call it {letter}, mate. Big letter, big muscles.", "rhyme": "I'd name it after me, mate. It sounds a bit like '{rhyme}', so it'd sell.", "count": "I'd name it after me, mate. That's only {count} letters, so it'd fit on a vest.", "slip": "I'd call it '{name}', mate. I'd be first in the queue for it."},
    rest: { rhyme: "Can't give you the lot, mate. It sounds a bit like '{rhyme}', though.", last: "Can't give you the lot, mate. It ends with a {last}, though." },
    more: ["That's all that machine does, mate. Try another one.", "You want the whole thing, mate? You've got to work up to it.", "Can't give you the lot in one go, mate. You'll strain something."],
    ramble: ["That was a long set, mate. Get your breath back.", "Mate, I lost count in the middle of that. Go again, but shorter.", "That's a lot of words, mate. I only came with the one ear warmed up.", "Was there a question in that, mate? I was nodding for the exercise."],
    cagey: {"introduce": "Don't introduce me, mate. I like to be a surprise.", "sign": "Can't sign anything, mate. It's arm day.", "order": "I'm not talking about my order, mate. I'm trying to cut down.", "email": "Not my email, mate. It's got a word in it I regret.", "nickname": "Not school, mate. I was very small.", "song": "I'm not singing, mate. Last time a window went.", "home": "What they shout at home stays at home, mate.", "spell": "I don't do spelling, mate. It's a rest day."},
    tip: ["Ask me {tip}, mate.", "Try me on {tip}, mate.", "Go for {tip}, mate."],
    reason: "If it's for a list or something, mate, just say.",
    noRhyme: "Nothing rhymes with it, mate. I tried a whole treadmill's worth.",
    rhymeAgain: "Still sounds a bit like '{rhyme}', mate. That's the only one I've got.",
    kinClue: {"letter": "Anything for me just gets a big {letter}, mate. Saves time.", "count": "I only turn round for my full name, mate, all {count} letters.", "last": "I only catch the end of my name, mate. It ends with a {last}.", "rhyme": "I listen out for my name, mate. It sounds a bit like '{rhyme}'.", "vowels": "I listen for my name, mate. It's got {vowels} in it."},
    enough: ["You've got my name, mate. There's no second set.", "You've had my name already, mate. That's a full rep.", "My name again, mate? I only brought the one.", "You know my name now, mate. You've finished the course.", "I gave you my name, mate. Did you put it down somewhere?", "That's my name done, mate. No need for another lap.", "You've already got it, mate. I can't give you two."],
    worn: ["You're the second person to ask me that today, mate. Is it a class?", "Second person to ask me that today, mate. I should start charging.", "You're the second one today, mate. Did you two come together?"],
    clumsy: ["It's me, mate! From the bench! You've dropped a bar on me.", "Good one, mate. You nearly made me laugh and I'm resting my abs.", "That's a deep question, mate. I only came to say hello.", "Same as it was on Tuesday, mate."],
    wary: ["Hang on, mate. Why do you keep asking me that?", "You've gone a bit funny, mate. You do know who I am?", "That's twice, mate. I'm not quick, but I can count to two."],
    nudge: [],
    near: ["Nearly, mate! Good form. Bit more weight on it next time.", "Close, mate. I felt something twitch, but it was my leg.", "Ooh, you nearly had me, mate. Go again.", "That was half a rep, mate. It doesn't count."],
    same: ["Same question twice, mate? You've got to mix it up.", "We've done the {prop}, mate. Let it rest. That's when it grows.", "Not the {prop} again, mate. You'll only get big on one side.", "You just asked me that, mate. Are we doing sets?", "That's two goes on the {prop}, mate. Someone else might be waiting.", "You've asked me that, mate. I'm not quick, but I was here for it."],
    told: ["You've had that one, mate. No doubling up.", "Already done that bit, mate. You've got to count your reps.", "I told you that one, mate. I'd not normally remember either."],
    miss: ["Nope, mate. Good effort, though.", "Not that one, mate. I've been called worse.", "Close, mate. Well, not close. But I liked it."],
    news: ["I'll be thinking about that on the rowing machine, mate.", "That's going round my head all day now, mate.", "I'm telling the whole sauna about that, mate."],
    ask: ["Good question, mate. I'll need a sit down before I answer that.", "No idea, mate, but I like that you asked.", "I'd have to ask the lads at the gym, mate. They'd argue for a week."],
    nod: ["Couldn't have put it better, mate. I'd have used fewer words, though.", "I hear you, mate. I'm nodding with my whole neck.", "That's going on the gym noticeboard, mate."],
    kin: ["Good of you to ask, mate. I'm better on lunges, though.", "That's nice of you, mate. Can I tell you about my shoulders instead?", "Cheers for asking, mate. I only really do gym chat.", "You're thoughtful, you, mate. I'd rather talk about chicken.", "Kind of you, mate. I'll answer any question about squats, though.", "Aw, mate. Nobody asks me things. Ask me about my towel.", "Nice question, mate. I've not warmed up for that one. Try me on dumbbells.", "That's lovely of you, mate. I'm saving my breath for the stairs."],
    guess: { no: [["No, mate, not that one.", "Nope, mate."], ["Neither, mate.", "Not either of them, mate."], ["None of them, mate.", "Good list, mate, but no."]], help: {letter: "It starts with a {letter}, mate, if that helps.", start: "It starts with {start}, mate, if that helps.", "count": "It's {count} letters, if that helps.", "last": "It ends with a {last}, if that helps.", "rhyme": "It sounds a bit like '{rhyme}', if that helps."}, tease: ["Wrong letter, mate. That's the easy bit.", "That doesn't even start right, mate. Go back a step.", "You've forgotten the letter, mate. I only gave you the one."], many: ["One at a time, mate. You'll pull something.", "That's a lot of names, mate. Pick one and commit."] },
    size: "It's {count} letters, mate. I'd call that a medium.",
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
    right: ["That's me, mate! {name}! I've gone all goosebumps.", "Yes, mate! {name}! Nobody ever says it. They all just say mate.", "{name}! Get in, mate. That's made my knees go."],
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
        "{name}, first class. I wouldn't have signed for anything less.",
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
        "'{name}, you've already won.' It was musical chairs. I'd brought my own chair.",
        "They announced '{name} to the front desk'. I was already there, tidying it.",
        "'{name}, it's a sponsored walk.' I'd finished, and gone round again.",
      ],
      mug: [
        "It says {name}, and underneath, 'Ask me anything'. Nobody has.",
        "'{name}'s. Not yours.' It has never once gone missing.",
        "'{name}, Employee of the Month.' I was on the panel. It was unanimous.",
        "It says {name}. The other side says 'Noted'. I turn it round in meetings.",
        "'Thank you, {name}.' It's from the team. I had it framed. The mug, too.",
        "Mine says {name}. The one for guests says 'Briefly'.",
      ],
      tag: [
        "'{name}, Visitor.' I've worked there nineteen years.",
        "It says {name}. I polish it on Sundays, whether it needs it or not.",
        "'{name}, Fire Warden.' I've held four drills this week. Nobody's dared ask why.",
        "My door says {name}, then 'Knock', then 'Why?'",
        "It reads '{name}, Head of'. They never finished it, and I've never let on.",
        "My locker says {name}. It holds an umbrella, and a sterner umbrella.",
      ],
      form: [
        "{name}, in capitals, inside the box. It isn't difficult, and yet.",
        "I put {name}. Under 'any other comments' I used the back.",
        "There. {name}. Dated, timed, and I've straightened your doormat.",
        "I've signed it {name}. I've also tidied page two.",
        "{name}. My signature's very clear. It won an argument once.",
        "I'll write {name}, and the time I arrived. It was early, so do keep that.",
      ],
      email: ["{name}, at the company. I reply in four minutes. I expect three.", "It's {name}, all lower case. It's the only time I allow it."],
      nickname: ["There was never a nickname. It was {name}, or it was silence.", "{name}. Nobody has ever tried to shorten it. I think they looked at me and decided."],
      others: ["'This is {name}' will do. Please don't add 'she's nice really'.", "Say '{name}', then pause. People like a moment to straighten up."],
      card: ["'Regards, {name}.' At Christmas I stretch to 'Warm regards'.", "I put 'Yours, {name}'. I don't mean it, but it's what one puts."],
      song: ["'Happy birthday, dear {name}.' Slightly flat. I let it go. I've mentioned it twice since.", "They sang 'dear {name}' and I conducted. Somebody had to."],
      namesake: [
        "There was a storm called {name}. Very punctual.",
        "There was a storm called {name}. I've never felt the need to visit.",
        "There was a storm called {name}. I had nothing to do with it, officially.",
        "There's a photocopier called {name}, on the third floor. Very punctual.",
        "There's a photocopier called {name}, on the third floor. I've never felt the need to visit.",
        "There's a photocopier called {name}, on the third floor. I had nothing to do with it, officially.",
        "There's a ferry called {name}. Very punctual.",
        "There's a ferry called {name}. I've never felt the need to visit.",
        "There's a ferry called {name}. I had nothing to do with it, officially.",
        "There's a roundabout called {name}, near Swindon. Very punctual.",
        "There's a roundabout called {name}, near Swindon. I've never felt the need to visit.",
        "There's a roundabout called {name}, near Swindon. I had nothing to do with it, officially.",
      ],
      order: ["They write {name} on the cup, very neatly. I watch them do it.", "'{name}, one hot water, no fuss.' I've asked them to say it more quietly."],
      story: ["'{name}: Any Other Business.' It's short. I asked myself to be brief.", "'{name}, Volume One: The Agenda.' The rest is appendices."],
    },
    say: ["{name}. I find I don't need to raise my voice.", "This is {name}. There, now they know.", "It's {name}. Once is usually enough."],
    spell: ["{name}. {spelt}. The normal way.", "{spelt}. {name}. I shan't be repeating it."],
    any: [
      "Simply '{name}'. Nobody has ever needed to add to it.", "That would be '{name}'. I see no reason to decorate it.", "Just '{name}'. Anything longer and I'd want it in writing.", "'{name}', of course. What else would it be?",
    ],
    shout: [
      "It's always '{name}!', and then a pause, while people stand up straight.", "'{name}!', once, clearly. I don't answer to repeats.", "'{name}!', but quietly. Nobody has ever quite shouted it.", "Only '{name}!' They tend to stop there and reconsider.",
    ],
    clue: {
      read: {
        letter: ["My initial. One {letter}, very neat. I approve of it.", "My initial, {letter}. I consider that plenty.", "Simply {letter}. I've never felt it needed more."],
        count: ["It has my name on it, in full. All {count} letters.", "That's my name, all {count} letters, in a nice straight line."],
        last: ["It's my name, very legible, and it ends with a {last}."],
      },
      sign: {
        letter: ["There. {letter}. A full signature only encourages people.", "I'll put {letter}. It's a perfectly good signature."],
        count: ["There. My name, all {count} letters, and not one of them touches the line."],
        last: ["There. I sign quickly, but I finish properly. My name ends with a very firm {last}."],
      },
      say: {
        letter: ["It starts with {letter}. No. I don't announce myself in hallways.", "It's {letter}, and that's quite enough for a hallway."],
        rhyme: ["Excuse me, I've a mouthful of biscuit. My name sounds a bit like '{rhyme}'."],
      },
      spell: {
        letter: ["It begins with a capital {letter}. I'd hope the rest comes naturally."],
        last: ["Conventionally. My name ends with a {last}, and I'd like that kept."],
        count: ["The standard way. My name's {count} letters. Please use all of them."],
        vowels: ["The standard way. My name has {vowels}. I'd check them twice."],
      },
      put: {
        letter: ["Just put {letter}. I'll know who you mean.", "{letter} will do. Anything longer looks like a friendship."],
        rhyme: ["Use my full name. It sounds a little like '{rhyme}', if that helps you."],
        count: ["Use my full name. It has {count} letters, and I'd like all of them."],
      },
      introduce: {
        letter: ["Just say {letter}. It saves everybody time."],
        rhyme: ["Give them my full name. It sounds a little like '{rhyme}', if that helps you."],
        count: ["Give them my full name. It has {count} letters, and I'd like all of them."],
      },
      others: {
        letter: ["Only {letter}. I've never needed them to say more.", "Just the letter {letter}, usually in a whisper. I prefer it that way."],
        count: ["They use my full name. It has {count} letters, and I like to hear them all."],
        rhyme: ["It's my name they call. It sounds a little like '{rhyme}'."],
        last: ["They use my name. It ends with a {last}, and I like that part said clearly."],
      },
    },
    hint: {
      letter: ["It begins with {letter}. I'll leave the rest as an exercise.", "{letter}. You may write that down."],
      count: ["My name has {count} letters. I expect all of them."],
      rhyme: ["My name sounds a little like '{rhyme}'. People do sit up when they hear it."],
      last: ["My name ends with a {last}. I like a firm finish."],
      beats: ["My name has {beats}. I leave a short pause afterwards, for effect."],
      vowels: ["There are {vowels} in my name. I consider that sufficient."],
    },
    after: {
      letter: ["It does the job.", "It's a very well-behaved letter.", "I've always found it reliable.", "People seem to find that enough.", "I see no need for more.", "Nobody has ever queried it.", "It has never let me down.", "It's perfectly clear, I think.", "I find it saves time.", "I like to be brief.", "It has served me well."],
      count: ["I've never wanted more.", "It's a sensible length for a name.", "Not one of them is wasted.", "I find that's exactly enough.", "I've checked the figure twice.", "I see no need to add any.", "I would call that efficient.", "It's in the minutes."],
      rhyme: ["People do sit up when they hear it.", "I'm told it carries.", "It has a certain authority.", "I don't encourage it.", "It was pointed out to me once. Once.", "You needn't write that down."],
      last: ["I like a firm finish.", "I do notice when people trail off.", "It closes very neatly.", "I like things to finish properly.", "It ends on time.", "I consider that a clean finish."],
    },
    habit: { letter: "I always put {letter}. A full signature only encourages people.", last: "I sign quickly, but my name always ends with a very firm {last}.", count: "I put my whole name, all {count} letters. I don't believe in kisses." },
    brand: {"letter": "I'd simply call it {letter}. People would know who was in charge.", "rhyme": "I'd name it after me. It sounds a little like '{rhyme}', which is good for business.", "count": "I'd name it after me. That's {count} letters, and I'd want all of them lit.", "slip": "I'd call it '{name}'. I've already had the sign priced."},
    rest: { rhyme: "I'd call that need-to-know. It sounds a little like '{rhyme}'.", last: "I'd call that need-to-know. It ends with a {last}, if that helps." },
    more: ["You've had your share of that one. Do find another angle.", "The rest is by appointment. Try a different question.", "That would be giving it away. I don't give things away."],
    ramble: ["I stopped taking notes about halfway. Was there a question?", "That could have been an email.", "I'd suggest an agenda next time. What did you want to ask?", "You've covered a great deal. None of it was a question."],
    cagey: {"introduce": "I shall introduce myself. I've prepared something.", "sign": "I don't sign things on doorsteps.", "order": "My order is between me and the kitchen.", "email": "I don't give out my email. People reply.", "nickname": "My schooldays are not on the agenda.", "song": "I don't sing. I've been asked not to.", "home": "What's shouted at home isn't minuted.", "spell": "I don't do spelling out of hours."},
    tip: ["You might ask {tip}.", "You may ask me {tip}.", "Try asking {tip}."],
    reason: "If it's for a form, you need only say.",
    noRhyme: "Nothing rhymes with it. I looked into it thoroughly.",
    rhymeAgain: "It continues to sound a bit like '{rhyme}'.",
    kinClue: {"letter": "Anything meant for me is marked with a {letter}. I insist on it.", "count": "I respond to my full name only. It has {count} letters.", "last": "I respond to my name, once it's finished. It ends with a {last}.", "rhyme": "I respond to my name. It sounds a little like '{rhyme}'.", "vowels": "I respond to my name. It has {vowels}, all pronounced."},
    enough: ["You have my name. I don't issue duplicates.", "We've covered my name. It was the last item.", "You already have my name. Do look after it.", "My name again? I was quite clear the first time.", "You've been given my name once. That's the full allocation.", "I believe my name's been dealt with. I can't close it twice.", "You have it already. There's no advanced version."],
    worn: ["You're the second person to ask me that today. I've started a tally.", "Interesting. You're the second person to ask me that today. I'll find out why.", "You're the second today. Somebody's been talking, and I'll find out who."],
    clumsy: ["We've met five times. I sent a summary after each one.", "That's a question for a first meeting. This is our sixth.", "I'll pretend I didn't hear that. I did, though. I've written it down.", "I see. You were doing so well."],
    wary: ["That's the second time. I do keep count.", "You're avoiding something. I interview people for a living.", "I'm going to ask you one question in a moment. Do prepare."],
    nudge: [],
    near: ["Close. I'd give that a six.", "Nearly. I could see what you were doing, which was the trouble.", "A reasonable attempt. I've marked it 'almost'.", "Almost. You rushed the middle."],
    same: ["We've covered the {prop}. Do keep up with your own questions.", "The {prop} again. I'd expected a second idea.", "You asked me that a moment ago. It hasn't changed.", "That's the same question. I'll charge you for the second one.", "You've had your answer on the {prop}. Move along to the next one.", "Asking twice about the {prop} won't make it more interesting."],
    told: ["I've already told you that. It was very clear at the time.", "That was covered. I shan't be reading it out again.", "Asked and answered. Do take notes."],
    miss: ["No. But I admire the nerve.", "It isn't. I'll overlook that one.", "Not quite. I'll allow you one of those."],
    news: ["I have views on it. I've put them in order.", "I shall be raising it at the next meeting.", "I've made a note of that. It's a long note."],
    ask: ["I'd want to look into that before committing myself.", "A fair question. I shall reply in writing.", "I'll take that away and come back to you."],
    nod: ["I'm inclined to agree. Don't tell the others.", "Duly noted. I may quote you.", "That's very sensible. I'm almost disappointed."],
    kin: ["It's good of you to ask. I'd sooner discuss your hallway.", "A considerate question. I'm afraid it isn't on the agenda.", "How kind. I keep my conversation to stationery, as a rule.", "Thank you for asking. I shall note that you did.", "That's thoughtful. I'd be happier with a question about quiche.", "I appreciate the interest. Do ask me about my stapler instead.", "A nice question. I've nothing prepared, and I don't improvise.", "You're polite to ask. I'll give your doorstep an extra mark for it."],
    guess: { no: [["No."], ["Neither."], ["None of those."]], help: {letter: "It starts with a {letter}, if that helps.", start: "It starts with {start}, if that helps.", "count": "It has {count} letters, if that helps.", "last": "It ends with a {last}, if that helps.", "rhyme": "It sounds a little like '{rhyme}', if that helps."}, tease: ["That doesn't begin with the right letter. I did say it clearly.", "Wrong letter. I'd check your notes.", "You've been given a letter. Do use it."], many: ["I won't be guessed at in bulk. Choose one.", "That's a list, not a question. Choose one."] },
    size: "It has {count} letters. I'd call that sufficient.",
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
    right: ["Correct. {name}. I'd prepared for a much worse evening.", "Yes. {name}. And with eye contact. Well done.", "{name}. Quite right. I shall put that in the minutes."],
    caught: [
      "You don't know my name, do you? Five meetings. I have the minutes with me.", "One moment. You don't know my name, do you? I'll be telling my cat about this.",
      "You don't know my name, do you? I did wonder. I've had it down as likely.",
    ],
    again: ["As stated, {name}. I don't usually offer a second reading.", "{name}. That's now in the record twice."],
  },
};
