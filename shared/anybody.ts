/** Written by hand, to fit anybody at all. {love} is whatever they're into. These fill any gap in what Claude makes up. */
import type { Guest } from "./guest.ts";
import type { Lines } from "./ready.ts";

export const ANY_MANNER = "Warm, sincere and slightly too thorough. Treats {love} as the most ordinary subject in the world, and can't see why everybody else changes it. Never cross, never in a hurry. Proud of very small things.";
export const ANY_BITS = [
  "I keep a notebook about {love}, and it's now on volume six",
  "I once talked about {love} for a whole bus journey, and then for a bit after the bus had gone",
  "I came fourth in a quiz about {love}, and there were three teams",
  "I've got a drawer at home marked 'cables', and it's where I hide the good biscuits",
  "I own two umbrellas, and one of them's only for best",
  "I always say thank you to the cash machine",
  "I've had the same lunch since 2011, and once a year I look at the menu",
  "I wave at buses even when I don't want one",
  "I've got a favourite chair at work, and I can tell when it's been sat in",
  "I held a door open for so many people once that I missed my train",
];
export const ANY_HELLOS = ["Hello! It's only me!", "Evening! You're in!", "Ah, there you are!"];
export const ANY_OPENERS = [
  "Hello! I was passing, and I thought, who do I know that's not heard enough about {love}?",
  "Evening! Don't worry, I can't stop. I've only brought one folder about {love}.",
  "You're in! I've told you all about {love} before, but you had your coat on.",
  "Hello! You once asked me about {love}, to be polite. I've brought the rest of the answer.",
];
export const ANY_PLACES: Guest["places"] = [
  { place: "the lid of your box of things about {love}", trick: "label", hint: "what it says on the lid of my box about {love}" },
  { place: "the front desk where you work", trick: "call", hint: "what they call out for me at work" },
  { place: "the visitors' book you sign everywhere", trick: "sign", hint: "how I sign a visitors' book" },
];
export const ANY_CARDS: Guest["cards"] = {
  right: ["You got it! I've added you to the list of people who'll hear about {love} first.", "Nobody's said it that nicely in years. I'm sending you everything I've got on {love}."],
  wrong: ["I told you all about {love}, and this is what you kept.", "I've gone home to sit quietly with my notes on {love}."],
  caught: ["You did remember {love}. So we got halfway there.", "I've written it inside a leaflet about {love}, so you'll have it handy."],
  silent: ["That was a lovely quiet moment. I spent it thinking about {love}.", "You looked at me as if I'd brought up {love} again. I hadn't, yet."],
};

