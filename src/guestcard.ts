import type { Ending, GuestSeen } from "../shared/game";
import { GUEST_FRONTS, loved } from "../shared/guestfronts";
import { at, box, dot, INK, oval, poly, shape, sky, WHITE, type C, type Path } from "./cardart";
import { drawGuest, TOOK } from "./guestart";

/** The three fronts that star whoever you made up. Same rules as the rest: 1080 x 720, and the snow runs down into the white. */

const CORAL = "#ff6f57", SKY = "#83cdff", YELLOW = "#ffe04a", GREEN = "#2f9e5b", LEAF = "#4db56f", BROWN = "#a9683c", TAN = "#e8b27a", PINK = "#ffb3c7", CREAM = "#fff3df", GREY = "#c9d3ea", LILAC = "#c9a2ff";
/** What's behind them goes by their clothes, and never matches. */
const BEHIND = ["#4a6fe3", "#ffc83d", "#ff8fa8", "#c9a2ff", "#ffc83d", "#4a6fe3", "#ff8fa8", "#7a4bd0"];
const line = (c: C, colour: string, wide: number, path: Path) => { c.beginPath(); path(c); c.lineWidth = wide; c.strokeStyle = colour; c.lineCap = c.lineJoin = "round"; c.stroke(); };
const drift = (c: C, a: number, b: number, d: number) => shape(c, WHITE, (p) => { p.moveTo(-20, a); p.quadraticCurveTo(260, a - 40, 540, b); p.quadraticCurveTo(820, b + 34, 1100, d); p.lineTo(1100, 1500); p.lineTo(-20, 1500); });
const eyes = (c: C, x: number, y: number, gap: number, r = 4) => { for (const s of [-1, 1]) dot(c, x + s * gap, y, r); };

