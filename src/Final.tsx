import { Cloud } from "./Internet";
import { signed } from "./Solo";
import type { Mine, Room } from "./types";

const ranked = (room: Room) => [...room.players].sort((x, y) => y.score - x.score);
const place = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;

/** Everything stops for whoever got there first. */
export function FinalStage({ room }: { room: Room }) {
  const [first, ...rest] = ranked(room);
  return (
    <section className="body podium">
      <p className="champ" aria-hidden="true">{first?.face}</p>
      <h1>{first?.name} wins.</h1>
      <p className="lede">{signed(first?.score ?? 0)} points, and unbearable until at least Tuesday.</p>
      <ol start={2}>{rest.slice(0, 4).map((p) => <li key={p.id}>{p.face} {p.name} <strong>{signed(p.score)}</strong></li>)}</ol>
    </section>
  );
}

export function FinalPhone({ room, mine }: { room: Room; mine: NonNullable<Mine> }) {
  const order = ranked(room);
  const n = order.findIndex((p) => p.id === mine.playerId) + 1;
  return <><Cloud mood={n === 1 ? "shocked" : "pleased"} /><h1>{n === 1 ? "You win!" : `${order[0].name} wins.`}</h1><p className="mine">{n === 1 ? "Tell everyone. They love that." : `You came ${place(n)} of ${order.length}, on ${signed(order[n - 1]?.score ?? 0)}.`}</p></>;
}
