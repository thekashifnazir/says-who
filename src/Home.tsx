import { Sound } from "./Internet";
import { Opening } from "./studio/Opening";

const EXAMPLE = { quote: ["The face of the famous", null, null, "has, in", null, null, "worn a monocle."], site: "news.uchicago.edu" };

/** One look says what it is. Then a go at it, and how it works. */
export function Home({ go }: { go: (path: string) => void }) {
  const top = <header className="top"><p className="brand">Says Who?</p><Sound /></header>;
  const ways = (
    <>
      <button className="btn big main" onClick={() => go("/d")}>Take on a friend</button>
      <button className="btn big" onClick={() => go("/play")}>Play an AI</button>
    </>
  );
  return (
    <main className="home">
      <Opening top={top} ways={ways} onOwn={() => go("/d")} />
      <section className="band steps">
        <h2>How it works</h2>
        <ol>
          <li><div className="row-talk"><p className="said a"><b>Mo</b> He doesn’t wear a monocle.</p><p className="said b"><b>Ellie</b> He does! Everyone knows that.</p><p className="said a"><b>Mo</b> Says who?</p></div><h3>Pick a fight</h3><p>Say it, type it, or paste the chat. Send them the link.</p></li>
          <li><div className="clipping blackout"><blockquote aria-label="A line with some of its words blacked out">{EXAMPLE.quote.map((w, i) => <span key={i} aria-hidden="true">{w === null ? <i style={{ width: `${2.6 + (i % 3) * 0.5}em` }} /> : <mark>{w}</mark>} </span>)}</blockquote><p className="from">{EXAMPLE.site}</p></div><h3>Raise, or back down</h3><p>The proof’s up, blacked out. Each raise uncovers a bit more, and the dare gets bigger.</p></li>
          <li><img src="/studio/tv-b.webp" alt="The studio. One player’s cheering and the other’s covered in green gunge" /><h3>Pay up</h3><p>It opens on both phones. The real line, from a real page, and somebody was 95% sure.</p></li>
        </ol>
        <p className="nora"><strong>Why not ask a chatbot?</strong> They tend to side with whoever’s asking. In <a href="https://arxiv.org/abs/2505.13995">one study</a> of people’s rows, they told both sides they weren’t in the wrong 48% of the time.</p>
      </section>
      <footer className="foot"><p>Made by <a href="https://kashifnazir.com">Kashif Nazir</a> for Build Break</p><nav><a href="/how">How it works</a><a href="/privacy">Privacy</a><a href="/credits">Credits</a></nav></footer>
    </main>
  );
}
