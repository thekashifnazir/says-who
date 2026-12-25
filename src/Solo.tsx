import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import type { Moment } from "../shared/lines";
import { OPPONENTS, OUT_OF } from "../shared/opponents";
import { speedBonus, STAKES, type Stake } from "../shared/scoring";
import { Internet, Sound } from "./Internet";
import { Lineup } from "./Final";
import { keepName, keepSeen, lastName, playerKey, seenCards } from "./keys";
import { Survey } from "./Reveal";
import { loud, quoted, sayError } from "./types";

type Game = NonNullable<FunctionReturnType<typeof api.solo.view>>;
export const signed = (n: number) => (n < 0 ? `−${-n}` : `${n}`);

/** The game's id lives in the address, so refreshing or going back carries on where you were. */
const gameIn = () => new URLSearchParams(location.search).get("g");

export function Solo({ against: sent, onHome }: { against: string | null; onHome: () => void }) {
  const [against, setAgainst] = useState(sent);
  const start = useMutation(api.solo.start);
  const [gameId, setGameId] = useState<string | null>(gameIn);
  const [error, setError] = useState("");
  const [ai, setAi] = useState("llama");
  const game = useQuery(api.solo.view, gameId ? { gameId, key: playerKey() } : "skip");
  const rival = useQuery(api.solo.challenge, against && !gameId ? { gameId: against, key: playerKey() } : "skip");
  const begin = async (from: string | null, level = ai) => {
    setError("");
    try {
      const id = await start({ key: playerKey(), name: lastName(), ai: level, seen: seenCards(), ...(from ? { against: from } : {}) });
      history.replaceState(null, "", `/solo?g=${id}`);
      setGameId(id);
    } catch (e) {
      setError(sayError(e));
    }
  };
  const fresh = () => { setAgainst(null); history.replaceState(null, "", "/solo"); setGameId(null); };
  const played = rival?.yours || (rival?.yourScore ?? null) !== null;
  const chosen = OPPONENTS.find((o) => o.id === ai)!;
  return (
    <main className="solo">
      <p className="brand"><button className="plainlink" onClick={onHome}>Says Who?</button>{game && <span className="count">{game.number} of {game.of}</span>}<Sound /></p>
      {game && <p className="scores"><span className="you">You <strong>{signed(game.score)}</strong></span><span className="them">{game.aiName} <strong>{signed(game.aiScore)}</strong></span></p>}
      {!gameId ? (
        <section className="intro">
          <Internet moment="hello" id="solo" />
          {rival?.yours ? (
            <>
              <h1>That one’s yours.</h1>
              <p className="lede">You got {rival.right} of {rival.of}, for {signed(rival.score)} points. Send the link to somebody else, or have five more.</p>
            </>
          ) : rival && rival.yourScore !== null ? (
            <>
              <h1>{rival.score > rival.yourScore ? `${rival.name} beat you.` : rival.score === rival.yourScore ? `Dead heat with ${rival.name}.` : `You still beat ${rival.name}.`}</h1>
              <p className="lede">They played your five and got {signed(rival.score)}. You got {signed(rival.yourScore)}. Have five new ones and send them back.</p>
            </>
          ) : rival ? (
            <>
              <h1>{rival.name} got {rival.right} of {rival.of}.</h1>
              <p className="lede">That’s {signed(rival.score)} points. Same five questions, same AI ({rival.aiName}). Beat that.</p>
            </>
          ) : (
            <>
              <h1>Can you beat the internet?</h1>
              {against && rival === null && <p className="lede">That challenge has gone, so here are five of your own.</p>}
              <p className="lede">Five questions people get wrong, against an AI. Most points wins.</p>
              <ol className="rules3">
                <li><strong>Answer fast.</strong> There’s a bonus until the internet finds the proof.</li>
                <li><strong>Bet on it.</strong> Swear you’re right and it’s 300 up or 400 down.</li>
                <li><strong>See the proof.</strong> The exact line, and the page it’s from.</li>
              </ol>
            </>
          )}
          <form onSubmit={(e) => { e.preventDefault(); void begin(rival && !played ? against : null); }}>
            <button className="btn big main" disabled={Boolean(against) && rival === undefined}>Start</button>
            {(!rival || played) && (
              <fieldset className="opponents">
                <legend>Pick the AI you’re up against <small>and how many of our {OUT_OF} questions it got right</small></legend>
                <div>
                  {OPPONENTS.map((o) => (
                    <label key={o.id}><input type="radio" name="ai" checked={ai === o.id} onChange={() => setAi(o.id)} /><strong>{o.name}</strong><small>{o.right} of {OUT_OF}</small></label>
                  ))}
                </div>
                <p><strong>{chosen.name}</strong> {chosen.about}</p>
              </fieldset>
            )}
          </form>
        </section>
      ) : game === undefined ? <p aria-busy="true">Dealing…</p>
        : game === null ? <section className="intro"><h1>That game has gone.</h1><button className="btn big main" onClick={fresh}>Start a new one</button></section>
        : game.asking ? <Asking key={game.asking.id} card={game.asking} gameId={gameId} onError={setError} />
        : game.shown ? <Shown key={game.shown.id} game={game} gameId={gameId} onAgain={() => void begin(null, game.aiId)} onHarder={fresh} /> : null}
      <p className="sr" role="status">{game?.shown ? `${game.shown.right ? "Right" : "Wrong"}. The answer is ${game.shown.claim}. ${signed(game.shown.points)} points.` : ""}</p>
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  );
}

