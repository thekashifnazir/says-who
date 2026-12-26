import { TITLE } from "../shared/title";

/** Stays at the top of the pages you read. It's a row of its own, so it never sits on the words. */
export const Back = () => (
  <nav className="back" aria-label="Way back"><a className="btn main" href="/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7" /></svg>Back to the door</a><a className="brand" href="/">{TITLE}</a></nav>
);
