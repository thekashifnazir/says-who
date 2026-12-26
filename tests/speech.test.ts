import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { filed, plan, lastWords, LOST, pieces, sentences, TONES, VOICES, wanted } from "../convex/lib/speech";
import { library } from "../eval/lines";
import { answer } from "../shared/brain";
import { NAME_SECONDS, SECONDS, type PersonId } from "../shared/game";
import { ORDER } from "../shared/people";
import { jo, sam, start } from "./helpers";

// Nothing holds your partner up in here, so the clock's the clock. That has its own tests, in arrival.test.ts.
vi.mock("../shared/arrival", async (real) => ({ ...(await real<typeof import("../shared/arrival")>()), draw: () => null }));

vi.mock("../shared/brain", async (real) => ({ ...(await real<typeof import("../shared/brain")>()), answer: vi.fn(), opener: () => "Only me! I've brought your ladder back." }));
const brain = vi.mocked(answer), WEEK = 7 * 24 * 3600 * 1000;
const says = (text: string, suspicion = 0) => brain.mockResolvedValueOnce({ text, mood: "chatty", suspicion, slipped: false, trick: "" });

let asked: { voice: string; text: string; model: string; key: string }[], broken: number, sentry: string[];
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("ELEVENLABS_API_KEY", "secret-key");
  vi.stubEnv("SENTRY_DSN", "https://abc@sentry.test/1");
  asked = []; broken = 0; sentry = [];
  brain.mockReset();
  vi.stubGlobal("fetch", async (url: string, init: { body: string; headers: Record<string, string> }) => {
    if (url.includes("sentry.test")) { sentry.push(init.body); return new Response(""); }
    const { text, model_id } = JSON.parse(init.body) as { text: string; model_id: string };
    asked.push({ voice: /text-to-speech\/(\w+)/.exec(url)![1]!, text, model: model_id, key: init.headers["xi-api-key"]! });
    return broken ? new Response("", { status: broken }) : new Response(new Blob([`sound of ${text}`]));
  });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.useRealTimers(); });

type T = ReturnType<typeof start>;
const soon = async (t: T) => { for (let i = 0; i < 3; i++) { await vi.advanceTimersByTimeAsync(1); const all = t.finishInProgressScheduledFunctions(); await vi.advanceTimersByTimeAsync(400); await all; } };
const clips = (t: T) => t.run((ctx) => ctx.db.query("clips").collect());
const files = (t: T) => t.run(async (ctx) => (await ctx.db.system.query("_storage").collect()).length);
async function record(t: T, person: PersonId, ...texts: string[]) {
  await t.action(internal.speech.add, { clips: await Promise.all(texts.map(async (x) => ({ person, hash: await filed(person, x), sound: btoa(`recorded ${x}`) }))) });
}
async function open(t: T, from = "203.0.113.1", key = sam) {
  const as = t.withRequestMetadata({ ip: from }), { code } = await as.mutation(api.games.start, { key, person: "neighbour" });
  return {
    code, view: async (who = key) => (await t.query(api.games.view, { code, key: who }))!,
    say: async (words: string) => { await as.action(api.games.say, { code, key, words }); await soon(t); },
    introduce: (words: string) => as.mutation(api.games.introduce, { code, key, words }),
  };
}

it("a line's put together from its recordings, the longest first, and only the rest is new", () => {
  expect(sentences("It says Ke... sorry, van going past. 'Fragile.' Yes! 3 of them.")).toEqual(["It says Ke...", "sorry, van going past.", "'Fragile.'", "Yes!", "3 of them."]);
  expect(pieces("Mate! Good doorframe, that. Ha!")).toEqual(["Mate! Good doorframe, that. Ha!"]);
  expect(pieces("Just put Ke... sorry, hiccups.")).toEqual(["Just put Ke...", "sorry, hiccups."]);
  const have = new Set(["One two.", "Three four.", "One two. Three four.", "Five six."]), has = (x: string) => (have.has(x) ? x : undefined);
  expect(plan("One two. Three four. Five six.", has)).toEqual([{ got: "One two. Three four." }, { got: "Five six." }]);
  expect(plan("One two. Oh! This one's new. And so is this. Five six.", has)).toEqual([{ got: "One two." }, { text: "Oh! This one's new." }, { text: "And so is this." }, { got: "Five six." }]);
  expect(wanted("One two. Three four.")).toEqual(["One two.", "One two. Three four.", "Three four."]);
});

it("every ready-written line can be made from the library, whoever's saying it", async () => {
  for (const person of ORDER) {
    const all = new Set(library(person).map((p) => p.text)), has = (x: string) => (all.has(x) ? x : undefined);
    for (const text of [...LOST, lastWords("wrong", "Keith").replace("Keith", { neighbour: "Keith", gym: "Kofi", boss: "Margaret" }[person])]) expect(plan(text, has).every((p) => "got" in p), text).toBe(true);
    for (const text of all) expect(text).not.toMatch(/[{}]|undefined|null/);
  }
});

