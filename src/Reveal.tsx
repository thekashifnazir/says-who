import { Cloud } from "./Internet";
import { STAKES } from "../shared/scoring";
import { signed } from "./Solo";
import { DEMO } from "../shared/demo";
import { isRight, loud, quoted, unmarked, type Mine, type Room } from "./types";

export function site(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "the page"; }
}

export function outcomeOf(room: Room) {
  const v = room.reveal?.verdict ?? null;
  const side = v?.outcome === "a" || v?.outcome === "b" ? v.outcome : null;
  const settled = v && v.outcome !== "cant_settle" ? v : null;
  const who = side === "a" ? room.aName : side === "b" ? room.bName : "";
  const heading = !v ? "Our search fell over."
    : side && v.poll ? (who ? `More people are with ${who === "You" ? "you" : who === "Them" ? "them" : who}.` : `More people say ${quoted(side === "a" ? room.a : room.b)}.`)
    : side ? ((side === "a" ? room.aName : room.bName) ? isRight(side === "a" ? room.aName : room.bName) : `${quoted(side === "a" ? room.a : room.b)} is right.`)
    : v.outcome === "both_wrong" ? "You’re both wrong."
    : "Can’t settle this one.";
  return { v, side, settled, heading };
}

/** Who talked whom into what, now that we know who was right. */
export function swayedLines(room: Room, side: "a" | "b" | null): string[] {
  const will = room.reveal?.swayed;
  if (!will || !side) return [];
  return ([side === "a" ? "b" : "a", side] as const).flatMap((s) => {
    const n = will.movers.filter((m) => m.to === s && m.playerId !== will.speakers[s]).length;
    if (!n) return [];
    const who = room.players.find((p) => p.id === will.speakers[s])?.name || (s === "a" ? room.aName : room.bName) || "Somebody";
    return [`${who} talked ${n} ${room.rival ? (n === 1 ? "juror" : "jurors") : n === 1 ? "person" : "people"} ${s === side ? "into" : "out of"} the ${room.reveal?.verdict?.poll ? "popular" : "right"} answer.`];
  });
}

const secs = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
/** What just ran, and how long it took. Only for a real check: a saved one says so instead. */
function Took({ room }: { room: Room }) {
  const t = room.reveal?.took, s = room.search, out = room.reveal?.verdict?.thrownOut ?? 0;
  if (!t?.check || !t.pick || !t.read || room.saved) return null;
  const steps: [string, string, number][] = [
    ["Tavily", `found ${s?.sites.length ?? 0} sites`, t.read],
    ["Claude", "offered lines, our code checked they’re there", t.pick - t.read],
    ["Second look", "then our code ruled", t.check - t.pick],
    ...(t.photo ? [["Firecrawl", "photographed the page", t.photo - t.check] as [string, string, number]] : []),
  ];
  const twice = s?.taste ? "Tavily searched for the facts, then for a poll. Every line was checked twice." : s?.again ? "Tavily searched twice, the second time only on big-name sites. Every line was checked twice." : "";
  return <div className="took"><p><strong>Found and checked in {secs(t.check)}</strong></p>{twice ? <p>{twice}</p> : <ul>{steps.map(([who, what, ms]) => <li key={who}><b>{who}</b> {what} <span>{secs(ms)}</span></li>)}</ul>}{out > 0 && <p>Thrown out: {out} {out === 1 ? "line" : "lines"} that didn’t pass our checks. <a href="/how" target="_blank">Try to fool them</a></p>}</div>;
}

/** Two real lines that can't both be right. Nobody wins, but you can see why. */
function Clash({ room }: { room: Room }) {
  const lines = room.reveal?.verdict?.outcome === "cant_settle" ? room.reveal.verdict.proofs.slice(0, 2) : [];
  if (lines.length < 2) return null;
  return (
    <div className="clash">
      {lines.map((p) => (
        <figure key={p.url} className={`clipping ${p.supports}`}>
          <p className="tag">{p.supports === "neither" ? "For neither of you" : `For ${quoted(p.supports === "a" ? room.a : room.b)}`}</p>
          <blockquote cite={p.url}><mark>{p.quote}</mark></blockquote>
          <figcaption><a href={p.url} target="_blank" rel="noreferrer">{site(p.url)}</a></figcaption>
        </figure>
      ))}
    </div>
  );
}

