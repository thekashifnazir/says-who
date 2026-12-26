import { useEffect, useRef, useState } from "react";
import { guestSays, type AnyCard } from "../shared/guestfronts";
import { PEOPLE } from "../shared/people";
import { toSpare } from "./best";
import { inked, paint, parts, TALL, WIDE } from "./card";
import { FRONTS } from "../shared/fronts";
import "./mantelpiece.css";

const LEAN = [-2.2, 1.6, -0.8, 2.4, -1.5, 0.9];
const BULBS = ["#ff6f57", "#ffe04a", "#83cdff", "#7ed321"];

/** What's on the front. */
const says = ({ person, guest, front = 0 }: AnyCard) => (guest ? guestSays(guest, front) : person === "guest" ? FRONTS.neighbour[0]!.says : (FRONTS[person][front] ?? FRONTS[person][0]!).says);
/** The whole card in words, for anybody who can't see it. */
export function label(card: AnyCard): string {
  const { message, signature, note, asked, under } = parts(card);
  const from = card.person === "guest" ? (card.guest?.title ?? "somebody") : PEOPLE[card.person].title;
  return `Christmas card from ${from[0]!.toLowerCase()}${from.slice(1)}. ${message} ${signature.replace(/([^.!?)])$/, "$1.")}${note ? ` ${card.called} is crossed out. ${note}` : ""}${asked ? ` You asked: ${asked} ${under}` : ""}${card.spare ? ` With ${toSpare(card.spare)}.` : ""}`.trim();
}

function Picture({ card, size }: { card: AnyCard; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { code, message, how, name, called, person, front, pause, asked, guest } = card;
  useEffect(() => {
    let gone = false;
    void inked(person).then(() => { if (!gone && ref.current) paint(ref.current, card, size); });
    return () => { gone = true; };
  }, [code, message, how, name, called, person, front, pause, asked, JSON.stringify(guest), size]); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} width={WIDE * size} height={TALL * size} aria-hidden="true" />;
}

/** One string, hung in loops. It repeats along the wall, however long that is. */
function Lights() {
  return (
    <svg className="lights" aria-hidden="true">
      <defs>
        <pattern id="bulbs" width="240" height="64" patternUnits="userSpaceOnUse">
          <path d="M0 6Q60 46 120 6Q180 46 240 6" fill="none" stroke="#14213d" strokeWidth="4" />
          {[[30, 21], [90, 21], [150, 21], [210, 21]].map(([x, y], i) => (
            <g key={x} className={i % 2 ? "bulb odd" : "bulb"} transform={`translate(${x} ${y})`}>
              <rect x="-5" y="-4" width="10" height="9" rx="2" fill="#14213d" />
              <path d="M-8 6Q-12 22 0 31Q12 22 8 6Z" fill={BULBS[i]} stroke="#14213d" strokeWidth="3.500" strokeLinejoin="round" />
              <path d="M-3 12Q-5 18 -2 22" fill="none" stroke="#fff" strokeWidth="2.500" strokeLinecap="round" />
            </g>
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="64" fill="url(#bulbs)" />
    </svg>
  );
}

const ink = { stroke: "#14213d", strokeWidth: 5, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const Candle = () => (
  <svg className="thing" viewBox="0 0 90 170" aria-hidden="true">
    <path className="flame" d="M45 8Q64 34 45 50Q26 34 45 8Z" fill="#ffe04a" {...ink} />
    <path d="M45 50V62" {...ink} />
    <path d="M26 62H64V146H26Z" fill="#ff6f57" {...ink} /><path d="M26 74Q34 96 40 76T52 78T64 74V62H26Z" fill="#fff" {...ink} />
    <path d="M8 144H82L72 166H18Z" fill="#ffe04a" {...ink} />
  </svg>
);
const Pudding = () => (
  <svg className="thing" viewBox="0 0 150 140" aria-hidden="true">
    <circle cx="75" cy="80" r="54" fill="#6b3a26" {...ink} />
    <path d="M23 66Q34 96 48 78Q60 108 74 82Q90 104 100 78Q114 92 127 66Q112 26 75 26Q38 26 23 66Z" fill="#fff" {...ink} />
    <path d="M72 24Q48 26 42 8Q66 4 74 20Q84 2 108 8Q102 28 78 24Z" fill="#2f9e5b" {...ink} /><circle cx="75" cy="22" r="8" fill="#ff6f57" {...ink} />
    <path d="M12 126H138" {...ink} strokeWidth="12" />
  </svg>
);

/** The cards you've been sent, standing in a row. Tap one to read it properly. */
export function Mantelpiece({ cards }: { cards: AnyCard[] }) {
  const [open, setOpen] = useState<AnyCard | null>(null);
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) box.current?.showModal(); }, [open]);
  if (!cards.length) return null;
  return (
    <section className={`mantel ${cards.length === 1 ? "just-one" : ""}`} aria-label={cards.length === 1 ? "Your Christmas card" : `Your ${cards.length} Christmas cards`}>
      <div className="along"><div className="room">
        <div className="wall">
          <Lights />
          <Candle />
          <ul>
            {cards.map((card, i) => (
              <li key={card.code} data-who={card.person} style={{ rotate: `${LEAN[i % LEAN.length]}deg` }}>
                <button type="button" aria-haspopup="dialog" aria-label={`${label(card)} See it big.`} onClick={() => setOpen(card)}><Picture card={card} size={0.5} /></button>{card.spare && <small className="spared" aria-hidden="true">{toSpare(card.spare)}</small>}
              </li>
            ))}
          </ul>
          <Pudding />
        </div>
        <div className="shelf" aria-hidden="true" />
      </div></div>
      <dialog ref={box} className="bigcard" aria-label="A Christmas card" onClose={() => setOpen(null)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        {open && (
          <div>
            <div role="img" aria-label={`${says(open)}. ${label(open)}`}><Picture card={open} size={1} /></div>
            <button type="button" className="btn main" onClick={() => box.current?.close()}>Put it back</button>
          </div>
        )}
      </dialog>
    </section>
  );
}
