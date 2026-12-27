import { defineSchema, defineTable } from "convex/server";
import { v, type VUnion } from "convex/values";
import { CAST_IDS } from "../shared/cast.ts";
import { FACES, HAIRS, HATS, HEADS, HOLDS, PETS, STEPS, TOPS } from "../shared/guest.ts";

export const person = v.union(v.literal("neighbour"), v.literal("gym"), v.literal("boss"));
export const who = v.union(person, v.literal("guest"));
export const mood = v.union(v.literal("warm"), v.literal("chatty"), v.literal("proud"), v.literal("puzzled"), v.literal("suspicious"), v.literal("hurt"), v.literal("delighted"));
export const line = v.object({ who: v.union(v.literal("you"), v.literal("them")), text: v.string(), mood: v.optional(mood) });
export const how = v.union(v.literal("right"), v.literal("wrong"), v.literal("caught"), v.literal("silent"));
export const phase = v.union(v.literal("waiting"), v.literal("door"), v.literal("introduce"), v.literal("over"));
export const speaker = v.union(person, v.literal("partner"));
/** Anybody with a voice, and that's the cast too. */
export const voiced = v.union(speaker, ...CAST_IDS.map((id) => v.literal(id)));
/** One thing somebody noticed. `what` is off one of our own lists, or a word from the news. Never what a player typed. */
export const fact = v.object({
  from: person, what: v.string(),
  kind: v.union(v.literal("called"), v.literal("close"), v.literal("right"), v.literal("caught"), v.literal("silent"), v.literal("trick"), v.literal("keen"), v.literal("story"), v.literal("about")),
});
/** The same from anybody, made up or not, and what you've let slip as well: an excuse, a pet, a trip. See shared/known.ts. */
export const noticed = v.object({
  from: who, what: v.string(), guest: v.optional(v.object({ title: v.string(), they: v.union(v.literal("he"), v.literal("she"), v.literal("they")) })),
  kind: v.union(fact.fields.kind, v.literal("excuse"), v.literal("has"), v.literal("loves"), v.literal("hates"), v.literal("trip")),
});
/** What moved the clock. The words and the seconds are in shared/arrival.ts. */
export const twistKind = v.union(v.literal("dropped"), v.literal("gnome"), v.literal("gate"), v.literal("dancing"), v.literal("running"), v.literal("sliding"));
export const twist = v.object({ at: v.number(), seconds: v.number(), kind: twistKind });
/** Something true off a real page, and something made up. See shared/twos.ts. `boxes` is where the true one is in the photo. */
export const box = v.object({ x: v.number(), y: v.number(), w: v.number(), h: v.number() });
export const two = { fact: v.string(), fib: v.string(), url: v.string(), boxes: v.array(box), shot: v.optional(v.id("_storage")) };
export const mode = v.union(v.literal("solo"), v.literal("friend"));

/** One of these words, and nothing else. */
const oneOf = <T extends string>(list: readonly T[]) => v.union(...list.map((x) => v.literal(x))) as unknown as VUnion<T, [], "required", never>;
/** One of these numbers: nought up to, and not including, `n`. */
const under = <N extends number>(n: number) => v.union(...Array.from({ length: n }, (_, i) => v.literal(i))) as unknown as VUnion<N, [], "required", never>;
export const guestLook = v.object({
  head: oneOf(HEADS), hair: oneOf(HAIRS), hat: oneOf(HATS), face: oneOf(FACES), top: oneOf(TOPS), holds: oneOf(HOLDS), pet: oneOf(PETS),
  skin: under<0 | 1 | 2 | 3 | 4 | 5>(6), hairColour: under<0 | 1 | 2 | 3 | 4 | 5>(6), topColour: under<0 | 1 | 2 | 3 | 4 | 5 | 6 | 7>(8), love: v.optional(v.string()),
});
/** What a phone's told about them. */
export const guestSeen = v.object({ title: v.string(), line: v.string(), they: oneOf(["he", "she", "they"]), look: guestLook });
/** For the end of a round. It says which is true, so it never goes to a phone. */
export const quiz = v.object({ fact: v.string(), fib: v.string(), url: v.string() });
export const truth = v.object({ text: v.string(), site: v.string(), url: v.string() });
/** And all of them. The same shape as shared/guest.ts. */
export const guest = v.object({
  ...guestSeen.fields, voice: v.string(), name: v.string(), manner: v.string(), bits: v.array(v.string()), hellos: v.array(v.string()), openers: v.array(v.string()),
  mess: v.optional(v.object({ tell: v.string(), hello: v.string(), worse: v.string(), worst: v.string(), after: v.string() })),
  places: v.array(v.object({ place: v.string(), trick: oneOf(["label", "call", "sign"]), hint: v.string() })),
  cards: v.object({ right: v.array(v.string()), wrong: v.array(v.string()), caught: v.array(v.string()), silent: v.array(v.string()) }),
  fact: v.optional(truth),
});
/** When it says no, kindly, and who it suggests. */
export const sorry = v.object({ say: v.string(), instead: v.string() });
export const guestStep = oneOf(STEPS);

