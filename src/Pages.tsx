import type { ReactNode } from "react";
import { FoolIt } from "./FoolIt";
// Imported, so a new drawing gets a new file name and nobody is shown the old one.
import tall from "../docs/media/how-it-works-tall.svg";
import wide from "../docs/media/how-it-works-wide.svg";

/** The detail, for anyone who wants it. The home page only links here. */
function Page({ title, children }: { title: string; children: ReactNode }) {
  return <main className="page-text"><p className="brand"><a className="plainlink" href="/">Says Who?</a></p><h1>{title}</h1>{children}<p><a className="btn" href="/">Back to the game</a></p></main>;
}

export const How = () => (
  <Page title="How it works">
    <picture>
      <source media="(max-width: 600px)" srcSet={tall} />
      <img src={wide} width={1252} height={1226} style={{ display: "block", width: "100%", height: "auto", margin: "0 0 2rem" }}
        alt="How a game works: you pick a fight, Claude works out the question, then you send the link while the search runs and our code checks the line. The line goes up on both phones blacked out, and you raise or back down until it opens. A frame marked Convex goes round all four steps: Convex runs every step, and keeps the hidden words off both phones. The rules are written out below." />
    </picture>
    <h2>The rules</h2>
    <ul className="plainrules">
      <li><strong>Raise,</strong> and the dare gets bigger, more words come off, and you both get a clue. Then it’s their go.</li>
      <li><strong>Clues are real lines</strong> from the pages it read, word for word. Some point the wrong way. They’ve no part in deciding who’s right.</li>
      <li><strong>Back down,</strong> and you owe what you’d already agreed to. Even if you were right.</li>
      <li><strong>Four raises is the top.</strong> Then it opens, and whoever’s wrong owes the lot.</li>
      <li><strong>The words that would give it away stay hidden till the end.</strong> They’re never sent to either phone, not even how long they are.</li>
      <li><strong>Playing Roxy?</strong> She’s an AI going from memory. She never sees the proof, so she can be wrong, and she can bluff. She’ll own up at the end.</li>
    </ul>
    <h2>What does what</h2>
    <div className="made">
      <dl>
        <div><dt>AssemblyAI</dt><dd>hears you, if you say it out loud</dd></div>
        <div><dt>Tavily</dt><dd>finds the pages</dd></div>
        <div><dt>Claude</dt><dd>looks for the line</dd></div>
        <div><dt>Our code</dt><dd>checks it’s really there</dd></div>
        <div><dt>Firecrawl</dt><dd>opens the page and photographs the proof</dd></div>
        <div><dt>Convex</dt><dd>runs the game and keeps the hidden words hidden</dd></div>
        <div><dt>Sentry</dt><dd>tells us when something breaks</dd></div>
      </dl>
    </div>
    <h2>How it decides</h2>
    <ul className="plainrules">
      <li><strong>Sites anyone can post to are left out,</strong> like Reddit.</li>
      <li><strong>The AI can offer a line, or none.</strong> It never gets to decide.</li>
      <li><strong>Our code checks the line is there.</strong> Not word for word? Thrown out.</li>
      <li><strong>A second look has to agree,</strong> with the two sides swapped, so it can’t play favourites.</li>
      <li><strong>Firecrawl opens the real page and looks for it again.</strong> That’s the photo you see.</li>
      <li><strong>If sources disagree, or it’s only heard from sites nobody knows, it asks again,</strong> this time only encyclopaedias, museums, universities and big news sites. If two of those agree, that settles it. If not, nobody wins.</li>
      <li><strong>If it’s a matter of taste, the most popular answer wins.</strong> It finds a real poll and shows you the line. No poll? Then it says so.</li>
    </ul>
    <FoolIt />
    <h2>See it work</h2>
    <p><a className="btn main" href="/play">Play a round against Roxy</a></p>
    <h2>It can still be wrong</h2>
    <p>So can the web. Every proof has a link, so follow it and see for yourself.</p>
  </Page>
);

export const Privacy = () => (
  <Page title="Privacy">
    <h2>When you use the microphone</h2>
    <ul>
      <li>AssemblyAI turns your voices into words on its European servers, where it says it doesn’t train on them.</li>
      <li>If AssemblyAI is down, ElevenLabs does it instead, and not on European servers.</li>
      <li>We don’t keep the sound.</li>
      <li>Rather not? Type the argument instead.</li>
    </ul>
    <h2>When you play Roxy</h2>
    <ul>
      <li>She’s an AI, not a person. The question and the two answers go to Claude, which says how sure it is from memory.</li>
      <li>Her voice was made with ElevenLabs and recorded in advance. She can’t hear you.</li>
    </ul>
    <h2>When you send somebody a link</h2>
    <ul>
      <li>Anyone with the link can see the question, both sides, your first names and the dare. It’s gone in about a week.</li>
      <li>Pasted a chat? Claude reads it to find the two sides. We don’t keep the messages.</li>
      <li>The picture you post back is drawn on your own phone.</li>
    </ul>
    <h2>Where the words go</h2>
    <ul>
      <li>To Claude, to work out the question and the two sides.</li>
      <li>The question and the two answers go to Tavily or Firecrawl, to search the web.</li>
    </ul>
    <h2>What we keep, and for how long</h2>
    <ul>
      <li>Games, with the names and sides in them: about a week.</li>
      <li>A scrambled number for your internet connection, so one person can’t use up everybody’s searches.</li>
      <li>If something breaks, Sentry gets a report, with what you said left out. It also gets how long each search took.</li>
    </ul>
    <p>Best for adults and older teens.</p>
  </Page>
);

export const Credits = () => (
  <Page title="Credits">
    <p>Made by <a href="https://kashifnazir.com">Kashif Nazir</a> for Build Break. The code is AI-generated under his direction.</p>
    <p>The pages and lines we quote belong to their owners, and each one links back to its source. If one’s yours and you’d like it gone, say so through <a href="https://kashifnazir.com">kashifnazir.com</a>.</p>
    <p>Roxy’s voice is AI, made with ElevenLabs. Fonts: Bagel Fat One, Bricolage Grotesque and Source Serif 4, all under the SIL Open Font License.</p>
  </Page>
);
