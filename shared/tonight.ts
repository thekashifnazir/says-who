/**
 * What they're up to tonight. Every round has one, and it changes what they're holding, how they open, what they chat about,
 * and it gives you one new way to get the name. The parcel, the mug, the phone and the rest all work as well.
 * The AI's told what's going on, and never the name.
 */
import type { PersonId } from "./game.ts";
import { BLUNT } from "./tricks.ts";

export type Tonight = {
  id: string; person: PersonId;
  /** For whoever draws it. */ seen: string;
  /** Told to the AI. */ tell: string;
  /** What to call it: "We've done the flag." */ thing: string;
  /** The words that mean they're asking about it. */ words: RegExp;
  /** How they open. */ opens: string[];
  /** On the end of a different opening. */ brief: string;
  /** Before a clue: where his name is. */ look: string[];
  /** After one. */ asides: string[];
  /** For questions about it with no name in them, when the AI's no use. */ doing: string[];
  /** Pointing them at it. */ tip: string;
};

export const TONIGHT: Tonight[] = [
  {
    id: "raffle", person: "neighbour", seen: "A clipboard with a list of names on it, a pencil on a string, and a long curl of pink raffle tickets.",
    tell: "You're collecting for the street raffle. You've got a clipboard with everybody's names on a list, yours first, and a roll of pink tickets. First prize is a ham. You want the ham.",
    thing: "raffle list", words: /\b(raffle|clipboard|list|tickets?|sheet)\b/i,
    opens: ["Evening! I'm doing the street raffle. First prize is a ham, and I've bought most of the tickets.", "Only me, and my clipboard! It's the street raffle. I've been to eleven doors and I'm hoarse.", "Ah, you're in! Raffle night. I've got a pencil on a string, so it's all official.", "Hello, you! Would you like a raffle ticket? I'd rather you didn't win, but I have to ask."],
    brief: "I'm doing the street raffle, too.", look: ["Top of the list, look.", "First one on the clipboard.", "It's the first name down, in pencil."],
    asides: ["I got in early.", "I bought the first ten tickets myself.", "I've sharpened the pencil specially."],
    doing: ["It's a pound a ticket. The ham's in my fridge, and we've been getting on very well.", "I've sold nineteen so far. Fourteen of them were to me.", "The draw's on Friday. I'm doing it blindfold, so nobody can say anything."],
    tip: "Ask me who's first on the raffle list.",
  },
  {
    id: "glove", person: "neighbour", seen: "One bright red woollen glove on a stick, and a hand-drawn FOUND notice with a drawing of a glove and scribbled lines under it.",
    tell: "You've found one lost red glove on the pavement and you're taking it round every house. You've drawn a FOUND notice for the lamp post, and signed the bottom so people know who to ask for.",
    thing: "notice", words: /\b(notice|poster|sign|lamp ?post|glove)\b/i,
    opens: ["Evening! Is this your glove? I've asked the whole street. I've started to think it's nobody's.", "Only me! I've found a glove. Just the one. I've been trying to stay calm about it.", "Ah, there you are! Hold out your hand. No, the other one. It's about a glove.", "Hello, you! I've made a notice about a lost glove. I drew the glove myself. It looks like a cow."],
    brief: "I've found a lost glove, too.", look: ["At the bottom of the notice, look.", "I signed the notice, in case they knock.", "It's just under my drawing of the glove."],
    asides: ["I went over it twice in felt tip.", "I'd like them to know who to thank.", "The lamp post's booked for eight o'clock."],
    doing: ["It's red, it's wool, and it was outside number nine. I'm not saying anything about number nine.", "I've kept it on the radiator. I didn't want it to feel forgotten.", "I've measured it. We're looking for somebody with one cold hand."],
    tip: "Ask me who signed the glove notice.",
  },
  {
    id: "newsletter", person: "neighbour", seen: "A folded newsletter with a big headline about bins, a pencil behind his ear, and a stack of copies under one arm.",
    tell: "You're the new editor of the residents' newsletter, and you've written all of it. The front page is about bins. Your name's printed at the bottom as the editor. You're after a story from everybody.",
    thing: "newsletter", words: /\b(newsletter|front page|editor|page|column|copy|copies)\b/i,
    opens: ["Evening! I'm the editor of the residents' newsletter now. Have you got any news? It can be about bins.", "Only me! The new newsletter's out. I've written every word, and I think you can tell.", "Ah, you're in! I need a story for page two. Page one's bins. Page three's also bins.", "Hello, you! I've brought your newsletter round by hand. There's a crossword. I got stuck on it."],
    brief: "I'm editing the street newsletter, too.", look: ["Bottom of the front page, look.", "It's printed next to 'editor'.", "It's right under the piece about bins."],
    asides: ["I gave myself the job.", "I'm also the crossword.", "I've put myself down for next month as well."],
    doing: ["The big story's the bus stop. It's been moved a foot to the left, and nobody was told.", "I print it in the shed. It's very warm in there now.", "There's a letters page. So far they're all from me."],
    tip: "Ask me who it says is the editor.",
  },
  {
    id: "pie", person: "neighbour", seen: "A golden mince pie the size of a dinner plate with a little paper flag stuck in the middle, scribble on the flag.",
    tell: "You've baked an enormous mince pie for the street party, and stuck a paper flag in it with your name on, so nobody else can say they made it. You're very proud of the crust.",
    thing: "flag", words: /\b(flag|pie|crust|pastry)\b/i,
    opens: ["Evening! I've baked a pie. It's bigger than I meant. I had to turn it sideways for the gate.", "Only me! Don't lean on the pie. It's for the street party, and I've put a flag in it.", "Ah, there you are! Smell that. That's my pie. I've been walking it round so people can see.", "Hello, you! I've made one mince pie, for forty people. I thought it'd save on washing up."],
    brief: "I've baked a pie, too.", look: ["On the little flag, look.", "It's on the flag, in the middle of the pie.", "I wrote it on the flag myself."],
    asides: ["That's so nobody else can take the credit.", "It's a cocktail stick and a bit of envelope.", "I've got a spare flag, in case it's windy."],
    doing: ["There's four jars of mincemeat in that. The fifth one's in me.", "The crust took me all day. I had to roll it out in the hall.", "I'm guarding it till the party. I've turned down two offers already."],
    tip: "Ask me what it says on the flag.",
  },
  {
    id: "snow", person: "neighbour", seen: "A hi-vis armband with scribble on it over his cardigan sleeve, a whistle on a ribbon, and a snow shovel.",
    tell: "You've been made snow monitor for the street. You've got a shovel, a whistle and a bright armband with your name on. You measure the snow every hour with a ruler and take it very seriously.",
    thing: "armband", words: /\b(arm ?band|snow monitor|monitor|uniform|sash|hi-?vis)\b/i,
    opens: ["Evening! Snow monitor. Nothing to worry about. It's four centimetres, and I'm keeping an eye on it.", "Only me! They've made me snow monitor. I've got a whistle. I'm trying not to use it.", "Ah, you're in! I've come to inspect your path. It's snowy. That's all I've written so far.", "Hello, you! Mind where you stand. I've just measured that bit."],
    brief: "I'm the snow monitor now, too.", look: ["On my armband, look.", "It's on the armband, in big writing.", "They let me write the armband myself."],
    asides: ["It glows in the dark.", "I've slept in it once.", "The whistle's separate."],
    doing: ["I measure it every hour. It's mostly gone up, except when next door's cat sat on it.", "I've had one emergency. It turned out to be a hedge.", "There was a vote. It was me and the man who left early."],
    tip: "Ask me what it says on my armband.",
  },
  {
    id: "sponsor", person: "gym", seen: "A crumpled sponsor form on a tiny clipboard, a chewed pen, and a sweatband.",
    tell: "You're doing sponsored press-ups to buy the gym a new kettle. You've got a sponsor form with your name at the top. You're allowed to stop at a hundred, but nobody's told your arms.",
    thing: "sponsor form", words: /\b(sponsor\w*|form|sheet|list)\b/i,
    opens: ["Alright! I'm doing sponsored press-ups for a new gym kettle. I've done forty on your path already.", "Evening! Would you sponsor me? It's ten pence a press-up. I'd say a number, but I get carried away.", "Oh, brilliant, you're in! It's for charity. Well, it's for a kettle. But it's a kettle for everyone.", "Hello! I've got a sponsor form and a pen. The pen's a bit chewed. I was nervous."],
    brief: "I'm doing sponsored press-ups, too.", look: ["Top of the form, look.", "It's on the sponsor form, in capitals.", "First line of the form."],
    asides: ["I practised it on a napkin.", "I filled that bit in standing up.", "It's the easiest question on there."],
    doing: ["We've got eleven pounds so far. The lads want one with a blue light in it.", "I've done sixty-two. I lost count, so I started again. It's all good for you.", "The old kettle's not broken. It's just very tired."],
    tip: "Ask me who's at the top of the sponsor form.",
  },
  {
    id: "trophy", person: "gym", seen: "A small shiny gold trophy cup with a scribbled plaque, held with both hands like a baby bird.",
    tell: "You've just won your first ever trophy, for Most Improved Stretcher. It's got your name engraved on it. It's very small and you're holding it with both hands. You've shown it to everybody on the way here.",
    thing: "trophy", words: /\b(trophy|cup|plaque|engrav\w*|award|prize)\b/i,
    opens: ["Look! I won a trophy! Most Improved Stretcher. I can nearly see my toes now.", "Evening! Do you want to hold my trophy? You can. Two hands, though. It's my first one.", "Oh, brilliant, you're in! I've got something to show you. It's gold. It's not real gold. I asked.", "Alright! I've been showing people my trophy. The bus driver clapped."],
    brief: "I've won a trophy, too.", look: ["On the trophy, look.", "It's engraved on the front of the trophy.", "Just there, on the little plaque."],
    asides: ["I polish it with my good towel.", "I cried a bit when I saw it.", "They did it with a tiny drill. I watched."],
    doing: ["There were two of us in for it. The other one pulled something clapping.", "It's going on the shelf. I've built the shelf. I've built a lot of shelf.", "I stretched every day for a year. Mostly for the top cupboard."],
    tip: "Ask me what's engraved on my trophy.",
  },
  {
    id: "snowman", person: "gym", seen: "A photo on his phone of a very muscly snowman in a gym vest, and his own gloves are caked in snow.",
    tell: "You've built a very muscly snowman outside, with proper shoulders, and named it after yourself. You're worried about it being cold, and then you remember. You've lent it your vest.",
    thing: "snowman", words: /\b(snow ?man|snow ?men)\b/i,
    opens: ["Evening! Come and see my snowman. I gave him shoulders. He's the best thing I've ever made.", "Alright! I've built a snowman and I've lent him my vest. He's got better arms than me. I'm fine about it.", "Oh, brilliant, you're in! Can you see him from here? He's by the gate. He's been so patient.", "It's only me! I've been building a snowman. He needed a rest day, so I came to see you."],
    brief: "I've built a snowman, too.", look: ["I named the snowman after me.", "The snowman's got the same name as me.", "He's named after me, and it's on his vest."],
    asides: ["It felt right. We've got the same neck.", "He didn't object.", "Now when people shout, we both look round."],
    doing: ["His arms are rolling pins. I didn't have any twigs that did him justice.", "I did his back as well. Most people forget the back.", "I asked if he was warm enough. Then I felt a bit silly."],
    tip: "Ask me what I called the snowman.",
  },
  {
    id: "smoothie", person: "gym", seen: "A bottle of bright green smoothie with a home-made label, his own face drawn on it and scribbled lettering.",
    tell: "You've invented your own smoothie and you want it in shops. You drew the label yourself, with your face on it, and you named the drink after yourself. It's got sprouts in, because it's Christmas.",
    thing: "smoothie", words: /\b(smoothie|bottle|brand|drink)\b/i,
    opens: ["Alright! I've invented a smoothie. It's got sprouts in it. Don't smell it first, just be brave.", "Evening! Would you try my smoothie? It's my own recipe. The last person had to sit on the step.", "Oh, brilliant, you're in! I've started a business. It's one bottle so far. Do you want to see it?", "It's only me! I've made a Christmas smoothie. It's sprouts and a bit of banana, for morale."],
    brief: "I've invented a smoothie, too.", look: ["On the bottle, look.", "I named the smoothie after me.", "It's on the label, under my face."],
    asides: ["I drew the face myself. It took three goes.", "It didn't feel right calling it Sprout Water.", "I want people to know who to blame."],
    doing: ["It's nine sprouts, a banana and some ice. The ice is off my car.", "It's very good for you. You can tell, because nobody finishes it.", "I've sold one. I bought it back, because I was thirsty."],
    tip: "Ask me what I called my smoothie.",
  },
  {
    id: "library", person: "gym", seen: "A shiny new library card on a ribbon round his neck and a very small book held in a very big hand.",
    tell: "You've just joined the library and you're thrilled. You've got a card with your name on it, on a ribbon round your neck, and your first book. It's about otters. You're on page four.",
    thing: "library card", words: /\b(library|librarian|ribbon|joined)\b/i,
    opens: ["Evening! I've joined the library. They just let you take the books home. Did you know about this?", "Alright! Big day. I've got a library card. I've been showing it to people at the bus stop.", "Oh, brilliant, you're in! I'm reading a book. It's about otters. Don't tell me how it ends.", "It's only me! I've got a book out, and it's due back on the ninth. I've not slept."],
    brief: "I've joined the library, too.", look: ["On my library card, look.", "It's on the card, round my neck.", "They typed it on the library card."],
    asides: ["It's laminated. I've never been laminated before.", "The librarian said it nicely as well.", "I keep checking it's still there."],
    doing: ["I'm on page four. An otter's just found a rock. I had to put it down for a bit.", "You've got to be quiet in there. I breathed out and three people looked up.", "I'm allowed six books. I've only got the one. I don't want to get cocky."],
    tip: "Ask me what it says on my library card.",
  },
  {
    id: "agenda", person: "boss", seen: "A printed agenda on a silver clipboard, with numbered lines and a stopwatch on a chain.",
    tell: "You've written an agenda for the evening, with timings. Your name's at the top as the chair. Item one is coats. You've brought a stopwatch, and there's four minutes set aside for laughing.",
    thing: "agenda", words: /\b(agenda|chair(ing|person|woman)?|in charge|item)\b/i,
    opens: ["Good evening. I've brought an agenda. Item one is coats. We're already two minutes behind.", "Ah, good. You're in. I've allowed four minutes for the hallway, and you've used one of them.", "Good evening. I've timed tonight in advance. There's a slot for laughing. It's quite short.", "Good evening. You'll find the agenda self-explanatory. Do please hold your questions until item six."],
    brief: "I've also brought an agenda.", look: ["Top of the agenda, next to 'chair'.", "It's at the head of the agenda.", "It's printed above item one."],
    asides: ["I was elected unopposed.", "I typed it in bold.", "It's in the footer, too."],
    doing: ["Item four is pudding. I've pencilled in a second pudding, under any other business.", "We're running late. I'll have to take it out of the small talk.", "There's a five minute break at nine. I'd use it to reflect."],
    tip: "You might ask who's chairing tonight.",
  },
  {
    id: "certificate", person: "boss", seen: "A framed certificate with a red wax seal and a rosette, held at chest height.",
    tell: "You've won Tidiest Desk for the ninth year running. You're carrying the framed certificate with your name on it. You run the competition, and you're also the judge. You don't see a problem.",
    thing: "certificate", words: /\b(certificate|frame[d]?|award|rosette|winner|won|prize)\b/i,
    opens: ["Good evening. I've won Tidiest Desk again. I brought the certificate, since you'd have asked to see it.", "Ah, good. You're in. Do you have a nail? I'd like this certificate up before the coats come off.", "Good evening. Nine years running, for Tidiest Desk. I've prepared a few words. They're on a card.", "Good evening. I was going to leave the certificate in the car. I didn't feel it was safe."],
    brief: "I've also won a certificate.", look: ["On the certificate, in gold.", "It's on the certificate, under 'winner'.", "The middle of the frame, look."],
    asides: ["I chose the lettering.", "I did present it to myself. Somebody had to.", "The other eight are in the hall."],
    doing: ["The runner-up had a plant. I'll say no more than that.", "I judge it myself. I find that keeps the standard up.", "The secret is one pen. People want a second pen, and that's where it starts."],
    tip: "You might ask whose name is on the certificate.",
  },
  {
    id: "quiz", person: "boss", seen: "A stack of quiz papers, a brass desk bell in one hand and a red marking pen behind her ear.",
    tell: "You're running tonight's Christmas quiz. You've set all sixty questions and you're the quizmaster, with your name on every answer paper so there's no doubt who to appeal to. There's a bell.",
    thing: "quiz paper", words: /\b(quiz\w*|answer (sheet|paper)s?|question ?master|papers?)\b/i,
    opens: ["Good evening. I'm running the quiz tonight. There are sixty questions, and one of them is about you.", "Ah, good. You're in. I've brought the quiz. And a bell. I shan't ring it unless I have to.", "Good evening. I've set a quiz. Last year somebody guessed, so there's now a rule about that.", "Good evening. Round one is staplers through the ages. I expect it'll be the easy one."],
    brief: "I'm also running a quiz.", look: ["Top of every quiz paper, look.", "It's on the quiz paper, beside 'quizmaster'.", "It's printed over question one."],
    asides: ["That's who you appeal to.", "I also came first.", "There's a stamp as well."],
    doing: ["There's a music round. I'll be reading the lyrics out, in a level voice.", "The prize is a ruler. It's a very good ruler. People do get emotional.", "Nobody's ever finished round five. I'm told it's about tax."],
    tip: "You might ask who it says is the quizmaster.",
  },
  {
    id: "parking", person: "boss", seen: "A smart white RESERVED parking sign on a short post, with a scribbled line under the word, tucked under her arm.",
    tell: "You've brought your own reserved parking sign from work, with your name on it, and put it by the space outside. You take it everywhere. You've measured the gap to the kerb and you're pleased with it.",
    thing: "parking sign", words: /\b(sign|parking|reserved|space)\b/i,
    opens: ["Good evening. I've reserved the space outside. I brought my own sign. I find it saves conversation.", "Ah, good. You're in. If anybody asks, that parking space is taken. There's a sign.", "Good evening. I parked in one go. I'd have liked somebody to see it, but never mind.", "Good evening. I've put my parking sign out. A pigeon's already ignored it. I've taken its details."],
    brief: "I've also brought my parking sign.", look: ["On the sign, under 'reserved'.", "It's on my parking sign, in capitals.", "The second line of the sign, look."],
    asides: ["It reflects, for the evenings.", "I had it made. The council were very slow.", "It comes on holiday with me."],
    doing: ["I'm eleven centimetres from the kerb. I went back out to check.", "I take the sign everywhere. I put it on a bench once. Nobody sat down.", "Your neighbour's van is touching the line. I've left it a note."],
    tip: "You might ask what it says on my parking sign.",
  },
  {
    id: "gingerbread", person: "boss", seen: "A gingerbread model of an office on a board, with icing windows, tiny desks and a door with a scribbled icing nameplate.",
    tell: "You've made the whole office out of gingerbread, to scale. There's a tiny door with your name on it in icing. The photocopier doesn't work, which you say is true to life.",
    thing: "gingerbread office", words: /\b(gingerbread|icing|iced|name ?plate|door|desk|office)\b/i,
    opens: ["Good evening. I've made the office out of gingerbread. It's to scale. Please don't breathe on accounts.", "Ah, good. You're in. This is the office, in gingerbread. I'd like it on a flat surface, and guarded.", "Good evening. I bake to relax. It took nine evenings and a spirit level.", "Good evening. Mind the gingerbread. Somebody's already eaten the car park, and I know who."],
    brief: "I've also made the office in gingerbread.", look: ["On my little door, in icing.", "It's iced on the tiny nameplate.", "The biggest gingerbread office, look."],
    asides: ["It's the only door that shuts.", "I used the good icing.", "The window's a boiled sweet."],
    doing: ["The photocopier's a biscuit. It works about as well as the real one.", "Everybody's got a desk. Two of them have been moved further apart.", "The roof lifts off, so I can see what people are doing."],
    tip: "You might ask what's iced on my office door.",
  },
];

