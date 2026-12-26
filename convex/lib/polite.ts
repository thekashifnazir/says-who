import { ordinary } from "./street.ts";

/** Rude wherever they turn up, then words that are only rude by themselves, so nobody called Shital or Scunthorpe minds. */
const ANYWHERE = /fuck|fuk|(?<!s)cunt|wank|nigg|twat|bollock|fagg|dickhead|cocksuck|bellend|hitler|paedo|pedoph|masturbat/;
const ALONE = /^(shit|shite|shitty|shithead|shitface|bullshit|arse|arsehole|arses?|ass|asshole|bastard|bitch|bitches|slut|slag|whore|prick|cock|cocks|dick|dicks|knob|knobhead|tit|tits|titty|penis|vagina|anus|anal|bum|poo|poop|piss|pissed|pissflaps|turd|crap|tosser|minge|fanny|poof|poofter|dyke|tranny|paki|coon|spic|kike|chink|gook|wog|spastic|spaz|retard|mong|nazi|rape|rapist|nonce|porn|sex|sexy|boob|boobs|jizz|cum|spunk|dildo)$/;

/** Anything rude in a whole sentence, even with the letters spaced out. */
export function rude(text: string): boolean {
  const words = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/[a-z]+/g) ?? [];
  return ANYWHERE.test(words.join("")) || words.some((w) => ALONE.test(w));
}

/**
 * What a card or a link says you called them. Anybody can be sent one, so it has to look like a
 * name: one or two words, only letters, and nothing rude. It isn't foolproof, but it stops the obvious.
 */
export function politely(called: string | null): string | null {
  if (!called || ordinary(called)) return called;
  const plain = called.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(), words = plain.split(" ");
  const fine = called.length <= 24 && words.length <= 2 && words.every((w) => /^\p{L}{2,}$/u.test(w)) && !ANYWHERE.test(words.join("")) && ![...words, words.join("")].some((w) => ALONE.test(w));
  return fine ? called : "something else";
}

/** A name your partner can say out loud, or null, and then they just say it's lovely. Only ordinary first names: this one's in a real voice. */
export function aloud(called: string | null): string | null {
  const name = ordinary(called), plain = name?.toLowerCase() ?? "";
  return name && !ALONE.test(plain) && !ANYWHERE.test(plain) ? name : null;
}
