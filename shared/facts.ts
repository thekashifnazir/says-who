/**
 * True things we've looked up already, so most people never cost a search. Each was checked by hand against its page on 26 December 2026.
 * `quote` is the page's own words, and tests/truth.test.ts makes sure the line doesn't say any more than they do.
 */
import type { Truth } from "./truth.ts";
import type { Two } from "./twos.ts";

type Known = { /** Whole words that mean it's this. */ is: string; text: string; page: string; quote: string;
  /** For "one of these is true" at the end: something else that's true, because they've just heard the first one, the page's words for it, and one that's made up. */ quiz?: { fact: string; quote: string; fib: string } };
export const FACTS: Known[] = [
  // The five who are always in.
  { is: "ferrets?", text: "A group of ferrets is known as a business.", page: "Ferret", quote: "A group of ferrets is known as a \"business\", or historically as a \"busyness\".",
    quiz: { fact: "Excited ferrets do a dance of sideways hops and bump into nearby things.", quote: "If excited, they may perform a behavior called the \"weasel war dance\", characterized by frenzied sideways hops, leaps and bumping into nearby objects.", fib: "Ferrets always queue for dinner in order of how tidy they are." } },
  { is: "operas?|opera singing", text: "The word opera is Italian, and it just means work.", page: "Opera", quote: "The Italian word opera means \"work\", both in the sense of the labour done and the result produced.",
    quiz: { fact: "The words of an opera are known as the libretto, which means small book.", quote: "The words of an opera are known as the libretto (meaning \"small book\").", fib: "The high notes in an opera are kept in a cupboard between shows." } },
  { is: "drones?", text: "In drone racing, the pilots only see what the drone sees.", page: "Drone_racing", quote: "FPV (first-person view) camera means pilots see only what the drone sees. Racing drones are designed for speed and agility.",
    quiz: { fact: "Racing drones are designed for speed, and video ones are more for hovering.", quote: "Racing drones are designed for speed and agility, as opposed to photography and video drones which are focused more on hovering and stable filming.", fib: "Drones fly in circles when they can't remember where they left the kettle." } },
  { is: "baking|bak(?:es|ing) cakes?|cakes?|gingerbread", text: "The tradition of making gingerbread houses started in Germany in the early 1800s.", page: "Gingerbread_house", quote: "The tradition of making decorated gingerbread houses started in Germany in the early 1800s.",
    quiz: { fact: "German bakers began baking gingerbread houses after a fairy tale was published.", quote: "After this book was published, German bakers began baking ornamented fairy-tale houses of lebkuchen (gingerbread).", fib: "Gingerbread houses always get cross when nobody rings the doorbell." } },
  { is: "crosswords?|puzzles?", text: "The first crosswords with strictly cryptic clues appeared in the 1920s.", page: "Crossword", quote: "The first crosswords with strictly cryptic clues appeared in the 1920s",
    quiz: { fact: "The phrase cross word puzzle was first written in 1862.", quote: "The phrase \"cross word puzzle\" was first written in 1862", fib: "The black squares in a crossword are where the letters go to sleep." } },
  // What people are most often into.
  { is: "trains?|(?:model )?railways?|trainspotting", text: "The world's oldest working model railway was designed to train signalmen.", page: "Rail_transport_modelling", quote: "The world's oldest working model railway is a model designed to train signalmen",
    quiz: { fact: "The world's largest model railroad is in Hamburg in Germany.", quote: "The world's largest model railroad is the Miniatur Wunderland in Hamburg, Germany", fib: "Model trains go quietly at night because the tiny passengers are asleep." } },
  { is: "pigeons?|pigeon racing", text: "Racing pigeons have done flights as long as 1,100 miles.", page: "Homing_pigeon", quote: "Flights as long as 1,800 km (1,100 miles) have been recorded by birds in competitive homing pigeon racing",
    quiz: { fact: "Homing pigeons fly at around 60 miles per hour over moderate distances.", quote: "Homing pigeons' average flying speed over moderate 965 km (600 miles) distances is around 97 km/h (60 miles per hour)", fib: "Homing pigeons stop halfway to ask a seagull for directions." } },
  { is: "karate|martial arts", text: "Karate used to be written as Chinese hand, and now it's empty hand.", page: "Karate", quote: "In 1933, the Japanese character for karate was altered to a homophone. Thus, \"Chinese hand\" was replaced with \"empty hand.\"" },
  { is: "ballroom(?: dancing)?|dancing", text: "The word ballroom comes from a Latin word that means to dance.", page: "Ballroom_dance", quote: "The term ballroom dancing is derived from the word ball which in turn originates from the Latin word ballare which means 'to dance'" },
  { is: "knitting|crochet(?:ing)?|wool|yarn", text: "There's street art made of knitted yarn instead of paint or chalk.", page: "Yarn_bombing", quote: "a type of graffiti or street art that employs colorful displays of knitted or crocheted yarn or fibre rather than paint or chalk" },
  { is: "gardening|gardens?|allotments?|vegetables|marrows", text: "The size of an allotment is still often quoted in square rods.", page: "Allotment_(gardening)", quote: "Allotment sizes are often quoted in square rods" },
  { is: "fishing|angling", text: "People have been going fishing for about 40,000 years.", page: "Fishing", quote: "Fishing is an ancient practice that dates back to at least the beginning of the Upper Paleolithic period about 40,000 years ago." },
  { is: "football|five-a-side", text: "There are about 250 million football players in over 200 countries.", page: "Association_football", quote: "With an estimated 250 million players active in over 200 countries and territories, it is the world's most popular sport." },
  { is: "cricket", text: "A test match can be played over five days and still end in a draw.", page: "Cricket", quote: "Test matches are played over five days and first-class over three to four days; in all of these matches, the teams are allotted two innings each and the draw is a valid result." },
  { is: "golf|golfing", text: "The oldest golf course in the world is in East Lothian in Scotland.", page: "Golf", quote: "Golf is documented as being played on Musselburgh Links, East Lothian, Scotland as early as 2 March 1672, which is certified as the oldest golf course in the world by Guinness World Records.",
    quiz: { fact: "The Open is the world's oldest golf tournament, first played in 1860.", quote: "the world's oldest golf tournament, is The Open Championship, also known as The Open, which was first played in 1860", fib: "Golf balls have dimples because they're always smiling at something." } },
  { is: "chess", text: "Each side in chess has sixteen pieces, and eight of them are pawns.", page: "Chess", quote: "each control sixteen pieces: one king, one queen, two rooks, two bishops, two knights, and eight pawns" },
  { is: "bird ?watching|birds?|birding|twitching", text: "The first recorded use of the word birdwatcher was in 1712.", page: "Birdwatching", quote: "The first recorded use of the term birdwatcher was in 1712" },
  { is: "cycling|bikes?|bicycles?", text: "There are more than 1 billion bicycles in the world.", page: "Bicycle", quote: "By the early 21st century, there were more than 1 billion bicycles." },
  { is: "cats?|kittens?", text: "Cats sleep for about 13 or 14 hours a day.", page: "Cat", quote: "The daily duration of sleep varies, usually between 12 and 16 hours, with 13 to 14 being the average.",
    quiz: { fact: "Cats have dozens of movable whiskers, and most of them are on their faces.", quote: "cats have dozens of movable whiskers (vibrissae) over their body, most prominently on their faces", fib: "Cats hold a short meeting each night to choose the best chair." } },
  { is: "dogs?|pupp(?:y|ies)|dog walking", text: "Dogs have powerful jaws with about 42 teeth in them.", page: "Dog", quote: "They also have powerful jaws containing about 42 teeth, and well-developed senses of smell, hearing, and sight." },
  { is: "(?:honey ?)?bees?|bee ?keeping|honey", text: "Honey bees do a dance that says where the flowers are.", page: "Honey_bee", quote: "They also rely on a sophisticated dance language that conveys information about the distance and direction to a specific location (typically a nutritional source, e.g., flowers or water).",
    quiz: { fact: "There are roughly 20,000 known species of bees.", quote: "the roughly 20,000 known species of bees", fib: "Bees take their shoes off before they go into the hive." } },
  { is: "cheeses?|cheese making|cheese rolling", text: "They roll a cheese down a hill in Gloucestershire, and people race after it.", page: "Cooper's_Hill_Cheese-Rolling_and_Wake", quote: "an annual event held on the Spring Bank Holiday at Cooper's Hill in Brockworth, Gloucestershire. From the top of Cooper's Hill, a 7–9-pound (3–4-kilogram) round of Double Gloucester cheese is sent rolling down the hill. Competitors then start racing down the hill after the cheese.",
    quiz: { fact: "The first person down the hill wins the cheese, even though it's never actually caught.", quote: "The first person over the finish line at the bottom of the hill wins the cheese, even though the cheese is never actually caught.", fib: "The cheese trains for the race all winter on a gentle slope." } },
  { is: "magic|magic tricks|conjuring|card tricks", text: "There's a magic library in London, and it's the largest in Europe.", page: "Magic_(illusion)", quote: "In London, England, there is The Magic Circle, which houses the largest magic library in Europe." },
  { is: "darts", text: "The highest score with three darts is 180, and it's known as a ton 80.", page: "Darts", quote: "The highest score possible with three darts is 180, commonly known as a \"ton 80\"" },
  { is: "snooker|pool|billiards", text: "Snooker is played with 22 balls, and 15 of them are red.", page: "Snooker", quote: "the game is played with 22 balls: a white cue ball, 15 reds and six colours",
    quiz: { fact: "A snooker table has six pockets, with one at each corner.", quote: "with six pockets: one at each corner and one in the middle of each long side", fib: "The brown ball only joined snooker because the others were lonely." } },
  { is: "stamps?|stamp collecting", text: "The first stamps didn't need to show which country they were from.", page: "Penny_Black", quote: "The first stamps did not need to show the issuing country, so no country name was included on them.",
    quiz: { fact: "The first stamps were issued on 1 May 1840, but not valid for use until 6 May.", quote: "It was first issued in the United Kingdom on 1 May 1840 but was not valid for use until 6 May.", fib: "The first stamps were ticklish, so everybody had to lick them gently." } },
  { is: "pottery|ceramics|pots", text: "Pottery is one of the oldest things that humans ever invented.", page: "Pottery", quote: "Pottery is one of the oldest human inventions" },
  { is: "horses?|horse riding|riding|ponies|dressage", text: "Horses are able to sleep standing up as well as lying down.", page: "Horse", quote: "horses are able to sleep both standing up and lying down",
    quiz: { fact: "There are more than 300 breeds of horse in the world.", quote: "More than 300 horse breeds exist worldwide", fib: "Horses can't pass a hedge without giving it marks out of ten." } },
  { is: "tea|cups of tea|teapots?", text: "Tea is the most widely consumed drink in the world, after plain water.", page: "Tea", quote: "After plain drinking water, tea is the most widely consumed beverage in the world.",
    quiz: { fact: "The first record of tea in English came from a letter written in 1615.", quote: "The first record of tea in English came from a letter written by Richard Wickham, who ran an East India Company office in Japan, writing to a merchant in Macao requesting \"the best sort of chaw\" in 1615.", fib: "Tea bags have a string so they don't wander off in the night." } },
  { is: "astronomy|stars|stargazing|telescopes?|planets", text: "Astronomy is one of the few sciences where amateurs play an active role.", page: "Astronomy", quote: "Astronomy is one of the few sciences in which amateurs play an active role." },
  { is: "bell ?ringing|bells|church bells", text: "Ringing every possible change on 12 bells would take over thirty years.", page: "Change_ringing", quote: "An extent on 12 bells would take over thirty years. Change ringing" },
];

const known = (topic: string): Known | undefined => {
  const about = topic.toLowerCase().replace(/^(?:the|a|an|old|his|her|their|really|playing|watching|collecting|racing|keeping|making|doing|growing|breeding)\s+/, "").trim();
  return FACTS.find((f) => new RegExp(`^(?:${f.is})$`).test(about) || new RegExp(`^(?:${f.is})$`).test(topic.toLowerCase().trim()));
};
const at = (f: Known) => `https://en.wikipedia.org/wiki/${encodeURI(f.page)}`;
/** What we already know about it, if it's nothing but that: "old trains" is, and "train robberies" isn't. */
export function knownFact(topic: string): Truth | null { const f = known(topic); return f ? { text: f.text, site: "en.wikipedia.org", url: at(f) } : null; }
/** All the pairs we've checked by hand, for when there's nothing fresher. */
export const QUIZZES: Two[] = FACTS.flatMap((f) => (f.quiz ? [{ fact: f.quiz.fact, fib: f.quiz.fib, url: at(f) }] : []));
/** And something else that's true, with something that isn't. */
export function knownQuiz(topic: string): Two | null { const f = known(topic); return f?.quiz ? { fact: f.quiz.fact, fib: f.quiz.fib, url: at(f) } : null; }
