import type { ReactNode } from "react";
import { Back } from "./Back";
import { pic as at } from "./pic";
import "./how.css";

/** One bit of a round: the picture, what's said over it, and a few words underneath. `alt` tells the joke to anybody who can't see it. */
function Bit({ pic, alt, you, them, brows, note, wide, children }: { pic: string; alt: string; you?: string; them?: string; brows?: "up" | "down"; note?: string; wide?: boolean; children: ReactNode }) {
  return (
    <li className={`bit bit-${pic} ${wide ? "wide" : ""}`}>
      <div className="frame">
        <img src={at(`/how/${pic}.webp`)} alt={alt} width={pic === "card" ? 400 : 500} height={pic === "card" ? 500 : 480} loading="lazy" decoding="async" />
        {pic === "knock" && <span className="bang" aria-hidden="true"><b>Knock</b><b>Knock!</b></span>}
        {them && <q className="them">{them}</q>}
        {note && <span className="scrap">{note}</span>}
        {brows && <span className={`brows ${brows}`} aria-hidden="true">{[0, 1, 2].map((i) => <svg key={i} viewBox="0 0 24 14"><path d="M3 11Q12 -1 21 8" /></svg>)}</span>}
        {you && <q className="you">{you}</q>}
      </div>
      <p>{children}</p>
    </li>
  );
}

const CLEVER = [["Where’s it written?", "What does it say on your mug?"], ["Who shouts it?", "What did your coach shout at you?"], ["Why would he tell you?", "I’m saving your number. What shall I put?"]] as const;
const CLUMSY = ["What’s your name again?", "Sorry, who are you?"];
const PEOPLE = [
  ["neighbour", "Your neighbour", "Chatty. Lets things slip.", "Your neighbour, beaming, in a paper crown."],
  ["gym", "The gym regular", "Enormous. Sincere. Took up reading this week.", "The gym regular in a headband, grinning."],
  ["boss", "Your partner’s boss", "Notices when you’re fishing.", "Your partner’s boss, one eyebrow up over her glasses."],
] as const;

export const How = () => (
  <main className="comic">
    <Back />
    <h1>How it works</h1>
    <a className="btn main" href="/learn">Tutorial, in half a minute</a>
    <ol className="strip">
      <Bit pic="knock" alt="A man in a paper crown squashes his fist and his face against the glass in your front door. Your doormat says OH NO.">You’ve got about two minutes. The clock stops while he’s talking.</Bit>
      <Bit pic="parcel" you="What’s on the parcel?" them="Just my initial, a big K. It saves on ink." note="Starts with K" alt="He’s on the step with your parcel, delighted to be asked.">Be clever. Get a clue.</Bit>
      <Bit pic="eyebrow" you="No, really. What’s your name?" them="You’ll be asking me where I live next." brows="up" alt="One of his eyebrows goes up, and the smile goes.">Ask his name, or get it wrong, and that’s a strike. Three and the door shuts.</Bit>
      <Bit pic="paper" you="Nine kittens! Did you see?" them="I’d have it on the front page every single day." brows="down" alt="He’s got The Firecrawl Times up in front of him, and he’s forgotten to be suspicious.">Chat about The Firecrawl Times to lose one.</Bit>
      <Bit pic="partner" you="This is… Kevin." alt="Your partner’s right behind him now, bobble hat and all, waiting to be introduced.">Time’s up. Introduce them.</Bit>
      <Bit pic="gunge" alt="Green gunge pours down everything. He just stares at you.">It’s not Kevin.</Bit>
      <Bit pic="card" wide alt="A Christmas card with a very disappointed wheelie bin on it. “Six years. SIX. I’ve watered your tomatoes. Love from Kevin, apparently.” Kevin’s crossed out. “It’s Keith.”">You get a Christmas card either way.</Bit>
    </ol>

    <h2>Things to try</h2>
    <div className="tries">
      <section className="clever"><h3>Clever</h3>{CLEVER.map(([way, c]) => <div key={way}><p>{way}</p><q>{c}</q></div>)}</section>
      <section className="clumsy"><h3>Clumsy</h3>{CLUMSY.map((c) => <q key={c}>{c}</q>)}</section>
    </div>
    <p className="hunch"><b>Got a hunch?</b> A fair guess earns a clue too.</p>

    <h2>Three people, each harder</h2>
    <ol className="cast">{PEOPLE.map(([id, who, how, alt]) => <li key={id} data-who={id}><img src={at(`/how/${id}.webp`)} alt={alt} width={240} height={240} loading="lazy" decoding="async" /><div><h3>{who}</h3><p>{how}</p></div></li>)}</ol>
    <p className="hunch"><b>Word gets round.</b> They gossip about you, so your best trick might not work twice.</p>

    <section className="pal"><h2>Got a friend handy?</h2><p>They hide the name. You get it out of them.</p><a className="btn" href="/friend">Play a friend</a></section>
    <a className="tobuilt" href="/built">How it’s built</a>
  </main>
);