function Asking({ card, gameId, onError }: { card: NonNullable<Game["asking"]>; gameId: string; onError: (e: string) => void }) {
  const answer = useMutation(api.solo.answer);
  const [side, setSide] = useState<"a" | "b" | null>(null);
  const [sent, setSent] = useState(false);
  // Kept for this visit, so a refresh can't wind the clock back.
  const slot = `dealt:${gameId}:${card.id}`;
  const [from] = useState(() => {
    try {
      const at = Number(sessionStorage.getItem(slot)) || Date.now();
      sessionStorage.setItem(slot, String(at));
      return at;
    } catch { return Date.now(); }
  });
  const [bonus, setBonus] = useState(() => speedBonus(Date.now() - from, card.internetMs));
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    keepSeen(card.id);
    const t = setInterval(() => {
      const left = speedBonus(Date.now() - from, card.internetMs);
      setBonus(left);
      if (left === 0) clearInterval(t);
    }, 200);
    return () => clearInterval(t);
  }, [from, card.id, card.internetMs]);
  const send = (stake: Stake) => {
    if (!side) return;
    setSent(true);
    answer({ gameId, key: playerKey(), card: card.id, side, stake }).catch((e: unknown) => { setSent(false); onError(sayError(e)); });
  };
  useEffect(() => { // picked, but no bet and no bonus left to play for? Then it's a guess, which costs nothing
    if (!side || sent || bonus > 0) return;
    const t = setTimeout(() => send(1), 8000);
    return () => clearTimeout(t);
  }, [side, sent, bonus > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className={side ? "asking picked-one" : "asking"}>
      <h1 ref={heading} tabIndex={-1} className="question">{card.question}</h1>
      <div className="clock">
        <div className="race" role="img" aria-label="A bonus that shrinks until the internet finds the proof"><span style={{ width: `${bonus}%` }} /></div>
        <strong>{bonus > 0 ? <><small>Speed bonus</small> +{bonus}</> : "No bonus"}</strong>
      </div>
      <Internet moment={bonus === 0 ? "late" : "search"} id={card.id} />
      <div className="sides" role="group" aria-label="Pick a side">
        {(["a", "b"] as const).map((s) => (
          <button key={s} className={`side ${s}`} aria-pressed={side === s} disabled={sent} onClick={() => setSide(s)}>
            <span className={`claim ${loud(card.a, card.b)}`}>{card[s]}</span>
          </button>
        ))}
      </div>
      {side ? <Sure picked={0} disabled={sent} onPick={send} /> : <p className="next-up">Pick one, then bet how sure you are.</p>}
    </section>
  );
}