/** Why the score at the top just moved. */
export function pointTo(right: number, all: number): string {
  if (all === 1) return right ? "The room wins this round." : "The internet wins this round.";
  const got = `${right} of ${all} of you got it.`;
  return right * 2 > all ? `${got} The room wins this round.` : right * 2 < all ? `${got} The internet wins this round.` : `${got} This round’s a draw with the internet.`;
}

/** The big screen's version, in beats set by the server. The line itself is the star. */
export function Reveal({ room, me, studio = false, cut = false }: { room: Room; me?: string; /** The studio is showing who picked what. */ studio?: boolean; cut?: boolean }) {
  const mine = room.reveal?.results.find((r) => r.playerId === me);
  const beat = room.reveal?.beat ?? 0;
  const { v, side, settled, heading } = outcomeOf(room);
  const results = room.reveal?.results ?? [];
  const player = new Map(room.players.map((p) => [p.id, p]));
  if (cut) return <section className="body cutaway" aria-live="polite"><h1 className={`ruling ${side ?? ""}`}>{heading}</h1></section>;
  if (beat === 0 && studio) return <section className="body" />;
  if (beat === 0) {
    return (
      <section className="body reveal">
        <div className="picks">
          {(["a", "b"] as const).map((s) => {
            const backers = results.filter((r) => r.side === s && player.has(r.playerId));
            return (
              <div key={s} className={`camp ${s}`}>
                <p className={`claim ${loud(room.a, room.b)}`}>{s === "a" ? room.a : room.b}</p>
                <ul>{backers.map((r) => <li key={r.playerId}>{player.get(r.playerId)?.face} {player.get(r.playerId)?.name}{r.stake === 3 ? (player.get(r.playerId)?.name === "You" ? " swear on it" : " swears on it") : ""}</li>)}</ul>
                {room.reveal?.ai?.side === s && <p className="ailine">🤖 Claude Haiku, from memory{room.reveal.ai.sure === 3 ? ", swears on it" : ""}</p>}
                {backers.length === 0 && room.reveal?.ai?.side !== s && <p>Nobody backed this.</p>}
              </div>
            );
          })}
        </div>
      </section>
    );
  }
  const [first, ...others] = settled?.proofs ?? [];
  const picture = room.demo ? "/pages/demo.webp" : room.reveal?.picture;
  return (
    <section className={`body reveal ${first ? "split" : ""}`}>
      {first && (
        <figure className="clipping">
          {/* The words are always ours, checked by code. The picture is the page's own, so it never stands alone. */}
          <blockquote cite={first.url} className={picture ? "with" : ""}><mark>{unmarked(first.quote)}</mark>{first.also && <><br /><mark>{first.also}</mark></>}</blockquote>
          {picture && <img className="page" src={picture} alt={`The line, lit up on the page at ${site(first.url)}`} />}
          <figcaption>
            <a href={first.url} target="_blank" rel="noreferrer">{site(first.url)}</a>
            {others.length > 0 && <span>Also on {others.map((p, i) => <span key={p.url}>{i > 0 && ", "}<a href={p.url} target="_blank" rel="noreferrer">{site(p.url)}</a></span>)}</span>}
          </figcaption>
        </figure>
      )}
      <div aria-live="polite">
        {(beat >= 2 || !settled) && (
          <>
            <h1 className={`ruling ${side ?? ""}`}>{heading}</h1>
            {beat >= 3 && settled && mine && <p className={"mypoints"}>{side === mine.side ? "You called it." : "You got it wrong."} {mine.points > 0 ? "+" : ""}{signed(mine.points)}</p>}
            {!v && <p>That one’s on us, not on either of you. No points lost.</p>}
            {v?.outcome === "cant_settle" && <p>{v.proofs.length > 1 ? v.poll ? "Even the polls disagree. Read them and carry on arguing." : "Real pages say both. Read them and carry on arguing." : `${v.reason} So nobody scores, and nobody can say we made it up.`}</p>}
            {!settled && <Clash room={room} />}
            {v?.outcome === "cant_settle" && v.proofs.length < 2 && !room.saved && (room.search?.sites.length ?? 0) > 0 && <p className="why">It read {room.search!.sites.length} pages first, on {room.search!.sites.join(", ")}.</p>}
            {settled?.poll && <p className="taste">It’s a matter of taste, so there’s no right answer. This is what people said when somebody asked them.</p>}
            {settled && !room.quiz && <p className="checks"><span>✓ Word for word on the page</span><span>{room.saved && !room.demo ? "✓ Checked in advance" : "✓ A second look agreed"}</span>{!room.saved && room.reveal?.live && <span>{{ found: "✓ Firecrawl opened the page and found it too", looking: "… Firecrawl is opening the page to see for itself", hidden: "The live page wouldn’t open for a photo. Follow the link" }[room.reveal.live]}</span>}{/disagreed/.test(settled.reason) && <span>One page disagreed</span>}</p>}
            {beat >= 3 && settled && <Took room={room} />}
            {room.reveal?.ai && side && room.reveal.ai.side !== side && <p className="mine">🤖 Claude Haiku got it wrong.</p>}
            {room.reveal?.survey && <Survey survey={room.reveal.survey} />}
            {swayedLines(room, side).map((line) => <p key={line} className="why">{line}</p>)}
            {beat >= 3 && side && results.length > 0 && !room.rival && <p className="why">{room.quiz ? `${results.filter((r) => r.side === side).length} of ${results.length} of you got it.` : pointTo(results.filter((r) => r.side === side).length, results.length)}</p>}
            {room.demo && beat >= 3 && <p className="small">{DEMO.note}</p>}
          </>
        )}
      </div>
    </section>
  );
}