/** What anybody made up says when Claude's slow or off, and for everything that's always ours. */
export const ANYBODY: Lines = {
  slip: {
    label: ["It says '{name}, heavy'. I'm choosing to think that's the parcel.", "'To {name}, urgent.' I ordered it in March.", "It says {name}, in felt tip. They've put a lot into the first letter.", "'{name}, do not bend.' I've not bent since.", "It's for {name}, care of nine different houses. I do move about.", "'{name}, leave with a neighbour.' I am the neighbour. We've gone round and round."],
    phone: ["Just put {name}. I ring once and then I worry.", "Put {name}, and a little picture of me waving.", "Under {name}. The bank's got me as '{name} Again'.", "Put '{name}, Don't Panic'. I only ever ring for a chat.", "{name}. If it goes quiet, I'm nodding.", "Save me as {name}. I leave long messages, so make some room."],
    call: ["'{name}, not yet!' Every single time. I'm keen, that's all.", "'Sit down, {name}!' I'd only stood up to clap.", "'{name}, it's finished!' I stay for the tidying.", "'Well done, {name}!' I was only getting my coat.", "'{name}, come back!' I'd made some lovely friends on the other team.", "'Leave it, {name}!' It was the referee's sandwich. It was just sitting there."],
    mug: ["It says {name}. It was that or 'World's Best Golfer'.", "'{name}'s. Please ask.' People do ask. I say no.", "It says {name}, on the bottom, so you only see it when I'm finishing.", "'I'd rather be {name}.' It was a misprint, but I took it as a compliment.", "It's got {name} on. I bought six, in case anybody else wanted one.", "'{name}, Tea Rota Champion.' There was a vote."],
    tag: ["'Hello, I'm {name}.' It saves me working up to it.", "It says {name}, and then 'Here to help'. I added that.", "'{name}, Visitor.' I'd only popped in. That was four years ago.", "It says '{name}, First Aid'. I've done one plaster, and it was beautiful.", "'{name}.' It's a bit big. They thought people would be further away.", "'{name}, Quiz Marshal.' I don't take it off for weddings."],
    form: ["There. {name}. I've ticked all the boxes as well, to be friendly.", "{name}, with a line under it. The line's the good bit.", "I put {name}. Then it said 'any other information', and I needed more paper.", "{name}. There. I do like a dotted line.", "I've put {name}, and the date, and what I had for lunch.", "There you go. {name}. I'd have brought my own pen if I'd known."],
    email: ["It's {name}, then the year I got the computer.", "It's {name}, dot, hello. I wanted it to sound friendly."],
    nickname: ["I asked for one. They had a meeting, and stuck with {name}.", "They tried 'Flash' for a morning. By lunch it was {name} again."],
    others: ["Just say 'This is {name}', and then stand well back. I shake hands for ages.", "'This is {name}, they'll tell you all about {love}.' And I will."],
    card: ["'Best wishes from {name}', and then I carry on up the side.", "Just '{name}', and a robin. The robin takes me all evening."],
    song: ["'Happy birthday, dear {name}.' I did the harmony myself.", "'Dear {name}', and then somebody dropped the cake. I carried on."],
    namesake: ["There's a ferry called {name}. I went on it, and I told everybody on board.", "There's a potato called {name}. It's a good all-rounder."],
    order: ["They shout '{name}!' and I say 'Here!' and then I tell them about my day.", "'{name}, extra hot.' That's just the drink."],
    story: ["'{name}: A Life in {love}.' It's in three volumes, and that's the short one.", "I'd call it '{name}, Part One'. I haven't started it, but I've done the cover."],
  },
  say: ["It's {name}! I've been practising that on the way here.", "{name}! Was that too loud? It felt loud.", "It's {name}! There. I always feel better once it's out."],
  spell: ["{name}. {spelt}. The normal way.", "{spelt}. {name}! I like to give each one a moment."],
  any: ["That'd be '{name}'. I've had it years, and it still fits.", "Just '{name}'. I did think about a longer one, but where would I keep it?", "'{name}', same as on everything. I've got a label maker.", "It's '{name}'. I picked the lettering myself. It took a fortnight."],
  shout: ["It's '{name}!', and then they check I've heard. I always have.", "Just '{name}!', and everybody looks at me, and I wave.", "'{name}!', usually from another room. I've got a run-up now.", "Always '{name}!' It carries. I've heard it from the car park."],
  clue: {
    read: { letter: ["Just my initial, a big {letter}. They ran out of room.", "Only a {letter}. I think it looks rather official.", "It just says {letter}. I went over it twice, in pen."], count: ["It's got my name on in full. All {count} letters.", "That's my whole name, all {count} letters, and I measured the gaps."], last: ["It's my name, nice and clear, and it ends with a {last}."] },
    sign: { letter: ["There you go. A big {letter}, and a swirl. The swirl's got away from me.", "I'll just put a {letter}. My best pen's at home."], count: ["There. My whole name, all {count} letters, and only one smudge."], last: ["There. It's a bit of a scribble, but my name ends with a proper {last}."] },
    say: { letter: ["It starts with {letter}. Sorry, frog in my throat.", "It starts with {letter}. Ooh, sorry, I thought I was going to sneeze."], rhyme: ["Sorry, I've got a toffee in. My name sounds a bit like '{rhyme}'."] },
    spell: { letter: ["It starts with a big {letter}. After that it more or less spells itself."], last: ["The usual way, all in a row. My name ends with a {last}."], count: ["The normal way. My name's {count} letters, so you'll not need a run-up."], vowels: ["The normal way. My name's got {vowels} in it. I'd do those last."] },
    put: { letter: ["Just put {letter}. I'll know who you mean.", "Put me under {letter}. There's bound to be room."], rhyme: ["Put my full name in. It sounds a bit like '{rhyme}', if that helps."], count: ["Put my full name in. It's only {count} letters, so it won't take long."] },
    introduce: { letter: ["Just say {letter}. It leaves them wanting more."], rhyme: ["Give them my full name. It sounds a bit like '{rhyme}', if that helps."], count: ["Give them my full name. It's only {count} letters, and I'll do the rest."] },
    others: { letter: ["Just my initial, {letter}. They're always in a rush.", "Only my initial, {letter}. I still get up every time."], count: ["They use my full name. It's only {count} letters, so nobody minds."], rhyme: ["They shout my name. It sounds a bit like '{rhyme}' from a distance."], last: ["I only ever catch the end of my name. It ends with a {last}. I'm usually miles away."] },
  },
  hint: {
    letter: ["It starts with a {letter}. I've got it on a keyring.", "It begins with a {letter}. I've always felt lucky about that."], count: ["My name's {count} letters long. It fits nicely on a keyring."],
    rhyme: ["My name sounds a bit like '{rhyme}'. I found that out from a birthday card."], last: ["My name ends with a {last}. I do a little flourish on it."],
    beats: ["My name's {beats}. I tapped it out on the bus, and somebody joined in."], vowels: ["There are {vowels} in my name. I checked this morning, and they're all still there."],
  },
  after: {
    letter: ["I've got it on a keyring.", "I think it suits my coat.", "I've grown into it.", "It's a friendly sort of letter.", "I did look at the others.", "I've got a stamp of it at home.", "I wouldn't swap it."],
    count: ["It fits nicely on a keyring.", "I use them all, most days.", "That's just right for a badge.", "I'd have liked one more, but there we are.", "I've counted, more than once.", "It leaves room for a sticker."],
    rhyme: ["Somebody put it in a birthday card once.", "I found that out at a party.", "It's been in two poems, both mine.", "It cheers me up, that.", "I try not to mention it too often."],
    last: ["I do a little flourish on it.", "I think it ends well.", "I like to give that bit some room.", "That's the bit I practise.", "It's a good place to stop."],
  },
  habit: { letter: "I always put a big {letter}, and a swirl. The swirl's coming on nicely.", last: "It's mostly swirl, but my name always ends with a proper {last}.", count: "I put my whole name, all {count} letters, and then I blow on it." },
  brand: { letter: "I'd just call it {letter}. Then I could afford a bigger sign.", rhyme: "I'd name it after me. It sounds a bit like '{rhyme}', so it'd stick in your head.", count: "I'd name it after me. That's only {count} letters, and I've already got the stencils.", slip: "I'd call it '{name}'. I've had the carrier bags done, just in case." },
  rest: { rhyme: "Ooh, I'm not doing it all for you! It sounds a bit like '{rhyme}', though.", last: "Ooh, I'm not doing it all for you! It ends with a {last}, though." },
  more: ["You nearly had the lot then! Try me on something else.", "That's as far as that one goes. Have a go at another one.", "I'll stop there, or I'll have nothing left for later."],
  ramble: ["I enjoyed that. I couldn't tell you what it was about.", "You're as bad as me, once I'm on to {love}. What was the question?", "I was with you till about halfway. Do you want to go again?", "That's normally my job, going on like that. Was there a question?"],
  tip: ["Ask me {tip}.", "You could ask me {tip}.", "Try asking me {tip}."],
  reason: "If you need it for something, just say what.",
  noRhyme: "Nothing rhymes with it. I went through a whole dictionary, and I enjoyed it.",
  rhymeAgain: "It still sounds a bit like '{rhyme}'. I checked on the way here.",
  kinClue: { letter: "Anything that's mine just gets a big {letter}. I did the cutlery as well.", count: "I come when I hear my full name, all {count} letters.", last: "I only ever catch the end of my name. It ends with a {last}.", rhyme: "I listen out for my name. It sounds a bit like '{rhyme}'.", vowels: "I just listen for my name. It's got {vowels} in it, so there's plenty to go on." },
  kinCall: { letter: "Same as anybody. A big {letter}, up the stairs, and down I come.", count: "Same as anybody. My full name, all {count} letters, and then a bit louder." },
  ask: ["I'd have to go home and look that up. I've got a folder.", "Nobody's asked me that before. They normally ask me to move my car.", "Ooh, now. I'll have to think about that one on the way home."],
  nod: ["I've often thought that. Usually in the bath.", "Well, quite. I'd shake your hand, but you've got the door.", "I'm so glad you said that. I thought it was only me."],
  kin: ["It's nice of you to ask. I'd only get on to {love}, and we'd be here all night.", "That's a kind question. Ask me about {love} instead, I've got notes.", "You are thoughtful. I'd sooner hear how you are, and then tell you about {love}.", "Thank you for asking. I'm better on {love}, if I'm honest.", "You're good to ask. I came out to talk about {love}, though.", "That's lovely of you. Let's stick to what I know, and that's {love}.", "I do like being asked things. Try me on {love}.", "You've got nice manners. I'll tell everybody at work."],
  enough: ["You've got my name! Go on, introduce us, I've polished my shoes.", "That's it, you've got it. Is that your partner? Introduce us!", "You know my name now. Go on, call them over!", "That's all of it. There isn't a bonus one. Introduce us!", "You've got it, so off you go. I'll do my good smile.", "Go on, then, introduce us! I won't start on {love} straight away.", "I've a feeling this is going to be a lovely introduction."],
  nearly: ["You've as good as got it. Go on, say it!", "Ooh, you're ever so close. Just go for it!", "You've got plenty there to work with. Say it, I'm all ears.", "That's most of it! Have a go. I'll be nice about it."],
  worn: ["You're the second person to ask me that today. Is there a competition on?", "That's funny, you're the second person to ask me that today. I should charge.", "You're the second one today! The first one wrote it down."],
  clumsy: ["Ha! After all this time. You do make me laugh.", "You know that! I've told you all about {love}, so you must know that.", "That's a funny thing to ask somebody you've known for years.", "Ooh, straight in. I normally get asked about the weather first."],
  wary: ["Hang on. That's twice you've asked me something like that.", "You're being very careful with me. Have I done something?", "You do know who I am, don't you? I'm only asking."],
  nudge: ["Ha! I'll let you off that one, just this once. Ask me {tip}.", "Ooh, straight in! First one's free. You could ask me {tip}.", "I'll pretend I didn't hear that, just this once. Ask me {tip}."],
  near: ["Ooh, you nearly had something there. I felt it go.", "So close! I'd got as far as breathing in.", "Almost! I was about to say something, and then I looked at your hat stand.", "Not quite. That one went just past my ear."],
  same: ["We've done the {prop}. It's still the same, I'm afraid.", "The {prop} again? I'll have to start selling tickets.", "You've asked me that one. I gave it my best the first time.", "You do like that {prop}. I'll leave it to you in a letter.", "That's the same question with a different hat on.", "I've told you all I can about the {prop}. We should let it rest."],
  told: ["You've had that bit! It's not changed since.", "I did tell you that. I can say it slower, if you like.", "That's the one I gave you before. I've only got the one set."],
  miss: ["No, not me! I'd have quite liked that one, though.", "Ooh, no. You said it very kindly, mind.", "It isn't. But do keep going, it's like being on the telly.", "No! I used to work with somebody who looked like that, though."],
  news: ["I've been telling everybody about that. Some of them twice.", "I've cut it out and put it on the fridge. It's holding up a menu.", "I had to sit down when I heard. I was tired anyway, but still."],
  closers: ["That's between us.", "I'd have told you sooner, if you'd asked.", "There, I've gone and helped."],
  size: "It's {count} letters. I'd say that's a medium.",
  spelling: ["The normal way.", "Normally. I did try it with a silent one, but nobody noticed.", "The same as last time. I'm very loyal to it."],
  chat: ["Not bad, thanks. I had soup, and then I talked about {love}, so that's a full day.", "Very well! I found a pound in this coat. It's my coat, but still.", "I'm having a lovely evening. I've been to four doors, and three were the right ones.", "Oh, you know. Mostly {love}, and then a sandwich.", "Grand, thanks. I've only been lost once, and it was indoors.", "I can't complain. I did, and they gave me a voucher.", "Busy! I made a list, and then I lost it, so I'm free now.", "All the better for being asked. People usually only ask me the time."],
  rude: ["Oh. I'd got you down as one of the nice ones.", "Right. Well, I'll still wave. I'll just wave smaller."],
  nonsense: ["I didn't follow a word of that, but I'd happily hear it again.", "Is that one of those puzzles? I'm no good at those."],
  right: ["Yes! {name}! You remembered. I might have to sit on your step.", "That's me! {name}. I'm so pleased, I nearly told you about {love} again.", "{name}! Oh, that's made it worth the walk."],
  caught: ["You don't know my name, do you? And I've told you all about {love}.", "Oh. You don't know my name, do you? I sent you a postcard.", "Hang on. You don't know my name, do you? I know yours. I know your bin day."],
  again: ["Still {name}! I'd have sent a card if I'd changed it.", "{name}, same as a minute ago."],
  guess: {
    no: [["No, not that one.", "Ooh, no. Nice try, though."], ["Neither of those.", "Not either one, no."], ["None of those, sorry.", "That's a lovely long list, but no."]],
    help: { letter: "It starts with a {letter}, if that helps.", start: "It starts with {start}, if that helps.", count: "It's got {count} letters, if that helps.", last: "It ends with a {last}, if that helps.", rhyme: "It sounds a bit like '{rhyme}', if that helps." },
    tease: ["That's not even the right letter! I did tell you.", "Wrong letter altogether. I thought I'd said it quite clearly.", "You've gone to the wrong end of the alphabet. Come back this way."],
    many: ["One at a time! I'm not a raffle. Which is it?", "That's a whole football team. Pick one."],
  },
};

