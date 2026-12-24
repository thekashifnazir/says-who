import { Cloud } from "./Internet";
import { signed } from "./Solo";
import type { Mine, Room } from "./types";

const ranked = (room: Room) => [...room.players].sort((x, y) => y.score - x.score);
const listed = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? "Nobody"));
const place = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;

/** Where a person would have come if every AI had played the same questions. */
export function Lineup({ of, you, ais }: { of: string; you: { name: string; score: number }; ais: { name: string; score: number }[] }) {
  const rows = [{ ...you, me: true }, ...ais.map((x) => ({ ...x, me: false }))].sort((x, y) => y.score - x.score || Number(y.me) - Number(x.me));
  const beaten = ais.filter((x) => x.score < you.score).length;
  return (
    <section className="lineup">
      <h2>{beaten === 0 ? `Every AI beat ${you.name === "You" ? "you" : you.name}` : `${you.name} beat ${beaten === ais.length ? `all ${ais.length}` : `${beaten} of ${ais.length}`} AIs`}</h2>
      <ol>{rows.map((r) => <li key={`${r.name}${r.me}`} className={r.me ? "me" : ""}><span>{r.me ? "" : "🤖 "}{r.name}</span><strong>{signed(r.score)}</strong></li>)}</ol>
      <p className="small">{of}</p>
    </section>
  );
}

/** Everything stops for whoever got there first. */
export function FinalStage({ room }: { room: Room }) {
  const order = ranked(room);
  const top = order.filter((p) => p.score === order[0]?.score); // a tie is a tie
  const rest = order.slice(top.length);
  const [first] = order;
  const spoon = rest.length > 1 && rest.at(-1)!.score < 0 ? rest.at(-1) : null;
  return (
    <section className="body podium">
      <div className="confetti" aria-hidden="true">{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.12}s`, animationDuration: `${2.4 + (i % 5) * 0.35}s` }} />)}</div>
      <div className="champ-side">
      <p className="champ" aria-hidden="true">{top.map((p) => p.face).join("")}</p>
      <h1>{listed(top.map((p) => p.name))} {top.length > 1 ? "win" : "wins"}.</h1>
      <p className="lede">{signed(first?.score ?? 0)} points, and unbearable until at least Tuesday.</p>
      <ol start={top.length + 1}>{rest.slice(0, 4).filter((p) => p !== spoon).map((p) => <li key={p.id}>{p.face} {p.name} <strong>{signed(p.score)}</strong></li>)}</ol>
      {room.versus.room + room.versus.internet > 0 && <p className="lede">{room.versus.internet > room.versus.room ? `But the internet beat the lot of you, ${room.versus.internet} to ${room.versus.room}.` : room.versus.room > room.versus.internet ? `And between you, you beat the internet ${room.versus.room} to ${room.versus.internet}.` : `You and the internet finished level, ${room.versus.room} all.`}</p>}
      {spoon && <p className="spoon">🥄 Wooden spoon: {spoon.name}, on {signed(spoon.score)}. Magnificent.</p>}
      </div>
      {room.lineup.length > 0 && first && <Lineup of="The same ten questions, from memory." you={first} ais={room.lineup} />}
    </section>
  );
}

export function FinalPhone({ room, mine }: { room: Room; mine: NonNullable<Mine> }) {
  const order = ranked(room);
  const me = order.find((p) => p.id === mine.playerId);
  const n = order.findIndex((p) => p.score === me?.score) + 1;
  const top = order.filter((p) => p.score === order[0]?.score);
  return <><Cloud mood={n === 1 ? "shocked" : "pleased"} /><h1>{n === 1 ? top.length > 1 ? "You win! So did they." : "You win!" : `${listed(top.map((p) => p.name))} ${top.length > 1 ? "win" : "wins"}.`}</h1><p className="mine">{n === 1 ? "Tell everyone. They love that." : `You came ${place(n)} of ${order.length}, on ${signed(me?.score ?? 0)}.`}</p></>;
}
