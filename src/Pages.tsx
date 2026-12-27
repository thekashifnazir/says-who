import type { ReactNode } from "react";
import { Back } from "./Back";

/** The detail, for anyone who wants it. The front page only links here. */
const Page = ({ title, children }: { title: string; children: ReactNode }) => (
  <main className="words"><Back /><h1>{title}</h1>{children}</main>
);

export { How } from "./How";

export const Privacy = () => (
  <Page title="Privacy">
    <ul>
      <li><strong>No sign-up.</strong> A random number in your browser remembers which cards are yours.</li>
      <li><strong>Your voice.</strong> AssemblyAI turns it into words on its European servers. If it’s down, ElevenLabs does it instead, and not on European servers. We don’t keep the sound.</li>
      <li><strong>Their voices.</strong> ElevenLabs reads out what they say to you. We don’t send it what you said.</li>
      <li><strong>Your words.</strong> They go to Claude, an AI, which plays the person at the door. Please don’t tell them anything private.</li>
      <li><strong>Somebody you’ve forgotten?</strong> Claude makes them up from what you say, and Firecrawl’s only told what they love. We throw your words away when they knock. They’re kept for a week, or a month if you send them to a friend.</li>
      <li><strong>Your best question.</strong> At the end, plain code picks out the funniest things you asked and shows them to you. We leave out anything that looks rude, sad or private, but have a look before you share. It’s not a second copy: it goes when the chat does.</li>
      <li><strong>Sharing a card?</strong> The picture you send has your question on it, if there’s one on your card. The link doesn’t. Anybody with the link sees the card without it, and the line where the name slipped.</li>
      <li><strong>The clip.</strong> Your own browser films how it ended, and it stays on your device unless you send it. It has their voices in it, the name you said in writing, and your card. Your voice isn’t in it.</li>
      <li><strong>Playing a friend?</strong> Anybody with that link sees the whole chat.</li>
      <li><strong>They gossip about you.</strong> We keep short notes on how each game went and a few things you let slip: an excuse, a pet, something you love or can’t stand, a trip. They’re picked off our own lists and written in our words, never yours. If what you said looks private or sad, or it’s about somebody else, we leave it out, though a computer can miss things. Supermemory has the same notes under a scrambled ID, and what you say is sent to it to find the one that fits.</li>
      <li><strong>Make them forget.</strong> <a href="/street">What the street knows about you</a> shows every note. One button deletes them all, here straight away and at Supermemory as soon as it answers. Otherwise we delete them within a week.</li>
      <li><strong>Got the name wrong?</strong> If you said an ordinary first name, it’s counted on the street’s board, and nobody can see it was you.</li>
      <li><strong>Our copies go in about a week:</strong> chats, cards and notes. Claude (Anthropic), AssemblyAI and ElevenLabs keep theirs for as long as their own rules say.</li>
      <li><strong>Your internet connection.</strong> We keep a scrambled number for it, so nobody can use up everybody’s turns.</li>
      <li><strong>If something breaks,</strong> Sentry gets a report, with what you said left out. If your microphone won’t start, we’re told why in one word, like “blocked”.</li>
      <li><strong>The news photos</strong> belong to the sites they came from, and link back to them.</li>
    </ul>
    <p>Rather not talk out loud? Tap “Type instead”. It’s the same game.</p>
  </Page>
);

export const Credits = () => (
  <Page title="Credits">
    <p>Made by <a href="https://kashifnazir.com">Kashif Nazir</a> for Build Break. The code is AI-generated under his direction.</p>
    <p>Everybody at the door is made up. Their lines are written by Claude, an AI, and spoken by voices made with ElevenLabs. Nobody real was copied. The music and the noises are made with ElevenLabs too, and the music stops while your microphone’s on.</p>
    <p>The news photos belong to the sites they came from, and link back to them. If one’s yours and you’d like it taken down, say so through <a href="https://kashifnazir.com">kashifnazir.com</a>.</p>
    <p>Fonts: Bagel Fat One, Bricolage Grotesque and Source Serif 4, all under the SIL Open Font License.</p>
  </Page>
);