it("plays recordings that are there, without asking anybody", async () => {
  const t = start();
  await record(t, "neighbour", "Only me! I've brought your ladder back.", "It just says Fragile.", "I've had it since Tuesday.");
  const g = await open(t);
  expect((await g.view()).voice).toMatchObject({ line: 0, coming: false, clips: [expect.any(String)] });
  says("It just says Fragile. I've had it since Tuesday.");
  await g.say("What's on the parcel?");
  const { voice, lines } = await g.view();
  expect(voice).toMatchObject({ line: lines.length - 1, coming: false });
  expect(voice!.clips).toHaveLength(2);
  expect(asked).toEqual([]);
});

it("says every line with some feeling, and never tells them to clear their throat", () => {
  const tones = [...Object.values(TONES).flatMap((m) => Object.values(m).flat()), ...ORDER.flatMap((p) => library(p).map((x) => x.tag))];
  for (const tone of new Set(tones)) { expect(tone).toMatch(/^[a-z ,]+$/); expect(tone).not.toMatch(/\bclear/); }
});

it("half recorded, half new: he can start on the first bit while the rest's being made", async () => {
  const t = start();
  await record(t, "neighbour", "Only me! I've brought your ladder back.", "It just says Fragile.");
  const g = await open(t), done: ((r: Response) => void)[] = [];
  vi.stubGlobal("fetch", (_url: string, init: { body: string }) => new Promise<Response>((yes) => { asked.push({ voice: "", text: (JSON.parse(init.body) as { text: string }).text, model: "", key: "" }); done.push(yes); }));
  says("It just says Fragile. The courier winked at me. I winked back.");
  await t.action(api.games.say, { code: g.code, key: sam, words: "What's on the parcel?" });
  expect((await g.view()).voice).toMatchObject({ coming: true, clips: [expect.any(String), null, null] });
  await vi.advanceTimersByTimeAsync(1);
  await vi.waitFor(() => expect(done).toHaveLength(2)); // both at once
  expect(asked.map((a) => a.text)).toEqual(["[deadpan] The courier winked at me.", "[deadpan] I winked back."]);
  done[1]!(new Response(new Blob(["b"])));
  await vi.waitFor(async () => expect((await g.view()).voice).toMatchObject({ coming: true, clips: [expect.any(String), null, expect.any(String)] })); // still in order
  done[0]!(new Response(new Blob(["a"])));
  await vi.waitFor(async () => expect((await g.view()).voice).toMatchObject({ coming: false, clips: [expect.any(String), expect.any(String), expect.any(String)] }));
  await t.finishInProgressScheduledFunctions();
});

it("makes a new line there and then, keeps it, and doesn't make it twice", async () => {
  const t = start(), g = await open(t);
  expect((await g.view()).voice).toEqual({ line: 0, coming: true, clips: [null] }); // the first line's being made
  await soon(t);
  expect((await g.view()).voice).toMatchObject({ line: 0, coming: false, clips: [expect.any(String)] });
  says("I've never seen a goose so pleased.");
  await g.say("Seen the goose?");
  expect((await g.view()).voice).toMatchObject({ line: 2, coming: false, clips: [expect.any(String)] });
  expect(asked.at(-1)).toEqual({ voice: VOICES.neighbour, text: "[cheerful, chatty] I've never seen a goose so pleased.", model: "eleven_v4_turbo", key: "secret-key" });
  const before = asked.length, again = await open(t, "203.0.113.2", jo);
  says("I’ve never seen a goose so pleased."); // a curly one's the same
  await again.say("Seen the goose?");
  expect((await again.view()).voice!.clips).toHaveLength(1);
  expect(asked).toHaveLength(before);
});

it("the words don't wait for the voice", async () => {
  const t = start(), g = await open(t);
  const done: ((r: Response) => void)[] = [];
  vi.stubGlobal("fetch", (url: string) => (url.includes("elevenlabs") ? new Promise<Response>((yes) => done.push(yes)) : Promise.resolve(new Response(""))));
  says("Brand new words.");
  await t.action(api.games.say, { code: g.code, key: sam, words: "Hello?" }); // it's back already, so they can answer
  expect((await g.view()).lines.at(-1)!.text).toBe("Brand new words.");
  expect((await g.view()).voice).toEqual({ line: 2, coming: true, clips: [null] });
  await vi.advanceTimersByTimeAsync(1);
  await vi.waitFor(async () => { for (const yes of done.splice(0)) yes(new Response(new Blob(["x"]))); expect((await g.view()).voice!.coming).toBe(false); });
  await t.finishInProgressScheduledFunctions();
  expect((await g.view()).voice!.coming).toBe(false);
});

