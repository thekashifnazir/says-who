import { Back } from "./Back";
import { useQuery } from "convex/react";
import { useEffect, type ReactNode } from "react";
import { api } from "../convex/_generated/api";
import boxAfter from "../docs/phone-test/box-after.webp";
import boxBefore from "../docs/phone-test/box-before.webp";
import copyAfter from "../docs/phone-test/copy-after.webp";
import copyBefore from "../docs/phone-test/copy-before.webp";
import darkAfter from "../docs/phone-test/dark-after.webp";
import darkBefore from "../docs/phone-test/dark-before.webp";
import faceAfter from "../docs/phone-test/face-after.webp";
import faceBefore from "../docs/phone-test/face-before.webp";
import sentry from "../docs/media/sentry.webp";
import tall from "../docs/media/how-it-works-tall.svg";
import wide from "../docs/media/how-it-works-wide.svg";
import times from "../docs/reply-times.json";
import { result } from "../eval/results/compare.json";
import { marks } from "../eval/results/remember.json";
import { TITLE } from "../shared/title";
import "./built.css";

/** The same little drawings as in the picture, which docs/media/diagram/build.py makes. */
const Art = ({ children }: { children: ReactNode }) => <svg className="bt-art" viewBox="0 0 106 78" aria-hidden="true" stroke="#14213d" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">{children}</svg>;
const BADGE = <Art><rect x="2" y="8" width="70" height="56" rx="8" fill="#ffe04a" /><rect x="10" y="28" width="54" height="24" fill="#fff" strokeWidth="3" /><path d="M20 40h34" strokeWidth="11" /><path d="M18 18h38" /><circle cx="82" cy="50" r="21" fill="#fff" /><path d="M82 37v13l9 6" fill="none" /></Art>;
const MIC = <Art><rect x="38" y="3" width="26" height="42" rx="13" fill="#ffe04a" /><path d="M27 33a24 24 0 0 0 48 0M51 58v13M37 72h28M13 21v18M89 21v18M4 27v6M98 27v6" fill="none" strokeWidth="5" /></Art>;
const WHISPER = <Art><path d="M46 4h40a11 11 0 0 1 11 11v20a11 11 0 0 1-11 11h-3l3 13-17-13H46a11 11 0 0 1-11-11V15A11 11 0 0 1 46 4z" fill="#83cdff" /><path d="M14 22h44a11 11 0 0 1 11 11v16a11 11 0 0 1-11 11H31L15 72l2-12h-3A11 11 0 0 1 3 49V33a11 11 0 0 1 11-11z" fill="#fff" /><path d="M21 41h.1M36 41h.1M51 41h.1" strokeWidth="9" /></Art>;
const BLANK = <Art><rect x="3" y="4" width="98" height="68" rx="8" fill="#fff6d8" /><path d="M15 20h70M15 56h36M15 38h13" strokeWidth="6" /><rect x="38" y="30" width="48" height="17" rx="4" fill="#fff" stroke="#b3301c" strokeDasharray="6 7" /></Art>;
const PAPER = <Art><path d="M8 6h78v66H16a8 8 0 0 1-8-8zM86 20h14v44a8 8 0 0 1-14 5" fill="#fff" /><path d="M18 19h56" stroke="#ffe04a" strokeWidth="13" strokeLinecap="butt" /><path d="M20 19h48M52 38h22M52 49h22M20 61h54" /><rect x="19" y="35" width="23" height="16" fill="#83cdff" strokeWidth="3" /></Art>;
const BELL = <Art><path d="M52 8c18 0 24 14 24 28 0 12 5 16 9 22H19c4-6 9-10 9-22C28 22 34 8 52 8z" fill="#ff6f57" /><path d="M43 60a9 9 0 0 0 18 0M8 20c-4 8-4 16 0 24M96 20c4 8 4 16 0 24" fill="none" /></Art>;

const Tool = ({ name, job, art, look, children }: { name: string; job: string; art: ReactNode; look: string; children: ReactNode }) => (
  <article className={`bt-tool ${look}`}><div className="bt-in"><header>{art}<h3>{name}</h3></header><div className="bt-say"><p className="bt-job">{job}</p>{children}</div></div></article>
);

/** Real lines from the code. If they change there, change them here. */
const Code = ({ children, why }: { children: string; why: string }) => <details><summary>See it</summary><pre tabIndex={0}><code>{children}</code></pre><p>{why}</p></details>;

