import { WHO } from "./types";
import type { PersonId } from "../shared/game";

/** Your best questions, funniest first, exactly as you said them. Any that gave you away are on the page already. */
export function Asked({ person, asked, shown = [] }: { person: PersonId; asked: string[]; shown?: string[] }) {
  const rest = asked.filter((q) => !shown.some((s) => s.includes(q.replace(/^…|…$/g, ""))));
  if (!rest.length) return null;
  return <div className="slip your-words"><b>You really asked {WHO[person].his === "her" ? "her" : "him"} this</b><ol>{rest.map((q) => <li key={q}>“{q}”</li>)}</ol></div>;
}
