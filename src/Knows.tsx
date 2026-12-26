import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { playerKey } from "./keys";
import type { Go } from "./types";

export const knows = (n: number) => (n ? `The street knows ${n === 1 ? "one thing" : `${n} things`} about you` : "What the street knows about you");
/** Quietly, once they've asked how it went. It only counts when there's something to count. */
export function Knows({ go }: { go: Go }) {
  const file = useQuery(api.memory.file, { key: playerKey() });
  return <a className="link knows" href="/street" onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go("/street"); }}>{knows(file?.notes.length ?? 0)}</a>;
}
