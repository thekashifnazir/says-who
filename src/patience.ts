/** Something ought to have happened by now, in milliseconds. */
export const LONG = 9000;
export class TooSlow extends Error {}

/** Waits, but not for ever. What it was waiting for carries on, so whoever asked has to say what happens if it turns up late. */
export function inTime<T>(job: Promise<T>, ms = LONG): Promise<T> {
  return new Promise((yes, no) => {
    const t = setTimeout(() => no(new TooSlow()), ms);
    job.then(yes, no).finally(() => clearTimeout(t));
  });
}