/** The bet. What you'd win and what you'd lose, both in plain sight. */
export function Sure({ picked, disabled, onPick }: { picked?: Stake | 0; disabled?: boolean; onPick: (stake: Stake) => void }) {
  return (
    <div className="sure" role="group" aria-label="How sure are you?">
      <p>How sure are you?{picked === 0 && <small> Say nothing and it’s a guess.</small>}</p>
      {([1, 2, 3] as const).map((n) => (
        <button key={n} className="btn" disabled={disabled} aria-pressed={picked === undefined ? undefined : picked === n} onClick={() => onPick(n)}>
          {STAKES[n].label}<small>+{STAKES[n].win} or {STAKES[n].lose ? `−${STAKES[n].lose}` : "0"}</small>
        </button>
      ))}
    </div>
  );
}

function Shown({ game, gameId, onAgain, onHarder }: { game: Game; gameId: string; onAgain: () => void; onHarder: () => void }) {
  const next = useMutation(api.solo.next);
  const s = game.shown!;
  const [summary, setSummary] = useState(false);
  const everyone = s.here.right + s.here.wrong;
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => { button.current?.focus({ preventScroll: true }); }, [s.question, summary]);
  if (summary && game.done) return <Summary game={game} gameId={gameId} onAgain={onAgain} onHarder={onHarder} />;
  const moment: Moment = !s.right ? (s.stake === 1 ? "guesswrong" : "solowrong") : !s.ai.right ? "soloai" : s.stake === 1 ? "guessright" : "soloright";
  return (
    <section className="shown">
      <h1 className={`ruling ${s.right ? "good" : "bad"}`}>{s.right ? (!s.ai.right ? `You beat ${game.aiName}.` : s.beatInternet ? "You beat the internet." : "You’re right.") : `It was ${quoted(s.claim)}.`}</h1>
      <Internet moment={moment} id={s.id} />
      <div className="tallies">
        <p className="mine">You: {s.points > 0 ? "+" : ""}{signed(s.points)}{s.bonus > 0 && <small> with {s.bonus} for speed</small>}{s.right && s.bonus === 0 && <small> with no bonus, the internet beat you to it</small>}</p>
        <p className="ailine">🤖 {game.aiName} {s.ai.sure === 3 ? "swore it was" : s.ai.sure === 1 ? "guessed" : "said"} {quoted(s.ai.claim)}: {s.ai.points > 0 ? "+" : ""}{signed(s.ai.points)}</p>
      </div>
      <figure className="clipping">
        <blockquote cite={s.proof.url}><mark>{s.proof.quote}</mark></blockquote>
        <figcaption><a href={s.proof.url} target="_blank" rel="noreferrer">{s.proof.site}</a></figcaption>
        {s.picture && <img className="page" src={s.picture} width={1000} height={560} loading="lazy" alt={`The line, lit up on the page at ${s.proof.site}`} />}
      </figure>
      <Survey survey={s.survey} beaten={s.right ? "got this wrong. Not you." : "got this wrong too."} />
      {everyone >= 20 && <p className="small">Here, {Math.round((s.here.wrong / everyone) * 100)}% of {everyone} players got it wrong.</p>}
      <button ref={button} className="btn big main next" onClick={() => (game.done ? setSummary(true) : void next({ gameId, key: playerKey() }))}>{game.done ? "How did I do?" : "Next one"}</button>
    </section>
  );
}

type Mark = NonNullable<Game["done"]>["marks"][number];
/** The line people remember. Your worst moment if you had one, and your best if you didn't. */
export function verdictOn(marks: Mark[]): { about: string; line: string } {
  const worst = marks.reduce((x, y) => (y.points < x.points ? y : x));
  if (worst.points < 0) return { about: worst.question, line: `${worst.stake === 3 ? "Swore blind it was" : "Was pretty sure it was"} ${quoted(worst.picked)}. It was ${quoted(worst.answer)}. ${signed(worst.points)}.` };
  const best = marks.filter((m) => m.right).reduce<Mark | null>((x, y) => (!x || y.wrong > x.wrong ? y : x), null);
  return best ? { about: best.question, line: `Knew it was ${quoted(best.answer)}. ${best.wrong}% of those asked didn’t.` } : { about: "Five questions.", line: "Guessed every one, and got every one wrong." };
}