it("says so straight away if the voice isn't coming, tells us once a day, and never what was said", async () => {
  const t = start();
  broken = 500;
  const g = await open(t);
  await soon(t);
  for (const text of ["Marvellous marrow.", "Purple gnome."]) {
    says(text);
    await g.say("Hi");
    await vi.advanceTimersByTimeAsync(400); await soon(t); // it has another go first
    expect((await g.view()).voice).toMatchObject({ coming: false, clips: [null] });
  }
  await soon(t);
  expect(sentry.filter((s) => s.includes("voice-failed"))).toHaveLength(1);
  expect(sentry.join()).not.toMatch(/marrow|gnome|ladder|secret-key/i);
  expect(await clips(t)).toEqual([]);
  vi.stubEnv("ELEVENLABS_API_KEY", "");
  expect((await (await open(t)).view()).voice).toEqual({ line: 0, coming: false, clips: [null] }); // no key, so mumble at once
});

it("has another go if they're busy, and doesn't bother if they've said no for good", async () => {
  const t = start(), g = await open(t);
  await soon(t);
  let no = 1, tries = 0;
  vi.stubGlobal("fetch", async (url: string) => { if (!url.includes("elevenlabs")) return new Response(""); tries++; return no-- > 0 ? new Response("", { status: 429 }) : new Response(new Blob(["x"])); });
  says("A brand new thing to say.");
  await t.action(api.games.say, { code: g.code, key: sam, words: "Hi" });
  await vi.advanceTimersByTimeAsync(1);
  await vi.waitFor(() => expect(tries).toBe(1));
  expect((await g.view()).voice!.coming).toBe(true);
  await vi.advanceTimersByTimeAsync(400); await soon(t);
  expect((await g.view()).voice).toMatchObject({ coming: false, clips: [expect.any(String)] });
  expect(tries).toBe(2);
  vi.stubGlobal("fetch", async (url: string) => { if (url.includes("elevenlabs")) tries++; return new Response("", { status: 401 }); });
  says("Another brand new thing.");
  await g.say("Hi");
  expect((await g.view()).voice).toMatchObject({ coming: false, clips: [null] });
  expect(tries).toBe(3);
});

it("counts letters: each connection has its share, and recordings are free", async () => {
  const t = start(), g = await open(t);
  for (let i = 0; i < 22; i++) { says(`${"Goose ".repeat(320)}number ${i}.`); await g.say("Go on"); }
  const spent = asked.reduce((n, a) => n + a.text.length, 0);
  expect(spent).toBeLessThanOrEqual(40_000);
  expect(spent).toBeGreaterThan(37_000);
  expect((await g.view()).voice).toMatchObject({ coming: false, clips: [null] });
  await record(t, "neighbour", "It just says Fragile.");
  says("It just says Fragile.");
  await g.say("The parcel?");
  expect((await g.view()).voice!.clips).toHaveLength(1);
  const other = await open(t, "203.0.113.9", jo);
  says("Something else entirely.");
  await other.say("Hi");
  expect((await other.view()).voice!.clips).toHaveLength(1);
});

it("gives out an address only once the line's been said, and it says nothing about it", async () => {
  const t = start(), g = await open(t);
  const { _id } = await t.run(async (ctx) => (await ctx.db.query("doors").first())!);
  await t.run((ctx) => ctx.db.patch("doors", _id, { name: "Keith" }));
  await record(t, "neighbour", ...["right", "wrong", "silent"].map((how) => lastWords(how as "right", "Keith")), "It says Keith.");
  await soon(t);
  const all = async () => await t.run(async (ctx) => await Promise.all((await ctx.db.query("clips").collect()).map(async (c) => ({ hash: c.hash, url: (await ctx.storage.getUrl(c.file))! }))));
  const out = async () => (await g.view()).voice!.clips.filter((c) => c !== null), gone = await out(), secret = async () => (await all()).filter((c) => !gone.includes(c.url));
  for (const key of [sam, jo]) for (const c of await secret()) expect(JSON.stringify(await g.view(key))).not.toContain(c.url);
  says("Not telling.");
  await g.say("Who are you?");
  gone.push(...(await out()));
  for (const c of await secret()) expect(JSON.stringify(await g.view())).not.toContain(c.url);
  for (const c of await all()) { expect(JSON.stringify(await g.view())).not.toContain(c.hash); expect(c.url).not.toContain(c.hash); expect(c.url).not.toMatch(/keith/i); }
  await g.introduce("This is Kevin");
  const last = await g.view();
  expect(last.voice).toMatchObject({ line: last.lines.length, coming: false });
  expect(last.voice!.clips.length).toBeGreaterThan(0);
  expect((await g.view(jo)).voice).toBeNull(); // opened from a card, long after
});

