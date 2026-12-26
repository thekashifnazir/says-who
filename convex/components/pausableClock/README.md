# Pausable clock

A countdown for [Convex](https://convex.dev) that lives on the server. You can hold it, let it go and move its end, and your function runs once when the time's up.

Use it for a quiz, an auction, a chess clock or a turn in a game: anything where a phone can't be trusted with the time, and the time doesn't always run.

## Install

Copy this folder to `convex/components/pausableClock`, add it to `convex/convex.config.ts`, and run `npx convex dev`. It isn't on npm.

```ts
import { defineApp } from "convex/server";
import pausableClock from "./components/pausableClock/convex.config";

const app = defineApp();
app.use(pausableClock);
export default app;
```

## An auction

Ten seconds from the last bid, and the auctioneer can stop for a question.

```ts
const clock = components.pausableClock.lib;

export const bid = mutation({ args: { lot: v.id("lots"), pounds: v.number() }, handler: async (ctx, { lot, pounds }) => {
  const { best, sold } = (await ctx.db.get("lots", lot))!;
  if (sold || pounds <= best) throw new ConvexError("Too late, or too low.");
  await ctx.db.patch("lots", lot, { best: pounds });
  await ctx.runMutation(clock.start, { key: lot, seconds: 10, onDone: await createFunctionHandle(internal.auction.gone) });
} });
export const question = mutation({ args: { lot: v.id("lots") }, handler: (ctx, { lot }) => ctx.runMutation(clock.hold, { key: lot, atMost: 60 }) });
export const answered = mutation({ args: { lot: v.id("lots") }, handler: (ctx, { lot }) => ctx.runMutation(clock.resume, { key: lot }) });
export const time = query({ args: { lot: v.id("lots") }, handler: (ctx, { lot }) => ctx.runQuery(clock.read, { key: lot }) });
export const gone = internalMutation({ args: { key: v.string() }, returns: v.null(), handler: async (ctx, { key }) => {
  await ctx.db.patch("lots", ctx.db.normalizeId("lots", key)!, { sold: true });
  return null;
} });
```

In the browser, ask once and count down by yourself. Convex sends a new one only when somebody changes the clock.

```tsx
const clock = useQuery(api.auction.time, { lot }), [, tick] = useState(0);
useEffect(() => { const timer = setInterval(() => tick((n) => n + 1), 250); return () => clearInterval(timer); }, []);
const { left, running } = clock ? reading(clock, Date.now()) : { left: 0, running: false }; // from pausableClock/time
```

Check who's asking in your own functions. The component can't see who's signed in.

## What it does

`key` is any string of yours. There's one clock for each.

| Call | What happens |
|---|---|
| `start({ key, seconds, onDone, at? })` | A new clock, going now, or from `at`. It replaces any other with that key |
| `hold({ key, atMost? })` | Stops it. With `atMost`, it carries on by itself after that many seconds |
| `resume({ key, at? })` | Carries on, now or at a time |
| `add({ key, seconds })` | More time, or less if it's negative. A held clock stays held |
| `stop({ key })` | Gone, and it never goes off. `true` if there was one |
| `read({ key })` | The clock, or `null` |

Times (`at`, and everything below) are in milliseconds, like `Date.now()`. All but `stop` give back the clock:

| Field | What it is |
|---|---|
| `left` | How long there was to go at `from` |
| `from` | When it starts, or last started, going down. `null` if it's held till you say |
| `endsAt` | When it'll go off, or `null` if it's held till you say |
| `setAt` | When it was last changed. Handy for spotting a phone whose own clock is wrong |

`hold`, `resume` and `add` give back `null`, and do nothing, if there's no clock or its time is already up.

`onDone` is a function handle for a mutation that takes `{ key }` and returns null.

## What you can count on

- **Never twice, and never early by the server's clock.** Each change cancels the old job. If that job's already running, its number's out of date and it does nothing.
- **It survives a restart.** The clock's a row and its end's a scheduled job. If the server was down when the time came, it goes off when it's back.
- **Two changes at once are fine.** Convex puts them one after the other, and both count.
- **Up means up.** If the end's job is running late, nobody can sneak in and add time. Only `start` and `stop` still work.
- **Your function and the end of the clock are one transaction.** If yours throws, what it did is undone and it's tried once more by itself.
- **It tidies up.** The row goes when the clock ends or stops. A clock held for good stays till you say, so use `atMost` or `stop`.

## Taking it out again

Clocks still going when you unmount it never go off. So first, for each one, `read` it, book its `endsAt` some other way and `stop` it. `handBack` in this repo's `convex/games.ts` does that.

## What it doesn't do

- Tell you about each second. Work that out from `read`.
- Run an action. Have your mutation schedule one.
- Promise the exact moment. It goes off when Convex gets to the job, usually within a fraction of a second.
- Count up, repeat, or keep a history.

## Tests

`npx vitest run convex/components/pausableClock`. To use it in your own, `register` in `testing.setup.ts` adds it to a `convex-test` instance.

MIT, the same as the repo it's in.