type Asked = NonNullable<NonNullable<Room["reveal"]>["survey"]>;

/** Always says who was asked. One survey isn't "the population". */
export function Survey({ survey: s, beaten }: { survey: Asked; beaten?: string }) {
  return (
    <div className="crowdfact">
      <p><strong>{s.wrong}%</strong> {beaten ?? "got this wrong."}</p>
      <p className="small">{s.sample} in {s.country}, {s.year}. <a href={s.url} target="_blank" rel="noreferrer">{s.who}</a></p>
    </div>
  );
}

function list(names: string[]) {
  if (names.length > 3) return `${names.slice(0, 2).join(", ")} and ${names.length - 2} others`;
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
}

/** Phones look up first, then find out how they did. */
export function PhoneReveal({ room, mine }: { room: Room; mine: Mine }) {
  const beat = room.reveal?.beat ?? 0;
  const { v, side, settled, heading } = outcomeOf(room);
  if (beat < 3) return <section className="wait"><Cloud mood="looking" /><h1 tabIndex={-1}>Look up.</h1><p>It’s on the big screen.</p>{mine?.vote && <><p className={`tag ${mine.vote.side}`}>{mine.vote.side === "a" ? room.a : room.b}</p><p className="mine">Your pick. {STAKES[mine.vote.stake].label}: +{STAKES[mine.vote.stake].win} or {STAKES[mine.vote.stake].lose ? `−${STAKES[mine.vote.stake].lose}` : "0"}.</p></>}</section>;
  const result = room.reveal?.results.find((r) => r.playerId === mine?.playerId);
  const me = room.players.find((p) => p.id === mine?.playerId);
  const verdict = !settled ? "Nobody scores."
    : !result ? "You sat that one out."
    : side === result.side ? `You called it. +${result.points}`
    : result.points < 0 ? `Wrong side. −${-result.points}` : "Wrong side. Good job it was only a guess.";
  const first = settled?.proofs[0];
  const won = settled && result && side === result.side;
  const beaten = won ? (room.reveal?.results ?? []).filter((r) => r.side !== side).flatMap((r) => room.players.find((p) => p.id === r.playerId)?.name ?? []).concat(room.reveal?.ai && room.reveal.ai.side !== side ? ["Claude Haiku"] : []) : [];
  const survey = room.reveal?.survey;
  return (
    <section className="reveal">
      <h1 className={`ruling ${side ?? ""}`}>{heading}</h1>
      <p className="mine">{verdict}</p>
      {settled?.poll && <p>A matter of taste, so it’s what most people said.</p>}
      {swayedLines(room, side).map((line) => <p key={line}>{line}</p>)}
      {beaten.length > 0 && <p className="mine">You beat {list(beaten)}.</p>}
      {survey && <Survey survey={survey} beaten={won ? "got this wrong. Not you." : result ? "got this wrong too." : undefined} />}
      {me && <p>{me.face} You’re on <strong>{signed(me.score)}</strong>.</p>}
      {first && (
        <figure className="clipping more">
          <blockquote cite={first.url}><mark>{unmarked(first.quote)}</mark>{first.also && <><br /><mark>{first.also}</mark></>}</blockquote>
          <figcaption><a href={first.url} target="_blank" rel="noreferrer">Read it on {site(first.url)}</a></figcaption>
        </figure>
      )}
      {v?.outcome === "cant_settle" && <p>{v.reason}</p>}
    </section>
  );
}