/** How many rounds have ended at his door, on the last day there were any. The same live query as the street's board. */
function Rounds() {
  const street = useQuery(api.games.street, { person: "neighbour" });
  if (!street?.played) return null;
  const day = new Date(`${street.day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  return <p className="bt-live"><b>{street.played}</b> <span>rounds at his door on {day}, tests included. It’s live.</span></p>;
}

/** What Revyl's simulated phones showed us, and the same place now. `fix` is the commit that put it right. */
const CAUGHT = [
  { what: "All in shadow", fix: "cc653d5", before: darkBefore, after: darkAfter, was: "On an iPhone, the doorstep, his coat and his mug in deep shadow.", now: "The same doorstep on an iPhone now, properly lit." },
  { what: "Names on his face", fix: "e550fc1", before: faceBefore, after: faceAfter, was: "On an iPhone, the wrong names printed right across his gunged face.", now: "The wrong names now, on a board of their own, in a bubble above his head." },
  { what: "Half a text box", fix: "3538231", before: boxBefore, after: boxAfter, was: "On an Android, the bottom half of the text box hidden behind the keyboard’s bar.", now: "The whole text box now, sitting above the keyboard’s bar." },
  { what: "Arrow on a button", fix: "3538231", before: copyBefore, after: copyAfter, was: "On an Android, a round arrow covering the end of the Copy link button.", now: "Copy link after the fix, with the arrow beside it." },
] as const;
const Caught = () => (
  <ul className="bt-caught">
    {CAUGHT.map(({ what, fix, before, after, was, now }) => (
      <li key={what}>
        <h4>{what}</h4>
        <div className="bt-pair">
          <figure><img src={before} width="420" height="420" loading="lazy" alt={was} /><figcaption>Before</figcaption></figure>
          <figure><img src={after} width="420" height="420" loading="lazy" alt={now} /><figcaption>After</figcaption></figure>
        </div>
        <a href={`https://github.com/thekashifnazir/says-who/commit/${fix}`}>The fix</a>
      </li>
    ))}
  </ul>
);

/** One real answer on the live site, partner by partner. It's from docs/reply-times.json, which says where the numbers came from. */
const REPLY = times.replies.at(-1)!, END = REPLY.voice[1]!;
const STEPS = [["save", "Convex", "saves it"], ["supermemory", "Supermemory", "finds gossip"], ["claude", "Claude", "answers, and we check"], ["show", "Convex", "shows it"], ["voice", "ElevenLabs", "says it"]] as const;
const secs = (ms: number) => (ms / 1000).toFixed(ms < 100 ? 2 : 1);
const Timeline = () => (
  <div className="bt-time">
    <h4>One real answer, {secs(REPLY.show[1]!)} seconds</h4>
    <ol>
      {STEPS.map(([id, who, does]) => {
        const [from, to] = REPLY[id]! as [number, number];
        return <li key={id} data-step={id}><span><b>{who}</b> {does}</span><i><u style={{ left: `${(from / END) * 100}%`, width: `${((to - from) / END) * 100}%` }} /></i><em>{secs(to - from)}s</em></li>;
      })}
    </ol>
    <p>On the live site, 26 December 2026. Timed from Convex’s log.</p>
  </div>
);