/** Small drawings, about 70 across, for anything that comes up a lot. */
const THINGS: Record<string, (c: C) => void> = {
  ferret: (c) => { shape(c, "#f3e2c6", oval(0, 6, 30, 22), 7); for (const s of [-1, 1]) dot(c, s * 20, -16, 10, "#7a5138", 6); shape(c, "#f3e2c6", oval(0, -4, 27, 22), 7); shape(c, "#7a5138", oval(0, -8, 23, 9), 0); for (const s of [-1, 1]) dot(c, s * 10, -8, 5, WHITE); eyes(c, 0, -8, 10, 3); dot(c, 0, 6, 5, PINK, 4); },
  dog: (c) => { shape(c, "#c98a4b", oval(0, 0, 28, 26), 7); for (const s of [-1, 1]) shape(c, "#7a4a2c", oval(s * 27, 0, 9, 20, s * -0.2), 6); shape(c, CREAM, oval(0, 11, 14, 11), 5); eyes(c, 0, -6, 11); shape(c, INK, oval(0, 5, 6, 4), 0); },
  cat: (c) => { shape(c, "#f2a04e", (p) => { p.moveTo(-28, 4); p.lineTo(-27, -32); p.lineTo(-10, -20); p.lineTo(10, -20); p.lineTo(27, -32); p.lineTo(28, 4); p.quadraticCurveTo(24, 28, 0, 28); p.quadraticCurveTo(-24, 28, -28, 4); }, 7); eyes(c, 0, -2, 11); dot(c, 0, 8, 4, PINK, 3); line(c, INK, 3, (p) => { for (const s of [-1, 1]) { p.moveTo(s * 13, 10); p.lineTo(s * 34, 7); p.moveTo(s * 13, 14); p.lineTo(s * 33, 17); } }); },
  bird: (c) => { shape(c, CORAL, poly(-26, 2, -44, -10, -42, 14), 6); shape(c, SKY, oval(0, 0, 28, 23), 7); shape(c, YELLOW, poly(24, -8, 42, -2, 24, 6), 6); dot(c, 12, -7, 5); shape(c, WHITE, oval(-6, 5, 13, 9, 0.3), 5); },
  fish: (c) => { shape(c, "#ff8a3c", poly(-20, 0, -42, -18, -42, 18), 7); shape(c, "#ff8a3c", oval(4, 0, 30, 20), 7); dot(c, 18, -5, 7, WHITE, 4); dot(c, 19, -5, 3); line(c, INK, 4, (p) => p.arc(2, 0, 12, -1, 1)); },
  bee: (c) => { for (const s of [-1, 1]) shape(c, "#eaf4ff", oval(s * 11 - 2, -23, 12, 17, s * 0.4), 6); shape(c, YELLOW, oval(0, 4, 32, 21), 7); for (const x of [-12, 4]) line(c, INK, 8, (p) => { p.moveTo(x, -11); p.lineTo(x, 19); }); eyes(c, 20, 0, 5, 3); },
  horse: (c) => { shape(c, BROWN, (p) => { p.moveTo(-20, 32); p.quadraticCurveTo(-24, -14, -4, -30); p.lineTo(4, -38); p.lineTo(8, -26); p.quadraticCurveTo(22, -14, 34, 4); p.quadraticCurveTo(32, 18, 18, 14); p.quadraticCurveTo(8, 8, 8, 32); p.closePath(); }, 7); line(c, "#5b3420", 9, (p) => { p.moveTo(-18, 22); p.quadraticCurveTo(-22, -12, -4, -28); }); dot(c, 10, -10, 4); },
  bug: (c) => { line(c, INK, 5, (p) => { for (const s of [-1, 1]) for (const y of [-10, 4, 18]) { p.moveTo(s * 20, y); p.lineTo(s * 37, y + 3); } }); shape(c, CORAL, oval(0, 4, 26, 25), 7); dot(c, 0, -21, 12, INK); line(c, INK, 5, (p) => { p.moveTo(0, -18); p.lineTo(0, 28); }); for (const [x, y] of [[-12, -2], [12, -2], [-11, 14], [11, 14]] as const) dot(c, x, y, 4.5); },
  note: (c) => { line(c, INK, 9, (p) => { p.moveTo(-12, 20); p.lineTo(-12, -26); p.lineTo(24, -34); p.lineTo(24, 12); }); line(c, INK, 13, (p) => { p.moveTo(-12, -22); p.lineTo(24, -30); }); for (const [x, y] of [[-21, 21], [15, 13]] as const) shape(c, YELLOW, oval(x, y, 13, 10, -0.3), 7); },
  mic: (c) => at(c, 0, 0, 0.5, () => { shape(c, INK, poly(-8, 0, 8, 0, 5, 42, -5, 42), 5); dot(c, 0, -12, 20, GREY, 7); line(c, INK, 3, (p) => { p.moveTo(-18, -12); p.lineTo(18, -12); p.moveTo(-9, -28); p.lineTo(-9, 4); p.moveTo(9, -28); p.lineTo(9, 4); }); }),
  shoe: (c) => { shape(c, CORAL, (p) => { p.moveTo(-32, -18); p.quadraticCurveTo(-14, -6, -4, -22); p.quadraticCurveTo(10, 2, 34, 6); p.quadraticCurveTo(38, 20, 30, 20); p.lineTo(-32, 20); p.closePath(); }, 7); line(c, WHITE, 7, (p) => { p.moveTo(-28, 14); p.lineTo(30, 14); }); line(c, INK, 4, (p) => { p.moveTo(2, -10); p.lineTo(-6, -2); p.moveTo(11, -4); p.lineTo(4, 4); }); },
  ball: (c) => { dot(c, 0, 0, 30, WHITE, 7); shape(c, INK, (p) => { for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5 - Math.PI / 2; p.lineTo(Math.cos(a) * 11, Math.sin(a) * 11); } p.closePath(); }, 0); line(c, INK, 5, (p) => { for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5 - Math.PI / 2; p.moveTo(Math.cos(a) * 11, Math.sin(a) * 11); p.lineTo(Math.cos(a) * 26, Math.sin(a) * 26); } }); },
  racket: (c) => at(c, 0, 0, 0.6, () => { line(c, INK, 12, (p) => { p.moveTo(0, 14); p.lineTo(0, 42); }); shape(c, CREAM, oval(0, -10, 21, 26), 9); line(c, INK, 2.5, (p) => { for (const k of [-9, 0, 9]) { p.moveTo(k, -30); p.lineTo(k, 10); p.moveTo(-18, k - 10); p.lineTo(18, k - 10); } }); dot(c, 28, 18, 9, YELLOW, 5); }),
  bike: (c) => { for (const x of [-22, 22]) { dot(c, x, 12, 16, WHITE, 7); dot(c, x, 12, 3); } line(c, CORAL, 7, (p) => { p.moveTo(-22, 12); p.lineTo(-8, -14); p.lineTo(14, -14); p.lineTo(0, 12); p.closePath(); p.moveTo(22, 12); p.lineTo(12, -24); }); line(c, INK, 7, (p) => { p.moveTo(-16, -20); p.lineTo(-2, -20); p.moveTo(8, -26); p.lineTo(20, -26); }); },
  train: (c) => { shape(c, CORAL, box(-34, -28, 26, 44, 4), 7); shape(c, SKY, box(-28, -21, 14, 14, 2), 5); shape(c, GREEN, box(-10, -12, 42, 28, 8), 7); shape(c, INK, box(14, -32, 11, 20, 2), 4); for (const x of [-20, 2, 22]) dot(c, x, 20, 10, YELLOW, 6); },
  car: (c) => { shape(c, YELLOW, (p) => { p.moveTo(-36, 12); p.lineTo(-34, -6); p.lineTo(-20, -8); p.lineTo(-10, -26); p.lineTo(14, -26); p.lineTo(24, -8); p.lineTo(36, -4); p.lineTo(36, 12); p.closePath(); }, 7); shape(c, SKY, poly(-10, -8, -4, -19, 10, -19, 15, -8), 5); for (const x of [-18, 20]) { dot(c, x, 14, 10, INK); dot(c, x, 14, 4, WHITE); } },
  drone: (c) => { line(c, INK, 7, (p) => { p.moveTo(-30, -10); p.lineTo(30, -10); p.moveTo(-14, 14); p.lineTo(-20, 24); p.moveTo(14, 14); p.lineTo(20, 24); }); for (const x of [-30, 30]) { shape(c, GREY, oval(x, -18, 20, 5), 5); } shape(c, SKY, box(-19, -13, 38, 28, 11), 7); dot(c, 0, 1, 8, WHITE, 5); dot(c, 0, 1, 3); },
  plane: (c) => at(c, 0, 0, -0.35, () => { shape(c, GREY, poly(-6, 0, 12, 0, -8, 30, -18, 30), 6); shape(c, GREY, poly(-6, -4, 12, -4, -8, -30, -18, -30), 6); shape(c, WHITE, (p) => p.roundRect(-34, -9, 72, 18, 9), 7); shape(c, CORAL, poly(-34, -4, -44, -20, -30, -20, -22, -6), 6); for (const x of [2, 14, 26]) dot(c, x, 0, 3); }),
  boat: (c) => { line(c, INK, 6, (p) => { p.moveTo(0, 10); p.lineTo(0, -38); }); shape(c, WHITE, poly(5, -34, 30, 4, 5, 4), 6); shape(c, YELLOW, poly(-5, -26, -24, 4, -5, 4), 6); shape(c, CORAL, poly(-36, 10, 36, 10, 24, 30, -24, 30), 7); },
  yarn: (c) => { line(c, TAN, 6, (p) => { p.moveTo(-32, 30); p.lineTo(20, -34); p.moveTo(32, 30); p.lineTo(-20, -34); }); dot(c, 0, 4, 26, PINK, 7); line(c, INK, 4, (p) => { p.arc(0, 4, 15, 0.4, 2.8); p.moveTo(-20, -4); p.quadraticCurveTo(4, -22, 20, -4); p.moveTo(-22, 8); p.quadraticCurveTo(0, -8, 22, 10); }); },
  cake: (c) => { shape(c, CORAL, poly(-22, 2, 22, 2, 15, 32, -15, 32), 7); line(c, INK, 3, (p) => { for (const x of [-8, 0, 8]) { p.moveTo(x, 6); p.lineTo(x * 0.7, 28); } }); shape(c, CREAM, (p) => { p.moveTo(-28, 4); p.quadraticCurveTo(-34, -14, -14, -16); p.quadraticCurveTo(0, -38, 14, -16); p.quadraticCurveTo(34, -14, 28, 4); p.closePath(); }, 7); dot(c, 0, -28, 8, "#e23b2e", 5); },
  cheese: (c) => { shape(c, YELLOW, poly(-34, 4, 20, -24, 34, 4, 34, 24, -34, 24), 7); line(c, INK, 5, (p) => { p.moveTo(-34, 4); p.lineTo(34, 4); }); for (const [x, y, r] of [[-14, 15, 5], [12, 14, 6], [14, -8, 5]] as const) dot(c, x, y, r, "#e8b52b", 3); },
  cup: (c) => { line(c, INK, 5, (p) => { for (const x of [-10, 6]) { p.moveTo(x, -22); p.quadraticCurveTo(x - 6, -30, x, -36); } }); line(c, INK, 7, (p) => p.arc(24, 4, 11, -1.4, 1.4)); shape(c, SKY, (p) => { p.moveTo(-26, -14); p.lineTo(24, -14); p.quadraticCurveTo(22, 28, -1, 28); p.quadraticCurveTo(-24, 28, -26, -14); }, 7); },
  veg: (c) => { for (const r of [-0.5, 0, 0.5]) at(c, 0, -14, r, () => shape(c, LEAF, oval(0, -14, 6, 14), 5)); shape(c, "#ff8a3c", (p) => { p.moveTo(-15, -12); p.quadraticCurveTo(0, -20, 15, -12); p.quadraticCurveTo(10, 20, 0, 36); p.quadraticCurveTo(-10, 20, -15, -12); }, 7); line(c, INK, 3.5, (p) => { p.moveTo(-11, 0); p.lineTo(-3, 1); p.moveTo(9, 9); p.lineTo(2, 10); }); },
  flower: (c) => { line(c, GREEN, 7, (p) => { p.moveTo(0, 6); p.lineTo(0, 38); }); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; dot(c, Math.cos(a) * 17, Math.sin(a) * 17 - 6, 11, PINK, 6); } dot(c, 0, -6, 11, YELLOW, 6); },
  tree: (c) => { shape(c, BROWN, box(-6, 14, 12, 22, 2), 6); for (const [x, y, r] of [[-15, 4, 16], [15, 4, 16], [0, -14, 20]] as const) dot(c, x, y, r, GREEN, 7); for (const [x, y, r] of [[-15, 4, 11], [15, 4, 11], [0, -14, 15], [0, 4, 10]] as const) dot(c, x, y, r, GREEN); },
  book: (c) => { shape(c, CORAL, poly(-36, -20, 0, -12, 36, -20, 36, 20, 0, 28, -36, 20), 7); shape(c, WHITE, poly(-30, -24, 0, -14, 30, -24, 30, 14, 0, 22, -30, 14), 6); line(c, INK, 4, (p) => { p.moveTo(0, -14); p.lineTo(0, 22); for (const y of [-10, 0]) { p.moveTo(-22, y - 2); p.lineTo(-8, y + 2); p.moveTo(8, y + 2); p.lineTo(22, y - 2); } }); },
  puzzle: (c) => { shape(c, WHITE, box(-30, -30, 60, 60, 4), 7); for (const [x, y] of [[-30, -30], [10, -10], [-10, 10]] as const) shape(c, INK, box(x, y, 20, 20, 0), 0); line(c, INK, 4, (p) => { for (const k of [-10, 10]) { p.moveTo(k, -30); p.lineTo(k, 30); p.moveTo(-30, k); p.lineTo(30, k); } }); },
  jigsaw: (c) => shape(c, YELLOW, (p) => { p.moveTo(-26, -20); p.lineTo(-8, -20); p.arc(0, -26, 10, 2.5, 0.64); p.lineTo(24, -20); p.lineTo(24, -4); p.arc(30, 4, 10, -2.2, 2.2); p.lineTo(24, 28); p.lineTo(-26, 28); p.closePath(); }, 7),
  dice: (c) => at(c, 0, 0, 0.2, () => { shape(c, WHITE, box(-26, -26, 52, 52, 11), 7); for (const [x, y] of [[-13, -13], [13, -13], [0, 0], [-13, 13], [13, 13]] as const) dot(c, x, y, 5, CORAL); }),
  chess: (c) => { shape(c, INK, (p) => { p.moveTo(-20, 32); p.lineTo(20, 32); p.lineTo(14, 18); p.quadraticCurveTo(4, 4, 8, -8); p.lineTo(-8, -8); p.quadraticCurveTo(-4, 4, -14, 18); p.closePath(); }, 5); dot(c, 0, -18, 14, INK, 5); dot(c, -4, -22, 4, WHITE); },
  game: (c) => { shape(c, LILAC, (p) => { p.moveTo(-22, -16); p.lineTo(22, -16); p.quadraticCurveTo(38, -14, 38, 16); p.quadraticCurveTo(32, 32, 16, 12); p.lineTo(-16, 12); p.quadraticCurveTo(-32, 32, -38, 16); p.quadraticCurveTo(-38, -14, -22, -16); }, 7); line(c, INK, 6, (p) => { p.moveTo(-26, -1); p.lineTo(-10, -1); p.moveTo(-18, -9); p.lineTo(-18, 7); }); dot(c, 14, 4, 5, CORAL); dot(c, 24, -5, 5, YELLOW); },
  brush: (c) => at(c, 0, 0, 0.6, () => { shape(c, TAN, box(-5, -6, 10, 46, 4), 6); shape(c, GREY, box(-10, -14, 20, 13, 2), 6); shape(c, CORAL, (p) => { p.moveTo(-10, -14); p.quadraticCurveTo(-14, -30, 0, -44); p.quadraticCurveTo(14, -30, 10, -14); p.closePath(); }, 6); }),
  camera: (c) => { shape(c, INK, box(-12, -28, 24, 14, 3), 5); shape(c, SKY, box(-34, -20, 68, 46, 9), 7); dot(c, 0, 3, 16, WHITE, 7); dot(c, 0, 3, 7); dot(c, 24, -10, 4, YELLOW); },
  star: (c) => shape(c, YELLOW, (p) => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 15 : 35, a = (i * Math.PI) / 5 - Math.PI / 2; p.lineTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); }, 7),
  hill: (c) => { shape(c, "#8a9bd8", poly(-38, 26, -10, -28, 8, 2, 16, -10, 38, 26), 7); shape(c, WHITE, poly(-19, -11, -10, -28, 0, -11, -8, -5), 5); },
  dart: (c) => { dot(c, 0, 0, 32, INK); dot(c, 0, 0, 26, CREAM, 0); dot(c, 0, 0, 18, CORAL); dot(c, 0, 0, 10, CREAM); dot(c, 0, 0, 5, GREEN); line(c, INK, 6, (p) => { p.moveTo(2, -2); p.lineTo(30, -28); }); shape(c, YELLOW, poly(24, -24, 40, -44, 42, -26), 5); },
  tool: (c) => at(c, 0, 0, 0.6, () => { shape(c, TAN, box(-6, -12, 12, 50, 4), 6); shape(c, GREY, box(-24, -32, 46, 20, 5), 7); }),
  heart: (c) => shape(c, "#e23b2e", (p) => { p.moveTo(0, 30); p.bezierCurveTo(-50, -2, -30, -38, 0, -14); p.bezierCurveTo(30, -38, 50, -2, 0, 30); }, 7),
};
/** Which drawing goes with which words. The first that fits, so the particular ones come first. */
const FOR: [RegExp, keyof typeof THINGS][] = [
  [/ferret|stoat|weasel|\botters?\b|hamster|guinea|gerbil|hedgehog|badger|squirrel/, "ferret"], [/\bdogs?\b|pupp|terrier|spaniel|corgi|poodle|greyhound|whippet|labrador/, "dog"], [/\bcats?\b|kitten|tiger|\blions?\b/, "cat"], [/\bbees?\b|honey|wasp/, "bee"], [/horse|pony|ponies|donkey|dressage/, "horse"],
  [/\bbirds?\b|pigeon|owls?\b|duck|goose|geese|chicken|hens?\b|parrot|budgi|robin|gull|penguin|falcon|birding|twitch/, "bird"], [/fish|\bcarp\b|angling|koi|trout|salmon|shark|whale|dolphin/, "fish"], [/beetle|bug|moth|butterfl|insect|spider|ladybird|snail|\bants?\b/, "bug"],
  [/karaoke|singing|choir|opera|podcast|stand-?up|comedy|musicals?/, "mic"], [/danc|salsa|ballet|tango|zumba|running|jogging|marathon|parkrun|shoes?|trainers|walking/, "shoe"], [/music|jazz|guitar|piano|violin|cello|drum|trumpet|ukulele|banjo|bagpipe|flute|accordion|bells?|whistl|blues|folk|techno|vinyl|records|saxophone|orchestra/, "note"],
  [/tennis|badminton|squash|ping pong|pickleball|padel/, "racket"], [/football|rugby|netball|basketball|volleyball|hockey|cricket|bowls|bowling|golf|snooker|juggl/, "ball"], [/cycl|bikes?\b|unicycl|tandem|scooter/, "bike"], [/\btrains?\b|railway|\btrams?\b|locomotive/, "train"], [/drone|robot/, "drone"], [/plane|flying|aviation|glid|helicopter|kite/, "plane"], [/boat|sail|canoe|kayak|rowing|canal|\bships?\b|yacht|surf|swimming|swim/, "boat"], [/\bcars?\b|caravan|bus(es)?\b|tractor|lorr|truck|motor|racing|driving|camper/, "car"],
  [/knit|crochet|sewing|quilt|yarn|wool|weav|embroider|cross-?stitch|macram/, "yarn"], [/cheese|fondue/, "cheese"], [/bak(e|ing)|cake|sourdough|bread|pastr|biscuit|cookie|pudding|scone|pies?\b|chocolate|trifle|doughnut/, "cake"], [/\btea\b|teapot|coffee|cocoa|mugs?\b/, "cup"], [/vegetable|allotment|marrow|carrot|leek|turnip|sprout|potato|onion|veg|cook|curry|chilli|jam|chutney|soup/, "veg"], [/flower|\broses?\b|orchid|tulip|dahlia|daffodil|garden|plant|cactus|cacti|succulent|sunflower/, "flower"], [/tree|bonsai|wood(s|land)|forest|topiary|hedge/, "tree"],
  [/jigsaw/, "jigsaw"], [/crossword|sudoku|puzzle|wordle|quiz|scrabble/, "puzzle"], [/chess/, "chess"], [/board games?|dominoes|bingo|dungeons|poker|cards|backgammon/, "dice"], [/video games?|gaming|minecraft|tetris|arcade/, "game"], [/books?\b|reading|poetry|poems|writing|librar|novel|history|calligraphy|stamps?\b|genealogy|maps?\b|latin|spelling/, "book"], [/paint|art\b|draw|sketch|watercolour|pottery|ceramics|origami|craft/, "brush"], [/photo|camera|film|cinema|movie/, "camera"], [/star(s|gazing)|astronomy|space|planet|moon|telescope|magic|ufos?/, "star"], [/hik|hill|mountain|climb|rambl|camping|\bfells?\b|\bski(s|ing)?\b|geology|rocks?\b|fossil/, "hill"], [/darts?\b|archery/, "dart"], [/diy|carpentry|woodwork|\bsheds?\b|tools?\b|whittl|welding|restor|blacksmith|lego|model/, "tool"],
];
/** What to draw for what they love. A heart does for anything. */
export const thingFor = (love: string | undefined): string => { const said = loved(love).join(" ").toLowerCase(); return (said && FOR.find(([words]) => words.test(said))?.[1]) || "heart"; };
export const THING_NAMES = Object.keys(THINGS);

