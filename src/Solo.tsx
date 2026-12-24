import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useRef, useState } from "react";
import { api } from "../convex/_generated/api";
import { OPPONENTS } from "../shared/opponents";
import { PICTURES } from "../shared/pictures";
import type { Moment } from "../shared/lines";
import { Internet, Sound } from "./Internet";
import { keepName, keepSeen, lastName, playerKey, seenCards } from "./keys";
import { Survey } from "./Reveal";
import { loud, sayError } from "./types";

type Game = NonNullable<FunctionReturnType<typeof api.solo.view>>;
const SURE = [[1, "Just a guess"], [2, "Pretty sure"], [3, "Swear on it"]] as const;
const secs = (ms: number) => (ms / 1000).toFixed(1);

export function Solo({ against, onHome }: { against: string | null; onHome: () => void }) {
  const start = useMutation(api.solo.start);
  const [gameId, setGameId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [name, setName] = useState(lastName());
  const [ai, setAi] = useState("llama");
  const game = useQuery(api.solo.view, gameId ? { gameId, key: playerKey() } : "skip");
  const begin = async (rival: string | null) => {
    setError("");
    keepName(name.trim());
    try {
      setGameId(await start({ key: playerKey(), name, ai, seen: seenCards(), ...(rival ? { against: rival } : {}) }));
    } catch (e) {
      setError(sayError(e));
    }
  };
  return (
    <main className="solo">
      <p className="brand"><button className="plainlink" onClick={onHome}>Says Who?</button>{game && <span className="count">{game.number} of {game.of}</span>}<Sound /></p>
      {game && <p className="scores"><span className="you">You <strong>{game.score}</strong></span><span className="them">{game.aiName} <strong>{game.aiScore}</strong></span></p>}
      {!gameId ? (
        <section className="intro">
          <Internet moment="hello" id="solo" />
          <h1>Can you beat the internet?</h1>
          <p className="lede">Five things people get wrong. Answer from memory, before the internet finds the proof, and beat an AI doing the same.</p>
          {against && <p className="lede">Your friend sent you their five. Same questions, same AI, fair fight.</p>}
          <form onSubmit={(e) => { e.preventDefault(); void begin(against); }}>
            {!against && (
              <fieldset className="opponents">
                <legend>Who are you up against?</legend>
                {OPPONENTS.map((o) => (
                  <label key={o.id}>
                    <input type="radio" name="ai" checked={ai === o.id} onChange={() => setAi(o.id)} />
                    <span><strong>{o.name}</strong> <em>knew {o.right} of 16</em><small>{o.about}</small></span>
                  </label>
                ))}
              </fieldset>
            )}
            <label className="field">Your name <span className="small">(for challenges, optional)</span><input value={name} maxLength={14} onChange={(e) => setName(e.target.value)} /></label>
            <button className="btn big main">Go on, then</button>
          </form>
        </section>
      ) : !game ? <p aria-busy="true">Dealing…</p>
        : game.asking ? <Asking key={game.asking.id} card={game.asking} gameId={gameId} onError={setError} />
        : game.shown ? <Shown game={game} gameId={gameId} onAgain={() => void begin(null)} /> : null}
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  );
}

function Asking({ card, gameId, onError }: { card: NonNullable<Game["asking"]>; gameId: string; onError: (e: string) => void }) {
  const answer = useMutation(api.solo.answer);
  const [side, setSide] = useState<"a" | "b" | null>(null);
  const [sent, setSent] = useState(false);
  const [late, setLate] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    keepSeen(card.id);
    const t = setTimeout(() => setLate(true), card.internetMs);
    return () => clearTimeout(t);
  }, [card.id, card.internetMs]);
  const send = (stake: 1 | 2 | 3) => {
    if (!side) return;
    setSent(true);
    answer({ gameId, key: playerKey(), card: card.id, side, stake }).catch((e: unknown) => { setSent(false); onError(sayError(e)); });
  };
  return (
    <section>
      <h1 ref={heading} tabIndex={-1} className="question">{card.question}</h1>
      <div className="race" role="img" aria-label="The internet is looking it up">
        <span style={{ animationDuration: `${card.internetMs}ms` }} />
      </div>
      <Internet moment={late ? "late" : "search"} id={card.id} />
      <div className="sides" role="group" aria-label="Pick a side">
        {(["a", "b"] as const).map((s) => (
          <button key={s} className={`side ${s}`} aria-pressed={side === s} disabled={sent} onClick={() => setSide(s)}>
            <span className={`claim ${loud(card.a, card.b)}`}>{card[s]}</span>
          </button>
        ))}
      </div>
      {side && (
        <div className="sure" role="group" aria-label="How sure are you?">
          <p>How sure are you?</p>
          {SURE.map(([n, label]) => <button key={n} className="btn" disabled={sent} onClick={() => send(n)}>{label}<small>+{n * 100} or −{n * 50}</small></button>)}
        </div>
      )}
    </section>
  );
}

