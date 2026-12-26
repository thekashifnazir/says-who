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