export const byId = (id: string | null | undefined) => TONIGHT.find((t) => t.id === id);
/** One they haven't had in the last few rounds, and never the same as last time. Nothing, for anybody who hasn't got any. */
export function pickTonight(person: PersonId, lately: (string | undefined)[], roll: number): Tonight;
export function pickTonight(person: string, lately: (string | undefined)[], roll: number): Tonight | undefined;
export function pickTonight(person: string, lately: (string | undefined)[], roll: number): Tonight | undefined {
  const all = TONIGHT.filter((t) => t.person === person), fresh = all.filter((t) => !lately.slice(0, 3).includes(t.id));
  return fresh[Math.min(fresh.length - 1, Math.floor(roll * fresh.length))];
}

/** They're after what's written on it, or what it's called. */
const NAMED = /\b(names?|named|naming|called|call|who|who's|whose|sign(ed|s)?|written|write|wrote|says?|said|read|put|under|engraved|iced|printed|typed|stitched|first|top|bottom|chair(ing)?|on (it|the|your|that|his|my))\b/i;
/** What's in it, what it costs, how it's going: that's only chat. */
const ONLY_CHAT = /\b(about|prizes?|how (much|many|long|big|far|heavy|old|did|is|are|was|do you make)|why|when|where did|who (else )?(makes?|made|won|wins|bought|eats?|lost|dropped|taught|helped)|what('s| is| are) (in|inside|it for|that for|the prize)|taste|heavy|can i (have|hold|try|see|buy)|is it|are you|do you|did you|have you|was it|cold|warm)\b/i;
const ASKING = /\b(what|who|who's|whose|which|read)\b/i;
/** "How much is on your sponsor form?" is about the kettle. */
export const chatsTonight = (tonight: Tonight, said: string): boolean => tonight.words.test(said) && ONLY_CHAT.test(said) && !asksTonight(tonight, said) && !/\bnames?\b|\bparcel|\bmug\b/i.test(said);
/** Is this the new way in? Settled here, never by the AI. */
export function asksTonight(tonight: Tonight, said: string): boolean {
  return said.split(/(?<=[.?!])\s+/).some((part) => tonight.words.test(part) && NAMED.test(part) && ASKING.test(part) && !BLUNT.test(part) && !/\bmy name\b/i.test(part) && (!ONLY_CHAT.test(part) || /\b(your|whose) name\b|\bnamed after\b|\bwhat did you (call|name|put|write)\b/i.test(part)));
}
