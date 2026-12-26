/** Not part of the game: the three on the front page's "Make up your own" button, saved as src/fronts/face-made.webp. */
import "@fontsource/bagel-fat-one/latin-400.css";
import type { GuestLook } from "../shared/guest";
import { drawGuest } from "../src/guestart";

await document.fonts.load('40px "Bagel Fat One"');
const c = (document.getElementById("c") as HTMLCanvasElement).getContext("2d")!, who = (x: number, y: number, s: number, look: GuestLook, she: boolean) => { c.save(); c.translate(x, y); c.scale(s, s); drawGuest(c, look, { she, mood: "happy" }); c.restore(); };
who(384, 372, 0.72, { love: "drones", head: "round", hair: "fringe", hat: "bobble", face: "bigglasses", top: "jumper", holds: "bag", pet: "none", skin: 1, hairColour: 3, topColour: 6 }, false);
who(74, 372, 0.76, { love: "opera", head: "square", hair: "wisps", hat: "cap", face: "moustache", top: "uniform", holds: "book", pet: "none", skin: 4, hairColour: 0, topColour: 1 }, false);
who(228, 352, 0.82, { love: "ferrets", head: "tall", hair: "bun", hat: "none", face: "glasses", top: "whitecoat", holds: "mug", pet: "ferret", skin: 3, hairColour: 1, topColour: 4 }, true);
document.title = "ready";
