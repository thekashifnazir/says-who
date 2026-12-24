import type { Moment } from "../shared/lines";
import { setMuted, useLine, useMuted, useTalking } from "./voice";

export type Mood = "smug" | "looking" | "shocked" | "pleased" | "cross";
const PUFFS = [[52, 92, 34], [88, 62, 42], [134, 70, 38], [164, 98, 28], [112, 100, 40], [80, 104, 34]] as const;

/** The internet, in person. It lives in the cloud, so it is one. */
export function Cloud({ mood }: { mood: Mood }) {
  const talking = useTalking();
  const wide = mood === "shocked";
  return (
    <svg className={`cloud ${mood} ${talking ? "talking" : ""}`} viewBox="8 8 194 138" aria-hidden="true">
      <g className="puffs">
        {PUFFS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r + 4} fill="var(--ink)" />)}
        {PUFFS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" />)}
      </g>
      <g stroke="var(--ink)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {mood === "pleased" ? <path d="M74 82q9-12 18 0M120 82q9-12 18 0" /> : (
          <>
            <g className="eyes" fill="var(--ink)" stroke="none">
              <ellipse cx="84" cy="82" rx={wide ? 9 : 7.5} ry={wide ? 12 : 9} /><ellipse cx="128" cy="82" rx={wide ? 9 : 7.5} ry={wide ? 12 : 9} />
              <circle cx="87" cy="78" r="2.6" fill="#fff" /><circle cx="131" cy="78" r="2.6" fill="#fff" />
            </g>
            {(mood === "smug" || mood === "cross") && <g className="lids"><path d="M72 81V68h24v13zM116 81V68h24v13z" fill="#fff" stroke="none" /><path d="M73 81h22M117 81h22" /></g>}
          </>
        )}
        <path className="brows" d={mood === "cross" ? "M72 62l22 8M140 62l-22 8" : wide ? "M74 56q9-7 18 0M120 56q9-7 18 0" : "M73 64q10-4 21 0M118 56q10-9 21-2"} />
        <g className="mouth">
          {mood === "smug" && <path d="M88 109q20 11 40-7" />}
          {mood === "looking" && <path d="M97 109h20" />}
          {mood === "shocked" && <ellipse cx="107" cy="112" rx="8" ry="10" fill="var(--ink)" />}
          {mood === "pleased" && <path d="M86 101h42q-3 21-21 21t-21-21z" fill="var(--ink)" />}
          {mood === "cross" && <path d="M88 112q7-9 13 0t13 0 13-2" />}
        </g>
      </g>
    </svg>
  );
}

export const MOODS: Record<Moment, Mood> = {
  hello: "smug", search: "looking", found: "smug", right: "smug", bothwrong: "pleased", roomright: "cross", roomwrong: "pleased", cantsettle: "cross", failed: "cross",
  opinion: "smug", pitch: "looking", otherside: "looking", again: "smug", moved: "shocked", nobody: "pleased", tied: "cross", winner: "pleased",
  soloright: "cross", guessright: "smug", solowrong: "pleased", soloai: "shocked", late: "smug", perfect: "shocked", guesswrong: "smug", nought: "pleased", great: "cross", good: "smug", bad: "pleased", lobby: "smug", ask: "smug", lastone: "smug",
};

/** The cloud and what it's saying. The words are always there, sound or no sound. */
export function Internet({ moment, id, say, className = "" }: { moment: Moment | null; id: string; say?: string; className?: string }) {
  const line = useLine(moment, id) || say;
  return (
    <div className={`internet ${className}`}>
      <Cloud mood={moment ? MOODS[moment] : "smug"} />
      <p className="bubble" key={line}>{line}</p>
    </div>
  );
}

export function Sound() {
  const muted = useMuted();
  return (
    <button className="sound" aria-pressed={!muted} onClick={() => setMuted(!muted)}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 19V5L7.500 9.500z" fill="currentColor" />{muted ? <path d="M16 9.500l5 5M21 9.500l-5 5" /> : <path d="M15.500 9a4 4 0 010 6M18.500 6.500a8 8 0 010 11" />}
      </svg>
      {muted ? "Sound off" : "Sound on"}
    </button>
  );
}