it("speaks every ending, and leaves being rumbled as it was", async () => {
  const t = start(), g = await open(t);
  says("You don't know my name, do you?", 3);
  await g.say("Who are you?");
  const over = await g.view();
  expect(over).toMatchObject({ phase: "over", voice: { line: over.lines.length - 1, coming: false } });
  const quiet = await open(t, "203.0.113.4", jo);
  for (const s of [SECONDS + 40, NAME_SECONDS + 9]) { await vi.advanceTimersByTimeAsync(s * 1000); await t.finishInProgressScheduledFunctions(); }
  await soon(t);
  const end = await quiet.view();
  expect(asked.map((a) => a.text)).toContain(`[puzzled] It's ${end.name}, by the way.`);
  expect(end.voice).toMatchObject({ line: 1, clips: [expect.any(String)] });
});

it("never says a friend's own words out loud: they'd go to another company", async () => {
  const t = start(), { code } = await t.mutation(api.games.invite, { key: sam, person: "gym" });
  await t.mutation(api.games.join, { code, key: jo });
  await t.mutation(api.games.reply, { code, key: jo, words: "I live at number 12" });
  await t.mutation(api.games.introduce, { code, key: sam, words: "This is Dave" });
  await soon(t);
  expect(asked.map((a) => a.text)).toEqual(["[delighted, warmly] Lovely to meet you!"]); // your partner, saying nothing anybody typed
  expect((await t.query(api.games.view, { code, key: sam }))!.voice).toBeNull();
});

it("throws away what nobody's said for a week, and keeps the library", async () => {
  const t = start();
  await record(t, "neighbour", "It just says Fragile.");
  const g = await open(t);
  await soon(t);
  for (const text of ["One new thing.", "Another new thing."]) { says(text); await g.say("Hi"); }
  expect([(await clips(t)).length, await files(t)]).toEqual([4, 4]);
  vi.setSystemTime(Date.now() + 5 * 24 * 3600 * 1000);
  const later = await open(t, "203.0.113.5", jo);
  says("Another new thing.");
  await later.say("Hi");
  vi.setSystemTime(Date.now() + WEEK - 3 * 24 * 3600 * 1000);
  await t.mutation(internal.games.tidy, {});
  expect((await clips(t)).map((c) => c.keep).sort()).toEqual([false, false, true]); // the ladder and the second one were said again
  vi.setSystemTime(Date.now() + 2 * WEEK);
  await t.mutation(internal.games.tidy, {});
  expect([(await clips(t)).length, await files(t)]).toEqual([1, 1]);
  await record(t, "neighbour", "It just says Fragile."); // run again
  expect([(await clips(t)).length, await files(t)]).toEqual([1, 1]);
  const last = await open(t, "203.0.113.6", sam);
  says("Soon to be recorded.");
  await last.say("Hi");
  await record(t, "neighbour", "Soon to be recorded."); // properly this time, so it takes over
  expect((await clips(t)).filter((c) => c.keep)).toHaveLength(2);
  expect(await files(t)).toBe((await clips(t)).length);
});

it("times the voice on the same line as the rest of the reply, and says nothing about what was said", async () => {
  const t = start(), g = await open(t);
  await soon(t);
  sentry = [];
  brain.mockImplementationOnce(async (_about, ask) => { await ask("s", "u"); return { text: "I've never seen a goose so pleased.", mood: "chatty", suspicion: 0, slipped: false, trick: "" }; });
  vi.stubEnv("ANTHROPIC_API_KEY", "x");
  const real = fetch;
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => url.includes("anthropic") ? Response.json({ content: [{ type: "text", text: "Goose" }], stop_reason: "end_turn" }) : real(url, init));
  await t.withRequestMetadata({ ip: "203.0.113.1" }).action(api.games.say, { code: g.code, key: sam, words: "Seen the goose?", listened: 240 });
  await soon(t);
  type Trace = { transaction: string; contexts: { trace: { trace_id: string; span_id: string; parent_span_id?: string } }; spans: { op: string; start_timestamp: number; timestamp: number }[] };
  const sent = sentry.map((s) => JSON.parse(s.split("\n")[2]!) as Trace), reply = sent.find((s) => s.transaction === "answer at the door")!, voice = sent.find((s) => s.transaction === "voice at the door")!;
  expect(reply.spans.map((s) => s.op)).toEqual(["reply.hear", "reply.save", "reply.ask", "reply.check", "reply.keep"]);
  expect(reply.spans[0]!.timestamp - reply.spans[0]!.start_timestamp).toBeCloseTo(0.24, 2);
  expect(voice.contexts.trace).toMatchObject({ trace_id: reply.contexts.trace.trace_id, parent_span_id: reply.contexts.trace.span_id });
  expect(sentry.join()).not.toMatch(/goose/i);
});