/** Before a true story, or something they remember about you. */
export const ANY_LEADS = ["Hello! Have you heard about this?", "Evening! I've been saving this for you.", "Ah, you're in! I read something today."];
export const ANY_GRUDGES = ["I've thought about it since.", "I told everybody at work.", "I'm not upset. I did go quiet for a bit."];
/** For somebody who's only chatting, and has forgotten what they came to the door for. */
export const PUSH = ["You've not asked me {tip}, you know.", "People usually ask me {tip} by now."];
/** After a clue, when Claude's no help. What they love gets in there somehow. */
export const LOVE_IT = [
  "I'd sooner talk about {love}, if I'm honest.", "I was miles away just then, thinking about {love}.", "I once said that in the middle of a talk about {love}. It was my talk.", "It's on my folder about {love} as well, and the spare folder.",
  "I got a badge for {love} the same week, so it was a big week.", "I was asked to stop bringing up {love} at the post office, so I've changed post office.", "I've had cards printed about {love}, and I've only got four hundred left.", "I told the whole bus about {love}, and they let me off early.",
  "There's a leaflet about {love} in my pocket. There's always a leaflet.", "I gave a speech about {love} at a wedding. I was only parking the car.", "My library card's full, and it's all {love}.", "I was asked for one fact about {love}. We had to book the room again.",
  "I've got a shelf for {love}, and the shelf's got a shelf.",
];
/** Their name, somewhere in their own world. */
export const SLIPS_ON: Record<Guest["places"][number]["trick"], string[]> = { label: ["It says {name}.", "It's got {name} on it, in capitals.", "'{name}', and it's underlined."], call: ["'{name}!' Every time.", "They all shout '{name}!'", "'Come on, {name}!'"], sign: ["I just put {name}.", "I sign it {name}, with a line under it."] };
