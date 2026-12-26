import { news } from "../shared/arrival";
import { coming } from "./studio/coming";
import "./twisted.css";

/** Why the clock's just jumped. It sits over the words beside the number, so the number's still there to see. */
export function Twisted() {
  const { twist, fresh, code } = coming, says = twist && fresh ? news(twist, code) : "";
  return (
    <>
      {says && <span className={`twisted ${twist!.seconds > 0 ? "good" : "bad"}`} aria-hidden="true">{says}</span>}
      <span className="sr" role="status">{says}</span>
    </>
  );
}

/** The clock's standing still, and it's meant to be. It takes the place of the words beside the number. */
export function Stopped() {
  return coming.stopped ? <em className="stopped"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.500 2v8M8.500 2v8" /></svg>Stopped while {coming.he} {coming.he === "they" ? "talk" : "talks"}</em> : null;
}
