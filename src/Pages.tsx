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
        alt="How an argument gets settled: two people argue, Claude works out the question, everyone votes while the search runs and our code checks the line, then the proof goes up on the big screen. A frame marked Convex goes round all four steps: Convex runs every step and keeps all the phones in sync. The steps are written out below." />
    </picture>
    <h2>What does what</h2>
    <div className="made">
      <dl>
        <div><dt>AssemblyAI</dt><dd>hears who said what</dd></div>
        <div><dt>Tavily</dt><dd>finds the pages</dd></div>
        <div><dt>Claude</dt><dd>looks for the line</dd></div>
        <div><dt>Our code</dt><dd>checks it’s really there</dd></div>
        <div><dt>Firecrawl</dt><dd>opens the page and photographs the proof</dd></div>
        <div><dt>Convex</dt><dd>runs the game and keeps every phone in step</dd></div>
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
    <p>Two AI voices argue. It hears them, looks it up and settles it, live, in under a minute. No microphone needed.</p>
    <p><a className="btn main" href="/live">Watch it settle one, live</a></p>
    <h2>It can still be wrong</h2>
    <p>So can the web. Every proof has a link, so follow it and see for yourself.</p>
    <h2>The quick quiz, and playing on your own</h2>
    <p>These questions were checked in advance. The AIs answered them all from memory, with no searching, on 24 December 2026, and get no speed bonus. On your own, your bonus drains at the speed of our first search, about 22 seconds. We timed 16 of the 29 questions, and the rest use the middle time. The search is about three times quicker now, so we left you the easier clock.</p>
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
    <h2>When you argue with Roxy</h2>
    <ul>
      <li>She’s an AI, not a person. ElevenLabs hears you and does her voice, and Google’s Gemini writes what she says.</li>
      <li>Recording is switched off, and we’ve set ElevenLabs to keep nothing afterwards.</li>
      <li>What you both said goes to Claude, which plays the three jurors. We only keep the lines they quote, for about a day.</li>
    </ul>
    <h2>When you send somebody a link</h2>
    <ul>
      <li>Anyone with the link can see the question, both sides, your first names and the forfeit. It’s gone in about a week.</li>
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
      <li>Rooms, names and votes: about a day. Links: about a week.</li>
      <li>Games on your own: 30 days.</li>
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
    <p>The internet’s voice, Roxy, and the two people arguing in the live round, are AI, made with ElevenLabs. Fonts: Bagel Fat One, Bricolage Grotesque and Source Serif 4, all under the SIL Open Font License.</p>
  </Page>
);