function Shown({ game, gameId, onAgain }: { game: Game; gameId: string; onAgain: () => void }) {
  const next = useMutation(api.solo.next);
  const s = game.shown!;
  const [summary, setSummary] = useState(false);
  const everyone = s.here.right + s.here.wrong;
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => { button.current?.focus({ preventScroll: true }); }, [s.question, summary]);
  if (summary && game.done) return <Summary game={game} gameId={gameId} onAgain={onAgain} />;
  const moment: Moment = !s.right ? "solowrong" : !s.ai.right ? "soloai" : "soloright";
  return (
    <section className="shown">
      <h1 className={`ruling ${s.right ? "good" : "bad"}`} aria-live="polite">{s.right ? (!s.ai.right ? `You beat ${game.aiName}.` : s.beatInternet ? "You beat the internet." : "You’re right.") : `It was “${s.claim}”.`}</h1>
      <Internet moment={moment} id={s.id} />
      <p className="ailine">🤖 {game.aiName} said {s.ai.claim}{s.ai.sure === 3 ? " and swore on it" : ""}. {s.ai.right ? "It was right." : <strong>It was wrong.</strong>}</p>
      <p className="mine">{s.points > 0 ? `+${s.points}` : `−${-s.points}`} · You took {secs(s.ms)}s. The internet took {secs(s.internetMs)}s to find it.</p>
      <Survey survey={s.survey} beaten={s.right ? "got this wrong. Not you." : "got this wrong too."} />
      <figure className="clipping">
        <blockquote cite={s.proof.url}><mark>{s.proof.quote}</mark></blockquote>
        <figcaption><a href={s.proof.url} target="_blank" rel="noreferrer">{s.proof.site}</a></figcaption>
        {PICTURES.has(s.id) && <img className="page" src={`/pages/${s.id}.webp`} width={1000} height={560} loading="lazy" alt={`The line, lit up on the page at ${s.proof.site}`} />}
      </figure>
      <div>
        {everyone >= 20 && <p className="small">Here, {Math.round((s.here.wrong / everyone) * 100)}% of {everyone} players got it wrong.</p>}
      </div>
      <button ref={button} className="btn big main next" onClick={() => (game.done ? setSummary(true) : void next({ gameId, key: playerKey() }))}>{game.done ? "How did I do?" : "Next one"}</button>
    </section>
  );
}

function Summary({ game, gameId, onAgain }: { game: Game; gameId: string; onAgain: () => void }) {
  const d = game.done!;
  const [copied, setCopied] = useState(false);
  const url = `${location.origin}/solo?vs=${gameId}`;
  const text = `${d.marks.map((m) => (m ? "🟩" : "🟥")).join("")} I got ${d.right} of ${game.of} from memory${game.score > game.aiScore ? ` and beat ${game.aiName}` : ""}. Your turn.`;
  async function share() {
    try {
      if (navigator.share) await navigator.share({ text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); setCopied(true); }
    } catch { /* they changed their mind */ }
  }
  const r = d.rival;
  return (
    <section className="summary">
      <p className="marks" aria-hidden="true">{d.marks.map((m, i) => <span key={i} className={m ? "ok" : "no"} />)}</p>
      <h1>{d.right} of {game.of}. {game.score} points.</h1>
      <Internet moment={d.right === game.of ? "perfect" : d.right >= 3 ? "good" : "bad"} id={gameId} />
      <p className="lede">{d.beatInternet === 0 ? "The internet won every round. It’ll be unbearable." : `You beat the internet ${d.beatInternet} ${d.beatInternet === 1 ? "time" : "times"}, from memory.`}</p>
      <p className="lede">{game.score > game.aiScore ? `And you beat ${game.aiName}, which got ${game.aiScore}.` : game.score === game.aiScore ? `Level with ${game.aiName}.` : `${game.aiName} got ${game.aiScore}. Have another go.`}</p>
      {r && <p className="lede">{!r.finished ? `${r.name} hasn’t finished yet.` : game.score > r.score ? `You beat ${r.name}, who got ${r.score}.` : game.score === r.score ? `Dead heat with ${r.name}.` : `${r.name} got ${r.score}. Bad luck.`}</p>}
      <div className="row">
        <button className="btn big main" onClick={() => void share()}>{copied ? "Copied" : "Challenge a friend"}</button>
        <button className="btn big" onClick={onAgain}>Five more</button>
      </div>
      <p className="small">{game.aiName} answered from memory with no searching. Its answers and the search times were saved on 24 December 2026. We always deal at least one it got wrong, if there is one.</p>
    </section>
  );
}
