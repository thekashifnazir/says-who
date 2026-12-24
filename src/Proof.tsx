import type { RoomView } from "./types";

function site(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "the page"; }
}

/** The line itself is the star. Who won comes second. */
export function Proof({ room }: { room: RoomView }) {
  const v = room.verdict;
  if (room.failed || !v) {
    return (
      <section className="proof">
        <h1 className="ruling">Our search fell over.</h1>
        <p>That one’s on us, not on either of you. Try it again.</p>
      </section>
    );
  }
  const side = v.outcome === "a" || v.outcome === "b" ? v.outcome : null;
  const right = side ? (side === "a" ? room.aName : room.bName) : "";
  const heading = side ? `${right}, you’re right.` : v.outcome === "both_wrong" ? "You’re both wrong." : "Can’t settle this one.";
  const backed = side && room.split ? room.split[side] : 0;
  const mine = room.myVote && side ? (room.myVote === side ? "You backed the right side." : "You backed the wrong side.") : "";
  return (
    <section className="proof">
      <p className="question-small">{room.question}</p>
      {v.outcome !== "cant_settle" && v.proofs.map((p, i) => (
        <figure key={p.url + i} className={i === 0 ? "clipping" : "clipping more"}>
          <blockquote cite={p.url}><mark>{p.quote}</mark></blockquote>
          <figcaption><a href={p.url} target="_blank" rel="noreferrer">{site(p.url)}</a><span>{p.title}</span></figcaption>
        </figure>
      ))}
      <h1 className={`ruling ${side ?? ""}`} aria-live="polite">{heading}</h1>
      {v.outcome === "cant_settle"
        ? <p>{v.reason} So nobody wins, and nobody can say we made it up.</p>
        : <p className="checks"><span>✓ Word for word on the page</span><span>✓ A second look agreed</span><span>{v.reason}</span></p>}
      {mine && <p className="mine">{mine}</p>}
      {side && room.votes > 0 && <p className="small">{backed} of {room.votes} in the room backed them.</p>}
    </section>
  );
}
