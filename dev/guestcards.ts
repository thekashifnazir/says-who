/** Not part of the game: cards from people you've made up. /dev/guestcards.html, with ?how=right, ?n=18, or ?love=bees. */
import "@fontsource/bagel-fat-one/latin-400.css";
import "@fontsource-variable/source-serif-4";
import type { Ending } from "../shared/game";
import { inked, paint } from "../src/card";
import { somebody } from "./somebody";

const q = new URLSearchParams(location.search), n = Number(q.get("n") ?? 18), seed = Number(q.get("seed") ?? 1), row = document.getElementById("row")!;
const LOVES = q.get("love")?.split(",") ?? ["ferrets", "drones", "bees", "opera", "baking", "crosswords", "model trains", "cheese", "tap dancing", "knitting", "pigeons", "cycling", "chess", "gardening", "karaoke", "astronomy", "sourdough", "yoga"];
const HOWS: Ending[] = ["right", "wrong", "silent", "caught"], WHO = ["Your dentist", "Your bus driver", "Somebody from choir", "The caretaker", "Your postie", "Your vet"];
await inked("guest");
for (let i = 0; i < n; i++) {
  const how = (q.get("how") as Ending) ?? HOWS[i % 4]!, c = document.createElement("canvas"), said = "Remember";
  paint(c, { code: String(i), person: "guest", guest: { title: WHO[i % 6]!, line: "", they: (["he", "she", "they"] as const)[i % 3]!, look: { ...somebody(seed * 50 + i), love: LOVES[i % LOVES.length]! } }, front: i % 3, how, name: "Desmond", called: how === "wrong" ? "Kevin" : null, message: how === "wrong" ? "I'd saved you a seat and everything. Love from Kevin, apparently" : `${said} what I said about Thursday. Love from Desmond`, goes: 3, at: 0, pause: 9, asked: i % 2 ? "Who shall I say is... you?" : undefined }, 0.5);
  row.append(c);
}
document.title = "ready";
