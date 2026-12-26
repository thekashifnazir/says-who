/**
 * True things we've looked up already, so most people never cost a search. Each was checked by hand against its page on 26 December 2026.
 * `quote` is the page's own words, and tests/truth.test.ts makes sure the line doesn't say any more than they do.
 */
import type { Truth } from "./truth.ts";

type Known = { /** Whole words that mean it's this. */ is: string; text: string; page: string; quote: string };
export const FACTS: Known[] = [
  // The five who are always in.
  { is: "ferrets?", text: "A group of ferrets is known as a business.", page: "Ferret", quote: "A group of ferrets is known as a \"business\", or historically as a \"busyness\"." },
  { is: "operas?|opera singing", text: "The word opera is Italian, and it just means work.", page: "Opera", quote: "The Italian word opera means \"work\", both in the sense of the labour done and the result produced." },
  { is: "drones?", text: "In drone racing, the pilots only see what the drone sees.", page: "Drone_racing", quote: "FPV (first-person view) camera means pilots see only what the drone sees. Racing drones are designed for speed and agility." },
  { is: "baking|bak(?:es|ing) cakes?|cakes?|gingerbread", text: "The tradition of making gingerbread houses started in Germany in the early 1800s.", page: "Gingerbread_house", quote: "The tradition of making decorated gingerbread houses started in Germany in the early 1800s." },
  { is: "crosswords?|puzzles?", text: "The first crosswords with strictly cryptic clues appeared in the 1920s.", page: "Crossword", quote: "The first crosswords with strictly cryptic clues appeared in the 1920s" },
  // What people are most often into.
  { is: "trains?|(?:model )?railways?|trainspotting", text: "The world's oldest working model railway was designed to train signalmen.", page: "Rail_transport_modelling", quote: "The world's oldest working model railway is a model designed to train signalmen" },
  { is: "pigeons?|pigeon racing", text: "Racing pigeons have done flights as long as 1,100 miles.", page: "Homing_pigeon", quote: "Flights as long as 1,800 km (1,100 miles) have been recorded by birds in competitive homing pigeon racing" },
  { is: "karate|martial arts", text: "Karate used to be written as Chinese hand, and now it's empty hand.", page: "Karate", quote: "In 1933, the Japanese character for karate was altered to a homophone. Thus, \"Chinese hand\" was replaced with \"empty hand.\"" },
  { is: "ballroom(?: dancing)?|dancing", text: "The word ballroom comes from a Latin word that means to dance.", page: "Ballroom_dance", quote: "The term ballroom dancing is derived from the word ball which in turn originates from the Latin word ballare which means 'to dance'" },
  { is: "knitting|crochet(?:ing)?|wool|yarn", text: "There's street art made of knitted yarn instead of paint or chalk.", page: "Yarn_bombing", quote: "a type of graffiti or street art that employs colorful displays of knitted or crocheted yarn or fibre rather than paint or chalk" },
  { is: "gardening|gardens?|allotments?|vegetables|marrows", text: "The size of an allotment is still often quoted in square rods.", page: "Allotment_(gardening)", quote: "Allotment sizes are often quoted in square rods" },
  { is: "fishing|angling", text: "People have been going fishing for about 40,000 years.", page: "Fishing", quote: "Fishing is an ancient practice that dates back to at least the beginning of the Upper Paleolithic period about 40,000 years ago." },
  { is: "football|five-a-side", text: "There are about 250 million football players in over 200 countries.", page: "Association_football", quote: "With an estimated 250 million players active in over 200 countries and territories, it is the world's most popular sport." },
  { is: "cricket", text: "A test match can be played over five days and still end in a draw.", page: "Cricket", quote: "Test matches are played over five days and first-class over three to four days; in all of these matches, the teams are allotted two innings each and the draw is a valid result." },
  { is: "golf|golfing", text: "The oldest golf course in the world is in East Lothian in Scotland.", page: "Golf", quote: "Golf is documented as being played on Musselburgh Links, East Lothian, Scotland as early as 2 March 1672, which is certified as the oldest golf course in the world by Guinness World Records." },
  { is: "chess", text: "Each side in chess has sixteen pieces, and eight of them are pawns.", page: "Chess", quote: "each control sixteen pieces: one king, one queen, two rooks, two bishops, two knights, and eight pawns" },
  { is: "bird ?watching|birds?|birding|twitching", text: "The first recorded use of the word birdwatcher was in 1712.", page: "Birdwatching", quote: "The first recorded use of the term birdwatcher was in 1712" },
  { is: "cycling|bikes?|bicycles?", text: "There are more than 1 billion bicycles in the world.", page: "Bicycle", quote: "By the early 21st century, there were more than 1 billion bicycles." },
  { is: "cats?|kittens?", text: "Cats sleep for about 13 or 14 hours a day.", page: "Cat", quote: "The daily duration of sleep varies, usually between 12 and 16 hours, with 13 to 14 being the average." },
  { is: "dogs?|pupp(?:y|ies)|dog walking", text: "Dogs have powerful jaws with about 42 teeth in them.", page: "Dog", quote: "They also have powerful jaws containing about 42 teeth, and well-developed senses of smell, hearing, and sight." },
  { is: "(?:honey ?)?bees?|bee ?keeping|honey", text: "Honey bees do a dance that says where the flowers are.", page: "Honey_bee", quote: "They also rely on a sophisticated dance language that conveys information about the distance and direction to a specific location (typically a nutritional source, e.g., flowers or water)." },
  { is: "cheeses?|cheese making|cheese rolling", text: "They roll a cheese down a hill in Gloucestershire, and people race after it.", page: "Cooper's_Hill_Cheese-Rolling_and_Wake", quote: "an annual event held on the Spring Bank Holiday at Cooper's Hill in Brockworth, Gloucestershire. From the top of Cooper's Hill, a 7–9-pound (3–4-kilogram) round of Double Gloucester cheese is sent rolling down the hill. Competitors then start racing down the hill after the cheese." },
  { is: "magic|magic tricks|conjuring|card tricks", text: "There's a magic library in London, and it's the largest in Europe.", page: "Magic_(illusion)", quote: "In London, England, there is The Magic Circle, which houses the largest magic library in Europe." },
  { is: "darts", text: "The highest score with three darts is 180, and it's known as a ton 80.", page: "Darts", quote: "The highest score possible with three darts is 180, commonly known as a \"ton 80\"" },
  { is: "snooker|pool|billiards", text: "Snooker is played with 22 balls, and 15 of them are red.", page: "Snooker", quote: "the game is played with 22 balls: a white cue ball, 15 reds and six colours" },
  { is: "stamps?|stamp collecting", text: "The first stamps didn't need to show which country they were from.", page: "Penny_Black", quote: "The first stamps did not need to show the issuing country, so no country name was included on them." },
  { is: "pottery|ceramics|pots", text: "Pottery is one of the oldest things that humans ever invented.", page: "Pottery", quote: "Pottery is one of the oldest human inventions" },
  { is: "horses?|horse riding|riding|ponies|dressage", text: "Horses are able to sleep standing up as well as lying down.", page: "Horse", quote: "horses are able to sleep both standing up and lying down" },
  { is: "tea|cups of tea|teapots?", text: "Tea is the most widely consumed drink in the world, after plain water.", page: "Tea", quote: "After plain drinking water, tea is the most widely consumed beverage in the world." },
  { is: "astronomy|stars|stargazing|telescopes?|planets", text: "Astronomy is one of the few sciences where amateurs play an active role.", page: "Astronomy", quote: "Astronomy is one of the few sciences in which amateurs play an active role." },
  { is: "bell ?ringing|bells|church bells", text: "Ringing every possible change on 12 bells would take over thirty years.", page: "Change_ringing", quote: "An extent on 12 bells would take over thirty years. Change ringing" },
];

/** What we already know about it, if it's nothing but that: "old trains" is, and "train robberies" isn't. */
export function knownFact(topic: string): Truth | null {
  const about = topic.toLowerCase().replace(/^(?:the|a|an|old|his|her|their|really|playing|watching|collecting|racing|keeping|making|doing|growing|breeding)\s+/g, "").trim();
  const found = FACTS.find((f) => new RegExp(`^(?:${f.is})$`).test(about) || new RegExp(`^(?:${f.is})$`).test(topic.toLowerCase().trim()));
  return found ? { text: found.text, site: "en.wikipedia.org", url: `https://en.wikipedia.org/wiki/${encodeURI(found.page)}` } : null;
}
