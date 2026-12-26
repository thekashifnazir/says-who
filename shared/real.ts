import type { Clue } from "./ready.ts";

/**
 * What people really do when they've forgotten a name. Each way gets you a different sort of clue, so what you ask is the puzzle:
 * the school register's about how it starts, a rubber stamp's about how long it is, and a coffee cup's about how it sounds.
 * Ours, not the AI's, so they always work and they're instant.
 */
export type Real = { id: string; words: RegExp; clue: Clue; ask: string; says: string[]; /** Once it's been earned. */ slip: string };
export const REAL: Real[] = [
  { id: "register", words: /\b(school |class )?register\b|\balphabetical/i, clue: "letter", ask: "Were you early or late in the register at school?", says: ["It was alphabetical, and I start with a {letter}. I had time to finish my toast first.", "They'd get to {letter}, and that was me. I always said 'here' twice."], slip: "The teacher shouted '{name}!' and I said 'Here, miss.' Every day, for years." },
  { id: "short", words: /\b(name|you)\b.{0,12}\bshort for\b|\bfull version of your name\b|\bshorten your name\b/i, clue: "count", ask: "Is your name short for anything?", says: ["No, that's all of it. It's {count} letters, and I use every one.", "It isn't short for anything. It's {count} letters, start to finish."], slip: "No, it's just {name}. There's no more of it." },
  { id: "misheard", words: /\b(wrong|mishear|misheard|mistake|mix(ed)? (you|it) up|muddle)\b.*\b(name|you|call)|\b(name|you|call)\w*\b.*\b(wrong|misheard|mispronounce|muddled)\b/i, clue: "rhyme", ask: "What do people get your name wrong as?", says: ["It sounds a bit like '{rhyme}', so that's what they write on my coffee. I still drink it.", "On a bad line it sounds a bit like '{rhyme}'. I've stopped correcting them."], slip: "It's hard to get {name} wrong. They manage it, though." },
  { id: "wifi", words: /\b(wi-?fi|hotspot|router)('s)?\b.{0,12}\b(called|named?)\b|\b(name|called)\b.{0,14}\b(wi-?fi|hotspot|router)\b/i, clue: "last", ask: "What's your wifi called?", says: ["It's my name and a number. The name part ends with a {last}.", "It's named after me, so it ends with a {last}, and then there's a lot of numbers."], slip: "It's '{name}'s wifi'. The password's a secret. Well, it's 'password'." },
  { id: "pass", words: /\b(bus|train|travel|rail) ?(pass|card)\b|\b(passport|driving licen[cs]e|id card|photo id)\b/i, clue: "count", ask: "Can I see the photo on your bus pass?", says: ["It's a terrible photo. My name's under it, all {count} letters, and they look better than I do.", "I'm mid-blink. The name's right, though, all {count} letters of it."], slip: "Here. That's me, blinking, and it says {name} underneath." },
  { id: "keyring", words: /\bname\b.{0,24}\b(key ?rings?|souvenirs?|gift shop)\b|\b(key ?rings?|souvenirs?|gift shop)\b.{0,24}\bname\b/i, clue: "letter", ask: "Can you ever find your name on a keyring?", says: ["Only once. It was on the hook marked {letter}, behind a mug.", "I look under {letter}, every time. They've always sold out, or never had any."], slip: "Never. They've got forty Kevins and not one {name}." },
  { id: "famous", words: /\b(famous|celebrit\w+)\b.{0,30}\b(name|called)\b|\b(name|called)\b.{0,30}\b(famous|celebrit\w+)\b/i, clue: "last", ask: "Is there anybody famous with your name?", says: ["Only one, and he played the spoons. Same name as me, right down to the {last} on the end. It ends with a {last}.", "Nobody you'd know. It ends with a {last}, and famous names never seem to."], slip: "Not a single famous {name}. I've been leaving the space open." },
  { id: "meaning", words: /\bname\b.{0,16}\bmean(s|ing)?\b|\bmean(s|ing)? of your name\b|\borigin/i, clue: "letter", ask: "What does your name mean?", says: ["I looked it up in the big book of names, under {letter}. It said 'see also: ladder'.", "It's in the book under {letter}. I stopped reading when it said 'stubborn'."], slip: "The book says {name} means 'he who returns ladders'. I may have written that in." },
  { id: "crossword", words: /\bname\b.{0,24}\b(crossword|scrabble|word ?search)|\b(crossword|scrabble|word ?search)\b.{0,24}\bname\b/i, clue: "count", ask: "How would your name do at Scrabble?", says: ["It's {count} letters, so I'd need a good rack.", "It'd be {count} letters, but they said names don't count. I've not been back."], slip: "They won't allow '{name}'. I've written to them." },
  { id: "called", words: /\bwho shall i say\b|\bwho should i say\b|\bsay (who )?(called|came|popped)\b/i, clue: "letter", ask: "Who shall I say came round?", says: ["Just say {letter}. They'll know.", "Leave a note. Put a big {letter} on it, that'll do."], slip: "Say it was {name}, about the bins. It's usually about the bins." },
];
export const realFor = (said: string): Real | undefined => (/\?|^\s*(show|let)\b/i.test(said) || said.split(" ").length > 3 ? REAL.find((r) => r.words.test(said)) : undefined);

/** Asked for one thing exactly, they get that thing. A real player asked the boss "how many vowels?" twice, and got the letters and a rhyme. */
export const exactly = (said: string): Clue | null => (/\bhow many vowels\b/i.test(said) ? "vowels" : /\b(second|2nd|third|next|first (two|three|few)) letters?\b|\bconsonants?\b/i.test(said) ? "start" : null);
/** They've had the clue that question gets, so it gets the next one they haven't. Nobody should be sent to ask something and come back with nothing. */
export const NEXT: Clue[] = ["last", "rhyme", "count", "letter", "vowels", "start"];
export const MORE: Record<Clue, string[]> = {
  letter: ["Not that I know of. My name starts with a {letter}, if that's any use."], last: ["You'd have to ask somebody else. My name ends with a {last}, I know that much."],
  count: ["I couldn't tell you. My name's {count} letters, I do know that."], rhyme: ["No idea. My name sounds a bit like '{rhyme}', if that helps."],
  vowels: ["I've counted, and my name has {vowels} in it.", "There are {vowels} in my name. I've never needed any more."],
  start: ["It goes {start}... and that's plenty from me.", "I'll give you {start}... and not a letter more."], beats: ["My name's {beats}, if you clap it."],
};
