import { useState } from "react";
import { findOnPage } from "../shared/proof";

/** A real page, by the US Geological Survey, so it's free for anyone to use. */
const PAGE = "Did people and dinosaurs live at the same time?\nNo! After the dinosaurs died out, nearly 65 million years passed before people appeared on Earth. However, small mammals (including shrew-sized primates) were alive at the time of the dinosaurs.";
const TRUE = "After the dinosaurs died out, nearly 65 million years passed before people appeared on Earth.";
const TRICKS = [
  ["Change a number", TRUE.replace("65", "6")],
  ["Slip a word in", TRUE.replace("nearly", "not even")],
  ["Cut it short", "small mammals (including shrew-sized primates) were alive"],
  ["The real line", TRUE],
] as const;

/** The very same check that runs in a game, on a line you can tamper with. */
export function FoolIt() {
  const [line, setLine] = useState<string>(TRICKS[0][1]);
  const found = findOnPage(line, PAGE);
  return (
    <section className="foolit">
      <h2>Try to fool it</h2>
      <p>Pretend you’re the AI. Offer a line from <a href="https://pubs.usgs.gov/gip/dinosaurs/people.html" target="_blank" rel="noreferrer">this page</a>. Our code decides if it’s really there.</p>
      <blockquote className="thepage">{PAGE.split("\n").map((p) => <p key={p}>{p}</p>)}</blockquote>
      <label htmlFor="foolit">The line you’re offering</label>
      <textarea id="foolit" rows={3} maxLength={300} value={line} onChange={(e) => setLine(e.target.value)} />
      <div className="tricks">{TRICKS.map(([name, text]) => <button key={name} className="btn" onClick={() => setLine(text)}>{name}</button>)}</div>
      <p className={`checked ${found.ok ? "yes" : "no"}`} role="status">
        {found.ok ? <><strong>✓ It’s on the page.</strong> {found.quote.length > line.trim().length + 2 ? <>But you left some out, so everyone sees the whole sentence: “{found.quote}”</> : "Word for word, so it can go up."}</> : <><strong>✗ Thrown out.</strong> It {found.reason === "too short" ? "is too short to prove anything" : found.reason === "not on the page" ? "isn’t on the page, word for word" : found.reason}.</>}
      </p>
    </section>
  );
}