function Summary({ game, gameId, onAgain, onHarder }: { game: Game; gameId: string; onAgain: () => void; onHarder: () => void }) {
  const d = game.done!;
  const sign = useMutation(api.solo.sign);
  const [name, setName] = useState(lastName());
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); scrollTo(0, 0); }, []);
  const url = `${location.origin}/solo?vs=${gameId}`;
  const won = game.score > game.aiScore;
  const r = d.rival;
  const verdict = verdictOn(d.marks);
  const text = `${d.marks.map((m) => (m.right ? "🟨" : "🟥")).join("")} ${d.right} of ${game.of}, ${signed(game.score)} points. ${verdict.about} ${verdict.line} ${r?.finished && game.score > r.score ? `That beats you, ${r.name}.` : "Your turn."}`;
  async function share() {
    keepName(name.trim());
    sign({ gameId, key: playerKey(), name }).catch(() => {}); // not waited for: phones only share straight after a tap
    if (navigator.share) return void navigator.share({ text, url }).catch(() => {}); // they changed their mind
    try { await navigator.clipboard.writeText(`${text} ${url}`); setCopied("yes"); } catch { setCopied("no"); }
  }
  return (
    <section className="summary">
      <div>
        <h1 ref={heading} tabIndex={-1} className="outcome">{won ? `You beat ${game.aiName}.` : game.score === game.aiScore ? `Level with ${game.aiName}.` : `${game.aiName} beat you.`} <span>{signed(game.score)} to {signed(game.aiScore)}</span></h1>
        <div className="poster">
          <p className="about">{verdict.about}</p>
          <h2>{verdict.line}</h2>
          <p><strong>{d.right} of {game.of}</strong> <strong>{signed(game.score)} points</strong></p>
        </div>
        <Internet moment={(["nought", "bad", "bad", "good", "great", "perfect"] as const)[d.right] ?? "good"} id={gameId} />
        <form onSubmit={(e) => { e.preventDefault(); void share(); }}>
          <label className="field">Your name, so they know who sent it<input value={name} maxLength={14} autoComplete="given-name" onChange={(e) => { setName(e.target.value); setCopied(null); }} /></label>
          <div className="row">
            <button className="btn big main">{r ? `Send it back to ${r.name}` : "Challenge a friend"}</button>
            <button type="button" className="btn big" onClick={onAgain}>Five more</button>
            <button type="button" className="btn big" onClick={onHarder}>Change the AI</button>
          </div>
          <p role="status">{copied === "yes" ? "Copied. Paste it to a friend. They’ll get the same five." : copied === "no" ? <>Send them this link: <a href={url}>{url}</a></> : ""}</p>
        </form>
        {r && <p className="lede"><strong>{!r.finished ? `${r.name} hasn’t finished yet.` : game.score > r.score ? `You beat ${r.name}, who got ${signed(r.score)}.` : game.score === r.score ? `Dead heat with ${r.name}.` : `${r.name} got ${signed(r.score)}. Go again?`}</strong></p>}
        {won && d.quicker > 0 && <p className="lede">And you were {Math.round(d.quicker / 1000)} seconds quicker than the internet.</p>}
      </div>
      <div>
      <ol className="review" aria-label="Your answers">
        {d.marks.map((m) => <li key={m.question} className={m.right ? "ok" : "no"}><span>{m.right ? "Right" : "Wrong"}</span><p>{m.question}<strong>{m.right ? m.answer : `It’s ${quoted(m.answer)}. You said ${quoted(m.picked)}.`}</strong></p></li>)}
      </ol>
      <Lineup of="Same five questions, from memory. You get the speed bonus, they don’t." you={{ name: "You", score: game.score }} ais={d.lineup} />
      </div>
      <p className="small">{game.aiName} answered from memory with no searching, and gets no speed bonus. We always deal at least one it got wrong, if there is one.</p>
    </section>
  );
}