export default defineSchema({
  /** One go at one front door, from the first hello to how it ended. */
  doors: defineTable({
    code: v.string(),
    mode,
    person: who,
    /** Somebody made up, all of them, so the round's the same whatever happens to them after. Then where they live, for sending them round. */
    guest: v.optional(guest),
    from: v.optional(v.string()),
    name: v.optional(v.string()), // the secret. A friend's isn't picked till they turn up
    you: v.string(), // the key in the player's browser
    them: v.optional(v.string()), // and in the friend's
    phase,
    endsAt: v.optional(v.number()),
    /** Stopped till then: they're thinking, or saying it. `endsAt` already allows for it. */
    resumes: v.optional(v.number()),
    /** When the clock was last set, and how many seconds they were given for the chat. */
    setAt: v.optional(v.number()),
    timed: v.optional(v.boolean()), // it's going, its clock's in the component, and those three are a copy. Not on rounds from before it was
    total: v.optional(v.number()),
    /** They said they'd got it before the time was up. This is when it would have been, in case they change their mind. */
    before: v.optional(v.number()),
    /** How many seconds that left. */
    spare: v.optional(v.number()),
    busy: v.optional(v.number()), // when they were last heard talking or typing, near the end of saying the name
    grace: v.optional(v.boolean()), // and they've had their extra seconds for it
    /** The name they started to say, once a round, and whether he lit up. `again`: they'd let go or pressed Enter, and get one more go. */
    fall: v.optional(v.object({ first: v.string(), warm: v.boolean(), again: v.boolean(), since: v.number() })),
    twist: v.optional(twist),
    /** What they're up to, from shared/tonight.ts. */
    tonight: v.optional(v.string()),
    /** What they said to this player in their last three rounds, so it isn't said again. Gone as the round ends. */
    past: v.optional(v.array(v.string())),
    suspicion: v.number(),
    lines: v.array(line), // never more than MAX_LINES
    goes: v.number(),
    thinking: v.optional(v.number()), // which go they're answering, so an old answer can't land on a newer one
    tricks: v.optional(v.any()), // on games from before the gossip
    clues: v.optional(v.array(v.string())), // for the notepad: "Starts with M"
    tells: v.optional(v.array(v.string())), // what you said each time an eyebrow went up
    paper: v.optional(v.object({ text: v.string(), site: v.string(), url: v.string(), picture: v.optional(v.id("_storage")) })), // today's story, in solo games
    turned: v.optional(v.array(v.string())), // stories they've already had this round, once they've turned the page
    // Gossip: how much they've passed on this game, the tricks they've been warned about, and whether somebody's put in a good word.
    heard: v.optional(v.number()),
    wary: v.optional(v.array(v.string())),
    slack: v.optional(v.boolean()),
    free: v.optional(v.number()), // the last go they let go, so the meter can say so
    wondering: v.optional(v.boolean()), // too many questions in a row, and not enough chat
    /** They've rung the next one up about you, and what they said. Gone once it's been brought up. */
    rang: v.optional(v.object({ to: person, fact, gossip: v.id("gossip"), told: v.optional(v.boolean()) })),
    forgotten: v.optional(v.boolean()), // you've made the street forget, so this one's not held against you
    memories: v.optional(v.array(v.string())), // the wrong name you used last time, if it's them again. Never sent to a phone
    /** The recordings for the line they've just said, in order, with a gap for each that's still being made. After the last line, it's what they say as it ends. */
    voice: v.optional(v.object({ line: v.number(), files: v.array(v.union(v.id("_storage"), v.null())), coming: v.boolean() })),
    /** Somebody ended it themselves: asked to be told, or just went. */
    quit: v.optional(v.object({ by: v.union(v.literal("you"), v.literal("them")), told: v.boolean() })),
    /** For the end: the line that let the name out, as the AI wrote it, with its gap. Or that it was one of ours, or that you said it first. */
    gap: v.optional(v.object({ by: v.union(v.literal("ai"), v.literal("us"), v.literal("you")), line: v.optional(v.string()) })),
    /** The quiz at the end. `first` is whether the true one's on top, and `pick` is the one they tapped. Which is which stays here till then. */
    two: v.optional(v.object({ ...two, first: v.boolean(), pick: v.optional(v.union(v.literal(0), v.literal(1))) })),
    thrown: v.optional(v.number()), // how many of the AI's lines our checks wouldn't have
    /** The same for your partner, who only ever says two things. */
    aside: v.optional(v.object({ line: v.number(), text: v.string(), files: v.array(v.union(v.id("_storage"), v.null())), coming: v.boolean() })),
    ending: v.optional(v.object({ how, called: v.union(v.string(), v.null()), first: v.optional(v.string()) })),
  })
    .index("by_code", ["code"])
    .index("by_you", ["you"])
    .index("by_timed", ["timed"]),

  /** Christmas cards. They belong to a browser, and anybody with the link can see one. */
  cards: defineTable({
    key: v.string(),
    code: v.string(),
    person: who,
    guest: v.optional(guestSeen),
    name: v.string(),
    called: v.union(v.string(), v.null()),
    how,
    message: v.string(),
    goes: v.number(),
    at: v.number(),
    spare: v.optional(v.number()),
    first: v.optional(v.string()), // what they called them before they changed their mind
    pause: v.optional(v.number()), // seconds of silence before the name
    extra: v.optional(v.number()), // how much longer than usual they were given
    front: v.optional(v.number()), // which picture, from shared/fronts.ts. Older cards all have the first
  })
    .index("by_key", ["key"])
    .index("by_code", ["code"]),

  /** A few light things from today's news, for people to chat about on the doorstep. */
  news: defineTable({
    day: v.string(),
    lines: v.array(v.string()),
    sources: v.array(v.string()), // one for each line
    pictures: v.optional(v.array(v.union(v.id("_storage"), v.null()))), // and so are these
    twos: v.optional(v.array(v.object(two))), // the day's true ones and made-up ones. Their photos go when the day does
    at: v.number(),
  }).index("by_day", ["day"]),

  /** What each of them noticed about a player. `sent` means Supermemory has a copy to delete too. See memory.ts. */
  /** `to` is who's been told, and at which door. */
  gossip: defineTable({ key: v.string(), fact: noticed, sent: v.boolean(), told: v.boolean(), to: v.optional(v.object({ door: v.id("doors"), person: who, title: v.optional(v.string()) })) }).index("by_key", ["key"]),

  /** An answer he's started on before you've let go of the button. It counts for nothing till you've really said those words, and it's gone in a minute. */
  ahead: defineTable({ doorId: v.id("doors"), go: v.number(), gist: v.string(), /** The answer, once he's got one. Never leaves the server: it can have his name in it. */ got: v.optional(v.string()), failed: v.optional(v.boolean()) })
    .index("by_door_and_go", ["doorId", "go"]),

  /** Recordings of things they say. The hash is of the person, voice and words, and never leaves the server. See speech.ts. */
  clips: defineTable({ hash: v.string(), person: voiced, file: v.id("_storage"), keep: v.boolean(), used: v.number() })
    .index("by_hash", ["hash"])
    .index("by_keep_and_used", ["keep", "used"]),

  /** People somebody's made up: "My dentist. Really into ferrets." See guests.ts. */
  guests: defineTable({
    code: v.string(), // for the link
    key: v.string(), // whoever made them
    words: v.optional(v.string()), // what they said. Gone as soon as there's a knock
    topic: v.string(), // only what they love
    state: v.union(v.literal("making"), v.literal("ready"), v.literal("sorry")),
    steps: v.array(v.object({ step: guestStep, at: v.number() })), // each goes in when it's really happened
    began: v.number(),
    guest: v.optional(guest),
    fact: v.optional(truth),
    quiz: v.optional(quiz),
    looking: v.optional(v.boolean()), // Firecrawl's still on it, so whoever answers the door gets the paper when it comes
    sorry: v.optional(sorry),
    standin: v.optional(v.boolean()), // they didn't come out in time, so it's one of ours
    work: v.optional(v.string()),
    shared: v.optional(v.boolean()),
    beat: v.optional(v.number()), // the maker's quickest right answer when they sent them, in seconds. The only thing a friend's told about them
    hidden: v.optional(v.boolean()), // somebody reported them
    until: v.number(),
  })
    .index("by_code", ["code"])
    .index("by_until", ["until"]),

  /** What Firecrawl found about something people love, for a month, so the next one who loves it costs nothing. No fact means we looked, and there wasn't a good one. */
  facts: defineTable({ topic: v.string(), way: v.optional(v.number()), fact: v.optional(truth), quiz: v.optional(quiz), until: v.number() }).index("by_topic", ["topic"]).index("by_until", ["until"]),

  /** What the street's been calling them, a few rows for each person each day. See lib/street.ts for why it's a few. */
  street: defineTable({ day: v.string(), person, part: v.number(), played: v.number(), right: v.number(), names: v.record(v.string(), v.number()) })
    .index("by_person_day_part", ["person", "day", "part"]),

  /** Deletions Supermemory still owes us, oldest first. Only a scrambled space and an id, nothing about anybody. */
  owed: defineTable({ space: v.string(), note: v.string(), last: v.boolean() }).index("by_space", ["space"]),
});