type Front = (c: C, who: GuestSeen, how: Ending, thing: (x: number, y: number, size: number, turn?: number) => void) => void;
/** As big as they can be with the top of whatever's on their head still under the title. */
const fits = ({ look: { hat, hair } }: GuestSeen, room: number, most: number) => Math.min(most, room / (hat === "chef" ? 478 : hat === "bobble" ? 452 : hat === "trilby" || hat === "crown" ? 430 : hat === "none" && /bun|quiff|curly|rollers|wisps/.test(hair) ? 425 : 392));
const them = (c: C, who: GuestSeen, how: Ending, x: number, y: number, size: number, turn = 0) => at(c, x, y, turn, () => drawGuest(c, who.look, { she: who.they === "she", mood: TOOK[how] }), size);

/** By the tree they've decorated themselves. There's a theme. */
const byTree: Front = (c, who, how, thing) => {
  sky(c, BEHIND[who.look.topColour]!, [600, 620, 596]);
  shape(c, BROWN, box(744, 600, 56, 90, 6));
  for (const [y, w] of [[628, 216], [508, 176], [394, 128]] as const) shape(c, GREEN, (p) => { p.moveTo(772 - w, y); p.quadraticCurveTo(772, y + 34, 772 + w, y); p.lineTo(772, y - 190); p.closePath(); });
  for (const [y, w] of [[584, 172], [466, 132], [354, 84]] as const) line(c, YELLOW, 8, (p) => { p.moveTo(772 - w, y); p.quadraticCurveTo(772, y + 44, 772 + w, y - 8); });
  for (const [x, y, s, t] of [[636, 586, 1.2, -0.15], [772, 598, 1.22, 0.08], [910, 582, 1.2, 0.15], [692, 470, 1.15, 0.12], [850, 466, 1.15, -0.12], [772, 364, 1.0, 0]] as const) thing(x, y, s, t);
  thing(772, 222, 1.55);
  drift(c, 664, 690, 668);
  them(c, who, how, 330, 688, fits(who, 500, 1.24));
  shape(c, WHITE, (p) => { p.moveTo(-20, 696); p.quadraticCurveTo(200, 672, 420, 700); p.quadraticCurveTo(700, 734, 1100, 690); p.lineTo(1100, 1500); p.lineTo(-20, 1500); });
};
/** Through the hole in it. */
const inWreath: Front = (c, who, how, thing) => {
  const back = BEHIND[(who.look.topColour + 3) % 8]!, X = 540, Y = 446, R = 208, n = 20;
  c.fillStyle = back; c.fillRect(0, 0, 1080, 760);
  for (const x of [40, 730]) line(c, "rgba(20, 33, 61, 0.16)", 14, box(x, 216, 310, 600, 16)); // a door, somewhere behind it
  for (let i = 0; i < 18; i++) dot(c, (i * 397 + 60) % 1080, 215 + ((i * 211) % 420), 5 + (i % 4) * 2, WHITE);
  const spot = (i: number, r = R): [number, number] => [X + Math.cos((i / n) * Math.PI * 2) * r, Y + Math.sin((i / n) * Math.PI * 2) * r];
  for (let i = 0; i < n; i++) dot(c, ...spot(i), 57, INK);
  dot(c, X, Y, 176, WHITE, 11);
  for (let i = 0; i < n; i++) dot(c, ...spot(i), 46, i % 2 ? GREEN : LEAF);
  for (let i = 0; i < n; i++) line(c, INK, 6, (p) => p.arc(...spot(i, 214), 18, i, i + 1.7));
  // In at the bottom, and out over the top: whatever's on their head has to go somewhere.
  c.save(); c.beginPath(); c.rect(X - 240, 150, 480, Y - 150); c.arc(X, Y, 171, 0, Math.PI); c.clip();
  them(c, who, how, X, Y + 270, Math.min(1.08, fits(who, 540, 1.08)));
  c.restore();
  c.save(); c.beginPath(); c.arc(X, Y, 171, 0.02, Math.PI - 0.02); c.lineWidth = 11; c.strokeStyle = INK; c.stroke(); c.restore();
  for (const i of [0.6, 2.7, 7.3, 9.4]) thing(...spot(i, 222), 1.08, (i % 2) * 0.3 - 0.15);
  for (const s of [-1, 1]) { shape(c, CORAL, poly(X, 652, X + s * 44, 742, X + s * 92, 722, X + s * 62, 636)); shape(c, CORAL, (p) => { p.moveTo(X, 648); p.quadraticCurveTo(X + s * 60, 566, X + s * 124, 608); p.quadraticCurveTo(X + s * 132, 678, X, 648); p.closePath(); }); }
  dot(c, X, 648, 28, CORAL, 11);
  for (const [x, y, s, t] of [[150, 344, 1.5, -0.2], [932, 330, 1.5, 0.18], [196, 560, 1.25, 0.15], [890, 556, 1.25, -0.15]] as const) thing(x, y, s, t);
  drift(c, 700, 722, 694);
};
/** Somebody's let them choose the fireworks. */
const fireworks: Front = (c, who, how, thing) => {
  sky(c, "#33307f", [620, 640, 616]);
  const burst = (x: number, y: number, r: number, colour: string, size: number) => {
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + r, [u, v] = [Math.cos(a), Math.sin(a)], long = i % 2 ? r : r * 0.84; line(c, colour, 9, (p) => { p.moveTo(x + u * r * 0.56, y + v * r * 0.56); p.lineTo(x + u * long, y + v * long); }); dot(c, x + u * (long + 15), y + v * (long + 15), 6, i % 2 ? WHITE : colour); }
    thing(x, y, size);
  };
  burst(196, 366, 122, YELLOW, 1.7); burst(884, 356, 128, "#ff8fc0", 1.75); burst(806, 566, 70, SKY, 1.05); burst(270, 578, 66, LEAF, 1.0);
  drift(c, 672, 684, 664);
  them(c, who, how, 540, 690, fits(who, 500, 1.24));
  // Two of the rockets, still to go.
  for (const [x, t] of [[214, -0.12], [866, 0.1]] as const) at(c, x, 700, t, () => { line(c, INK, 9, (p) => { p.moveTo(0, 0); p.lineTo(0, 40); }); shape(c, CORAL, box(-15, -56, 30, 60, 4), 9); shape(c, YELLOW, poly(-23, -54, 23, -54, 0, -92), 9); line(c, WHITE, 7, (p) => { p.moveTo(-9, -20); p.lineTo(9, -34); }); });
  shape(c, WHITE, (p) => { p.moveTo(-20, 700); p.quadraticCurveTo(270, 716, 540, 700); p.quadraticCurveTo(820, 686, 1100, 706); p.lineTo(1100, 1500); p.lineTo(-20, 1500); });
};

const DRAW: Front[] = [byTree, inWreath, fireworks];
export function guestCard(c: C, who: GuestSeen, front: number, how: Ending) {
  const draw = THINGS[thingFor(who.look.love)]!;
  DRAW[front % GUEST_FRONTS]!(c, who, how, (x, y, size, turn = 0) => at(c, x, y, turn, () => draw(c), size));
}