export function Built() {
  useEffect(() => { document.title = `How it’s built · ${TITLE}`; }, []);
  return (
    <main className="built">
      <Back />
      <div className="bt-in bt-top">
        <h1>How it’s built</h1>
        <picture>
          <source media="(min-width: 1000px)" srcSet={wide} width="1200" height="1034" />
          <img src={tall} width="400" height="1776" alt="One question’s journey. One: you talk, and AssemblyAI turns it into words. Two, out of sight: Convex guards his name and runs the clock, Supermemory finds any gossip that fits, and Claude writes his answer with a blank, because it’s never told his name. Three: our own code decides if you’ve earned a clue, and checks his words. Four: he says it. “It just says D, with a little drawing of a teapot.” Behind the door, Firecrawl finds the news, ElevenLabs gives everybody a voice, Sentry raises the alarm if something breaks, and Revyl tests it on simulated phones." />
        </picture>
      </div>

      <section aria-labelledby="bt-tools">
        <h2 id="bt-tools" className="bt-in">What each tool does</h2>
        <Tool name="Convex" job="Runs the whole game." look="coral" art={BADGE}>
          <p>The clock that stops while he talks is ours, and <a href="https://www.npmjs.com/package/convex-pausable-clock" target="_blank" rel="noreferrer">any Convex app can use it</a>. His name isn’t sent to your phone till he’s said it, or it’s over. The Firecrawl Times is a workflow that picks up where it left off.</p>
          <Rounds />
          <Code why="What one phone is sent. “them” is a friend playing him, and “slip” is the line where he said it.">{`name:
  role === "them" || phase === "over"
    ? (door.name ?? null) : null,
heard:
  mode === "solo" && slip ? name : null`}</Code>
        </Tool>
        <Tool name="AssemblyAI" job="Hears you." look="sky" art={MIC}>
          <p>Words appear as you speak, from European servers. It’s given a hundred first names, so Keith isn’t “teeth”.</p>
        </Tool>
        <Tool name="Supermemory" job="Picks the gossip." look="yellow" art={WHISPER}>
          <div className="bt-chat">
            <p>You ask your partner’s boss about Christmas vegetables.</p>
            <q>A man from your gym says you can’t stand sprouts.</q>
          </div>
          <p>You never said “sprouts” to her. It goes by meaning.</p>
          <ul className="bt-versus">
            <li><b>{marks.superrag.right}</b> of {marks.superrag.of} right memories, with Supermemory</li>
            <li><b>{marks["word match"].right}</b> with a plain word match</li>
          </ul>
          <p>In that test it spoke up even when nothing fitted, so we’ve since raised the bar.</p>
          <Code why="“who” is whoever’s at the door. The filter leaves out what they said themselves, so nobody passes on their own gossip.">{`{ query: said, searchMode: "chunks",
  limit: 8, threshold: 0.6,
  filter: { field: "from",
    operator: "neq", value: who } }`}</Code>
        </Tool>
        <Tool name="Claude" job="Plays him." look="white" art={BLANK}>
          <p>It leaves a blank for his name. Our code fills it, if you’ve earned it.</p>
          <Code why="Every reply’s checked. Too soon, and Claude gets this note and one more go.">{`if (named && !was.out && !wantsName)
  return "It gave your name away.
    Write it again without {name}.";`}</Code>
        </Tool>
        <Tool name="ElevenLabs" job="Gives him a voice." look="coral" art={MIC}>
          <p>His words appear, and he’s usually saying them a quarter of a second later. A finished clip’s kept, so nothing’s made twice. It’s the backup ears too.</p>
        </Tool>
        <Tool name="Firecrawl" job="Fills The Firecrawl Times." look="sky" art={PAPER}>
          <p>It highlights the day’s lighter headlines and photographs the real pages.</p>
        </Tool>
        <Tool name="Sentry" job="Hears faults." look="deep" art={BELL}>
          <p>In a test round on 26 December, Supermemory took too long. The gym regular answered anyway, and Sentry was told.</p>
          <Timeline />
          <figure className="bt-shot">
            <a href={sentry}><img src={sentry} width="1200" height="356" loading="lazy" alt="Sentry’s own page: a bar chart of a day’s timings, then a list. “Claude thinks of an answer” took 1.07 seconds, and the whole “answer at the door” took 1.31." /></a>
            <figcaption>Sentry on 26 December 2026: a day of answers, timed step by step. Practice and live together.</figcaption>
          </figure>
        </Tool>
      </section>

      <section className="bt-in bt-tests" aria-labelledby="bt-tested">
        <h2 id="bt-tested">How it’s tested</h2>
        <ul className="bt-score">
          <li><b>700+</b> automated tests</li>
          <li><b>{result.ours.givenAway}</b> of {result.ours.games} games where a strict AI reader said his name came out early. It was {result.simple.givenAway} when the AI was simply told it and asked to keep quiet</li>
          <li><b>{__CHAT__.sense}</b> of {__CHAT__.of} bits of small talk made sense to a second AI</li>
        </ul>
        <h3>What Revyl caught</h3>
        <p className="bt-on">On a simulated iPhone 18 Pro Max and Pixel 7.</p>
        <Caught />
        <p>The code is AI-generated under Kashif Nazir’s direction.</p>
      </section>
    </main>
  );
}
