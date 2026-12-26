import type { PersonId } from "../shared/game";
import { PEOPLE_IDS, WHO } from "./types";

/** Three faces to choose from. Ordinary radio buttons underneath, so the arrow keys work and so does index.html before any of this arrives. */
export function WhoPicker({ value, onPick, name, small = false }: { value: PersonId; onPick: (who: PersonId, from: HTMLElement) => void; name: string; small?: boolean }) {
  return (
    <fieldset className={`whos ${small ? "small" : ""}`}>
      <legend className="sr">{small ? "Whose names?" : "Who’s at the door?"}</legend>
      {PEOPLE_IDS.map((id) => (
        <label key={id} data-who={id}><input type="radio" name={name} value={id} checked={value === id} onChange={(e) => onPick(id, e.currentTarget.parentElement!)} /><i aria-hidden="true" /><b>{WHO[id].short}</b>{!small && <span>{WHO[id].line}</span>}</label>
      ))}
    </fieldset>
  );
}
