import type { ReactNode } from "react";
import { TITLE } from "../shared/title";

/** The detail, for anyone who wants it. The front page only links here. */
const Page = ({ title, children }: { title: string; children: ReactNode }) => (
  <main className="words"><a className="brand" href="/">{TITLE}</a><h1>{title}</h1>{children}<p><a className="btn main" href="/">Back to the door</a></p></main>
);

export const How = () => (
  <Page title="How it works">
    <ul>
      <li><strong>You’ve got 90 seconds.</strong> Then your partner’s here and you have to say, “This is…”</li>
      <li><strong>They won’t just tell you.</strong> A clever question lets a clue slip, and it goes on your notepad.</li>
      <li><strong>Clumsy ones raise an eyebrow.</strong> Three up and you’re rumbled. “What’s your name again?” is clumsy.</li>
      <li><strong>Read today’s paper.</strong> It’s a real story. Chat about it and an eyebrow comes back down.</li>
      <li><strong>Word gets round.</strong> A trick that worked on one person won’t work on the next.</li>
      <li><strong>You get a Christmas card either way,</strong> signed with whatever you called them.</li>
    </ul>
    <h2>With a friend</h2>
    <p>Send them a link. They get a secret name, and you try to get it out of them.</p>
    <h2>What does what</h2>
    <dl>
      <div><dt>AssemblyAI</dt><dd>turns your voice into words</dd></div>
      <div><dt>Claude</dt><dd>plays the person at the door</dd></div>
      <div><dt>Firecrawl</dt><dd>reads the day’s news, for their small talk</dd></div>
      <div><dt>Convex</dt><dd>runs the game, and keeps the name off your phone till the end</dd></div>
      <div><dt>Supermemory</dt><dd>picks the gossip that fits what you just said</dd></div>
      <div><dt>Sentry</dt><dd>hears when something breaks</dd></div>
    </dl>
  </Page>
);

export const Privacy = () => (
  <Page title="Privacy">
    <ul>
      <li><strong>No sign-up.</strong> A random number in your browser remembers which cards are yours.</li>
      <li><strong>Your voice.</strong> AssemblyAI turns it into words on its European servers. If it’s down, ElevenLabs does it instead, and not on European servers. We don’t keep the sound.</li>
      <li><strong>Your words.</strong> They go to Claude, an AI, which plays the person at the door. Please don’t tell them anything private.</li>
      <li><strong>Sharing a card?</strong> Anybody with the link sees the card, and the line where the name slipped.</li>
      <li><strong>Playing a friend?</strong> Anybody with that link sees the whole chat.</li>
      <li><strong>They gossip about you.</strong> We keep a few short notes on how each game went, in our words, and so does Supermemory. It has them under a scrambled ID, and from your second game what you say is sent to it to find the note that fits.</li>
      <li><strong>Got the name wrong?</strong> If you said an ordinary first name, it’s counted on the street’s board, and nobody can see it was you.</li>
      <li><strong>Our copies go in about a week:</strong> chats, cards and notes. Claude (Anthropic), AssemblyAI, ElevenLabs and Supermemory keep theirs for as long as their own rules say.</li>
      <li><strong>Your internet connection.</strong> We keep a scrambled number for it, so nobody can use up everybody’s turns.</li>
      <li><strong>If something breaks,</strong> Sentry gets a report, with what you said left out.</li>
      <li><strong>The news photos</strong> belong to the sites they came from, and link back to them.</li>
    </ul>
    <p>Rather not talk out loud? Tap “Type instead”. It’s the same game.</p>
  </Page>
);

export const Credits = () => (
  <Page title="Credits">
    <p>Made by <a href="https://kashifnazir.com">Kashif Nazir</a> for Build Break. The code is AI-generated under his direction.</p>
    <p>Everybody at the door is made up. Their lines are written by Claude, an AI, and their mumbling is made in your browser.</p>
    <p>The news photos belong to the sites they came from, and link back to them. If one’s yours and you’d like it taken down, say so through <a href="https://kashifnazir.com">kashifnazir.com</a>.</p>
    <p>Fonts: Bagel Fat One, Bricolage Grotesque and Source Serif 4, all under the SIL Open Font License.</p>
  </Page>
);
