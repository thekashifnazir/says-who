import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { MAX_GOES } from "../convex/games";
import { household } from "../convex/limits";
import { politely } from "../convex/lib/polite";
import { answer } from "../shared/brain";
import { CAUGHT, FIRST_SECONDS, FRIEND_SECONDS, NAME_SECONDS, PARTNER, waitFor, type Mood } from "../shared/game";
import { ORDER, PEOPLE } from "../shared/people";
import { dayOf } from "../shared/smalltalk";
import { byId } from "../shared/tonight";
import { jo, sam, start, till } from "./helpers";

// Nothing holds your partner up in here, so the clock's the clock. That has its own tests, in arrival.test.ts.
vi.mock("../shared/arrival", async (real) => ({ ...(await real<typeof import("../shared/arrival")>()), draw: () => null }));

// The brain has its own tests. Here it says what it's told to, when it's told to.
vi.mock("../shared/brain", async (real) => ({ ...(await real<typeof import("../shared/brain")>()), answer: vi.fn() }));

const kim = "k".repeat(32);
const answered = (text: string, more: Partial<Awaited<ReturnType<typeof answer>>> = {}) => ({ text, mood: "chatty" as Mood, suspicion: 0, slipped: false, trick: "", ...more });
const brain = vi.mocked(answer);

beforeEach(() => { vi.useFakeTimers(); brain.mockReset(); brain.mockResolvedValue(answered("Lovely weather for it.")); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.useRealTimers(); });

type T = ReturnType<typeof start>;
/** Give or take the moment it takes to run. */
const inAbout = (seconds: number) => expect.closeTo(Date.now() + seconds * 1000, -2) as number;
const secret = async (t: T, code: string) => await t.run(async (ctx) => (await ctx.db.query("doors").withIndex("by_code", (q) => q.eq("code", code)).unique())!.name!);
const pass = async (t: T, seconds: number) => { await vi.advanceTimersByTimeAsync(seconds * 1000); await t.finishInProgressScheduledFunctions(); };

function at(t: T, code: string) {
  return {
    t, code,
    view: async (key = sam) => (await t.query(api.games.view, { code, key }))!,
    say: (words: string, key = sam) => t.action(api.games.say, { code, key, words }),
    reply: (words: string, key = jo) => t.mutation(api.games.reply, { code, key, words }),
    /** Your partner's finished asking. */
    said: () => t.mutation(api.games.finished, { code, key: sam, line: PARTNER }),
    ready: (key = sam) => t.mutation(api.games.ready, { code, key }),
    introduce: (words: string, key = sam) => t.mutation(api.games.introduce, { code, key, words }),
    card: () => t.query(api.games.card, { code }),
    pass: (seconds: number) => pass(t, seconds),
  };
}
const solo = async (t = start(), person: (typeof ORDER)[number] = "neighbour") => at(t, (await t.mutation(api.games.start, { key: sam, person })).code);
async function friends(t = start()) {
  const g = at(t, (await t.mutation(api.games.invite, { key: sam, person: "neighbour" })).code);
  return { ...g, join: (key = jo) => t.mutation(api.games.join, { code: g.code, key }) };
}

it("opens the door with them talking and the clock running", async () => {
  const { view, t, code } = await solo();
  const now = await view();
  expect(now).toMatchObject({ mode: "solo", role: "you", phase: "door", suspicion: 0, goes: 0, thinking: false, ending: null, joined: false, total: FIRST_SECONDS, endsAt: inAbout(FIRST_SECONDS + waitFor(now.lines[0]!.text)) });
  expect(now.lines).toHaveLength(1);
  expect(byId(now.tonight)?.opens).toContain(now.lines[0]!.text);
  expect(PEOPLE.neighbour.names).toContain(await secret(t, code));
});

it("never sends the name while it's still a secret, to the player or anybody watching", async () => {
  for (const person of ORDER) {
    const { t, code, view, say, ready, introduce } = await solo(start(), person);
    // A name that can't turn up by accident in ordinary words.
    await t.run(async (ctx) => { const d = (await ctx.db.query("doors").first())!; await ctx.db.patch("doors", d._id, { name: "Zebedee" }); });
    const hidden = async () => { for (const key of [sam, jo, ""]) expect(JSON.stringify(await view(key))).not.toMatch(/zebedee/i); };
    await hidden();
    await say("How's it spelt?");
    await hidden();
    await ready();
    await hidden();
    expect(await t.query(api.games.card, { code })).toBeNull();
    expect(await t.query(api.games.cards, { key: sam })).toEqual([]);
    expect(await (await t.fetch(`/door/${code}`)).text()).not.toMatch(/zebedee/i);
    await introduce("This is Keith");
    expect((await view()).name).toBe("Zebedee");
    expect((await view(kim)).name).toBe("Zebedee");
  }
});

it("tells the notepad the name only once they've said it themselves", async () => {
  const { t, view, say, ready } = await solo(start(), "boss");
  await t.run(async (ctx) => {
    const d = (await ctx.db.query("doors").first())!;
    await ctx.db.patch("doors", d._id, { name: "Leila", lines: [{ who: "them", text: "Good evening. Your neighbour says you introduced him as Wendy.", mood: "warm" }] });
  });
  const heard = async () => await Promise.all([sam, kim].map(async (key) => (await view(key)).heard));
  expect(await heard()).toEqual([null, null]); // that's gossip, and it's somebody else's name

  brain.mockResolvedValueOnce(answered("I once knew a Margaret. She had views on staplers.", { clue: "Starts with L" }));
  await say("Is it Leila?");
  expect(await heard()).toEqual([null, null]); // you said it. She hasn't, and the pad mustn't tell you you're right
  expect(JSON.stringify({ ...(await view()), lines: [] })).not.toMatch(/leila/i);

  let tell: (a: ReturnType<typeof answered>) => void = () => {};
  brain.mockReturnValueOnce(new Promise((r) => (tell = r)));
  const going = say("What's on your badge?");
  await vi.waitFor(() => expect(brain).toHaveBeenCalledTimes(2));
  expect(await heard()).toEqual([null, null]); // not while she's still thinking of it
  tell(answered("It says Leila. In capitals."));
  await going;
  expect(await heard()).toEqual(["Leila", "Leila"]);
  await ready();
  expect((await view()).heard).toBe("Leila");
});

it("keeps the notepad out of a game with a friend", async () => {
  const { t, code, view, join, reply } = await friends();
  await join();
  await reply(`I'm ${await secret(t, code)}, you know that.`);
  for (const key of [sam, jo, kim]) expect((await view(key)).heard).toBeNull();
});

it("only tells the friend who's hiding it", async () => {
  const { t, code, view, join } = await friends();
  await join();
  const name = await secret(t, code);
  expect((await view(jo)).name).toBe(name);
  for (const key of [sam, kim, "", "you", "them"]) expect(JSON.stringify(await view(key))).not.toContain(name);
});

it("shows your line at once, then their answer", async () => {
  const { view, say, code, t } = await solo();
  let tell: (a: ReturnType<typeof answered>) => void = () => {};
  brain.mockReturnValueOnce(new Promise((r) => (tell = r)));
  const going = say("  Is that\nyour parcel?  ");
  await vi.waitFor(() => expect(brain).toHaveBeenCalled());
  expect(await view()).toMatchObject({ thinking: true, goes: 1, lines: [{ who: "them" }, { who: "you", text: "Is that your parcel?" }] });
  tell(answered("It's got my name on it and everything.", { mood: "proud", suspicion: 1 }));
  await going;
  const now = await view();
  expect(now).toMatchObject({ thinking: false, suspicion: 1 });
  expect(now.lines.at(-1)).toEqual({ who: "them", text: "It's got my name on it and everything.", mood: "proud" });
  expect(brain.mock.calls[0]![0]).toMatchObject({ person: "neighbour", name: await secret(t, code), said: "Is that your parcel?", suspicion: 0, worn: [] });
});

it("two quick messages can't cross", async () => {
  const { view, say } = await solo();
  let tell: (a: ReturnType<typeof answered>) => void = () => {};
  brain.mockReturnValueOnce(new Promise((r) => (tell = r)));
  const first = say("One");
  await vi.waitFor(() => expect(brain).toHaveBeenCalled());
  await expect(say("Two")).rejects.toThrow("let them answer");
  tell(answered("Answer to one"));
  await first;
  await say("Three");
  expect((await view()).lines.map((l) => l.text).slice(1)).toEqual(["One", "Answer to one", "Three", "Lovely weather for it."]);
  expect(brain).toHaveBeenCalledTimes(2);
});

it("answers for a slow AI, and ignores it when it finally turns up", async () => {
  const { view, say, pass } = await solo();
  let tell: (a: ReturnType<typeof answered>) => void = () => {};
  brain.mockReturnValueOnce(new Promise((r) => (tell = r)));
  const slow = say("Hello?");
  await vi.waitFor(() => expect(brain).toHaveBeenCalled());
  await vi.advanceTimersByTimeAsync(12_000);
  await vi.waitFor(async () => expect((await view()).thinking).toBe(false));
  expect((await view()).lines).toHaveLength(3);
  tell(answered("Too late", { suspicion: 3 }));
  await slow;
  await say("Never mind");
  expect(await view()).toMatchObject({ phase: "door", suspicion: 0 });
  expect(JSON.stringify(await view())).not.toContain("Too late");
  await pass(12);
  expect((await view()).lines).toHaveLength(5); // the backup answer for the second one stood down
});

it("still answers if the brain falls over, and doesn't hold it against you", async () => {
  const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
  const { view, say } = await solo();
  brain.mockRejectedValueOnce(new Error("broken"));
  await say("Hello?");
  expect(await view()).toMatchObject({ thinking: false, suspicion: 0, phase: "door" });
  expect((await view()).lines).toHaveLength(3);
  expect(JSON.stringify(warned.mock.calls)).not.toContain("Hello?");
  warned.mockRestore();
});

it("throws away an answer that arrives after the door's closed", async () => {
  const { view, say, ready } = await solo();
  let tell: (a: ReturnType<typeof answered>) => void = () => {};
  brain.mockReturnValueOnce(new Promise((r) => (tell = r)));
  const going = say("One");
  await vi.waitFor(() => expect(brain).toHaveBeenCalled());
  await ready();
  expect(await view()).toMatchObject({ phase: "introduce", thinking: false });
  tell(answered("Late", { suspicion: 3 }));
  await going;
  expect(await view()).toMatchObject({ phase: "introduce", suspicion: 0 });
  expect((await view()).lines).toHaveLength(2);
});

it("three clumsy questions and it's over, with a card", async () => {
  const { t, code, view, say, introduce, card, pass } = await solo();
  for (const n of [1, 2, 3]) {
    brain.mockResolvedValueOnce(answered(n === 3 ? "You don't know my name, do you?" : "Eh?", { suspicion: n }));
    await say("What's your name again?");
  }
  const name = await secret(t, code);
  expect(await view()).toMatchObject({ phase: "over", suspicion: CAUGHT, ending: { how: "caught", called: null }, name, endsAt: null });
  expect((await view()).lines.at(-1)!.text).toBe("You don't know my name, do you?");
  await introduce(`This is ${name}`); // too late now
  await say("Sorry");
  await pass(FIRST_SECONDS + NAME_SECONDS + 9);
  expect(await card()).toMatchObject({ how: "caught", called: null, name, goes: 3 });
  expect(await t.query(api.games.cards, { key: sam })).toHaveLength(1);
});

it("the clock brings your partner, then runs out on you", async () => {
  const { view, say, pass, card, ready, said } = await solo();
  await pass(((await view()).endsAt! - Date.now()) / 1000 - 1);
  expect((await view()).phase).toBe("door");
  await pass(1);
  await said();
  expect(await view()).toMatchObject({ phase: "introduce", endsAt: inAbout(NAME_SECONDS), name: null });
  await say("Wait");
  await ready(); // doesn't buy more time
  expect(await view()).toMatchObject({ goes: 0, endsAt: inAbout(NAME_SECONDS) });
  await pass(NAME_SECONDS + 0.5);
  expect(await view()).toMatchObject({ phase: "over", ending: { how: "silent", called: null } });
  expect(await card()).toMatchObject({ how: "silent" });
});

it("goes early if you're ready, and the first clock doesn't cut it short", async () => {
  const { view, pass, ready, said } = await solo();
  await pass(till(await view()) - 5);
  await ready();
  await said();
  await pass(5);
  expect((await view()).phase).toBe("introduce");
  await pass(NAME_SECONDS - 5);
  expect((await view()).ending?.how).toBe("silent");
});

it("doesn't count anything said after the time's up, even before the clock's message lands", async () => {
  const { view, say, introduce, ready } = await solo();
  vi.setSystemTime((await view()).endsAt! + 1); // the time's gone, but nothing's run yet
  await say("One more thing");
  await ready();
  await introduce("This is Keith");
  expect(await view()).toMatchObject({ phase: "door", goes: 0, ending: null });
});

it("the right name, said the way people say it", async () => {
  const { t, code, introduce, ready, view, card } = await solo();
  const name = await secret(t, code);
  await ready();
  await introduce(`Oh, this is, er, ${name.toLowerCase()}`);
  expect((await view()).ending?.how).toBe("right");
  const got = (await card())!;
  expect(got).toMatchObject({ how: "right", name, person: "neighbour", code });
  await introduce("This is Zebedee"); // no second go
  expect((await view()).ending?.how).toBe("right");
  expect(await t.query(api.games.cards, { key: sam })).toEqual([got]);
});

it("the wrong name goes on the card, with nothing left unfilled", async () => {
  const { t, introduce, view, card } = await solo();
  await introduce("This is Zebedee");
  expect((await view()).ending).toEqual({ how: "wrong", called: "Zebedee", shown: "Zebedee" });
  expect((await card())!.called).toBe("Zebedee");
  for (const c of await t.query(api.games.cards, { key: sam })) expect(c.message).not.toMatch(/[{}]/);
});

it("lets you try again if there wasn't a name in it", async () => {
  const { view, introduce, ready } = await solo();
  await ready();
  await expect(introduce("   ")).rejects.toThrow("Say the name again");
  expect((await view()).phase).toBe("introduce");
});

it("nobody else can talk, finish or introduce for you", async () => {
  const { say, ready, introduce, reply, view, t, code } = await solo();
  for (const go of [() => say("Hi", jo), () => ready(jo), () => introduce("Keith", jo), () => reply("Hi", jo), () => reply("Hi", sam)]) await expect(go()).rejects.toThrow("only watching");
  await expect(t.mutation(api.games.join, { code, key: "short" })).rejects.toThrow("Refresh");
  await expect(t.mutation(api.games.join, { code: "BBBBBBBB", key: jo })).rejects.toThrow("run out");
  await t.mutation(api.games.join, { code, key: jo }); // there's nobody to be in a solo game
  expect(await view(jo)).toMatchObject({ role: "watcher", joined: false });
  expect(await t.query(api.games.view, { code: "BBBBBBBB", key: sam })).toBeNull();
});

it("the name's always new, and each player's own", async () => {
  const t = start(), names: string[] = [];
  for (let i = 0; i < 5; i++) {
    const g = await solo(t);
    names.push(await secret(t, g.code));
    await g.introduce("This is Zebedee");
  }
  expect(new Set(names).size).toBe(names.length);
});

it("stops a game going on for ever", async () => {
  const { say, view } = await solo();
  for (let i = 0; i < MAX_GOES; i++) await say(`Go ${i}`);
  await expect(say("One more")).rejects.toThrow("plenty");
  expect((await view()).goes).toBe(MAX_GOES);
  expect(brain).toHaveBeenCalledTimes(MAX_GOES);
});

it("one connection can't use up everybody's answers, and still gets a reply", async () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "x");
  const paid = vi.fn(() => Promise.resolve(Response.json({ content: [{ type: "text", text: "Hello" }], stop_reason: "end_turn" })));
  vi.stubGlobal("fetch", paid);
  brain.mockImplementation(async (_about, ask) => answered(await ask("s", "u").catch(() => "Without the AI")));
  const t = start(), from = (ip: string) => t.withRequestMetadata({ ip });
  const talk = async (ip: string, key: string) => {
    const { code } = await from(ip).mutation(api.games.start, { key, person: "neighbour" });
    for (let i = 0; i < 30; i++) await from(ip).action(api.games.say, { code, key, words: "Hi" });
    return (await t.query(api.games.view, { code, key }))!.lines.at(-1)!.text;
  };
  for (let i = 0; i < 50; i++) expect(await talk("203.0.113.1", sam)).toBe("Hello");
  expect(await talk("203.0.113.1", kim)).toBe("Without the AI"); // a new browser doesn't help
  expect(paid).toHaveBeenCalledTimes(1500);
  expect(await talk("203.0.113.2", jo)).toBe("Hello");
}, 60_000); // it plays 1,500 replies, and GitHub's machine is slower than ours

it("one connection can't open doors all day", async () => {
  const t = start(), from = t.withRequestMetadata({ ip: "203.0.113.1" });
  for (let i = 0; i < 200; i++) await from.mutation(api.games.start, { key: sam, person: "gym" });
  await expect(from.mutation(api.games.invite, { key: jo, person: "gym" })).rejects.toThrow("tomorrow");
  await t.withRequestMetadata({ ip: "203.0.113.2" }).mutation(api.games.start, { key: jo, person: "gym" });
});

it("counts a whole household as one, however many addresses it has", () => {
  expect(household("2001:db8:1:1200::1")).toBe(household("2001:0db8:0001:12ff:ffff:1:2:3"));
  expect(household("2001:db8::1")).toBe("2001:db8:0:00");
  expect(household("2001:db8:1:12::1")).toBe(household("2001:db8:1:34::1")); // the same 56 bits
  expect(household("2001:db8:1:1200::1")).not.toBe(household("2001:db8:1:1300::1"));
});

it("a friend plays them, and the clock waits till they're here", async () => {
  const { t, code, view, say, reply, join, introduce, pass, card } = await friends();
  await pass(600);
  expect(await view()).toMatchObject({ mode: "friend", phase: "waiting", endsAt: null, joined: false, name: null, lines: [] });
  await say("Anybody there?"); // nobody to hear it
  await join(sam); // your own link, opened by you
  expect(await view()).toMatchObject({ phase: "waiting", role: "you", goes: 0 });
  await join();
  const endsAt = inAbout(FRIEND_SECONDS);
  expect(await view(jo)).toMatchObject({ phase: "door", role: "them", endsAt, joined: true });
  const name = await secret(t, code);
  await pass(1);
  await join(); // tapped twice
  await join(kim); // too late
  expect(await view(kim)).toMatchObject({ role: "watcher", name: null, endsAt });
  expect(await secret(t, code)).toBe(name);
  await say("What's on your mug?");
  await reply(`Says World's Best ${name}`);
  await say("Lovely");
  expect(brain).not.toHaveBeenCalled();
  expect(await view()).toMatchObject({ thinking: false, goes: 2, lines: [{ who: "you" }, { who: "them", text: `Says World's Best ${name}` }, { who: "you" }] });
  await introduce(`This is ${name}`);
  await reply("Too late");
  expect((await view()).lines).toHaveLength(3);
  expect(await card()).toMatchObject({ how: "right" });
  expect(await t.query(api.games.cards, { key: jo })).toEqual([]);
});

it("each can see whether the other's still there, and nobody sees a key", async () => {
  const { t, code, join } = await friends();
  await join();
  const beat = (who: string, key: string) => t.mutation(api.presence.heartbeat, { roomId: code, userId: `${who}|${key}`, sessionId: key, interval: 10_000 });
  const { roomToken } = await beat("you", sam);
  const { sessionToken } = await beat("them", jo);
  const both = await t.query(api.presence.list, { roomToken });
  expect(both.map((p) => [p.userId, p.online]).sort()).toEqual([["them", true], ["you", true]]);
  expect(JSON.stringify(both)).not.toContain(jo);
  await t.mutation(api.presence.disconnect, { sessionToken });
  expect((await t.query(api.presence.list, { roomToken })).find((p) => p.userId === "them")!.online).toBe(false);
  for (const [who, key] of [["you", jo], ["them", kim], ["watcher", kim]] as const) await expect(beat(who, key)).rejects.toThrow("not in this game");
});

it("gives a link a good title, and only names names once it's over", async () => {
  const { t, code, join, introduce } = await friends();
  const page = async (path = code) => await (await t.fetch(`/door/${path}`)).text();
  expect(await page()).toContain("Your neighbour&#39;s forgotten your name. Don&#39;t tell them.");
  expect(await page(`${code}?card`)).toContain(`/d/${code}"`); // it isn't a card yet, so it's still an invitation
  expect(await page()).toContain("/door.jpg");
  await join();
  const name = await secret(t, code);
  expect(await page()).not.toContain(name);
  await introduce("This is Zebedee");
  expect(await page()).toContain("with love from Zebedee, apparently");
  expect(await page()).toContain(name);
  expect(await page("nonsense!")).toContain("Have You Two Met?");
  expect(await page()).toContain(`/d/${code}"`);
  expect(await page()).toContain("/share/wrong.jpg"); // how it went, in a picture
  expect(await page(`${code}?card`)).toMatch(/url=https?:\/\/[^/"]*\/"/); // a stranger gets the front door
});

it("shows one card of each picture, and throws everything away after a week", async () => {
  const t = start();
  for (let i = 0; i < 14; i++) await (await solo(t)).introduce("This is Zebedee");
  await friends(t);
  await t.run((ctx) => ctx.db.insert("news", { day: "2026-12-18", lines: ["x"], sources: [], at: 0 }));
  const cards = await t.query(api.games.cards, { key: sam });
  expect(cards).toHaveLength(5); // all five of his, however many rounds it was
  expect(new Set(cards.map((c) => c.front ?? 0)).size).toBe(5);
  const count = () => t.run(async (ctx) => (await Promise.all([ctx.db.query("doors").collect(), ctx.db.query("cards").collect(), ctx.db.query("news").collect()])).map((l) => l.length));
  await t.mutation(internal.games.tidy, {});
  expect(await count()).toEqual([15, 14, 1]);
  vi.setSystemTime(Date.now() + 7 * 24 * 3600 * 1000 + 1000);
  const fresh = await solo(t);
  await t.mutation(internal.games.tidy, {});
  expect(await count()).toEqual([1, 0, 0]);
  expect((await fresh.view()).phase).toBe("door");
});

/** Three stories in today's paper, one with a photo, and the weather. */
const STORIES = ["They've found a goose living in the car park at Tesco.", "They've covered shop windows in Glasgow in snow art.", "There's a village in Essex with a skillet throwing contest."];
async function printed(t: T) {
  const photo = await t.run((ctx) => ctx.storage.store(new Blob(["photo"], { type: "image/png" })));
  const sources = ["https://www.bbc.com/news/articles/goose", "https://www.bbc.co.uk/newsround/articles/snow", "https://www.bbc.co.uk/news/articles/pan"];
  await t.mutation(internal.news.save, { day: dayOf(Date.now()), lines: [...STORIES, "It's staying mild."], sources: [...sources, "https://weather.metoffice.gov.uk/forecast/uk"], pictures: [photo, null, null, null], at: Date.now() });
}

it("clues go on the notepad for you and anybody watching", async () => {
  const { t, view, say, code } = await solo();
  await t.run(async (ctx) => { const d = (await ctx.db.query("doors").first())!; await ctx.db.patch("doors", d._id, { name: "Margaret" }); });
  expect((await view()).clues).toEqual([]);
  brain.mockResolvedValueOnce(answered("It's just an M on the mug.", { clue: "Starts with M" }));
  await say("What's on the mug?");
  brain.mockResolvedValueOnce(answered("Same again.", { clue: "Starts with M" }));
  await say("And the other mug?");
  expect(brain.mock.lastCall![0]).toMatchObject({ clues: ["Starts with M"] });
  for (const key of [sam, kim]) expect((await view(key)).clues).toEqual(["Starts with M"]);
  brain.mockResolvedValueOnce(answered("Nice try.", { clue: "It's Margaret" })); // the brain's slipped up: nobody's said it
  await say("Go on");
  for (const key of [sam, kim]) expect(JSON.stringify(await view(key))).not.toContain("Margaret");
  brain.mockResolvedValueOnce(answered("They all shouted Margaret!", { clue: "They shouted Margaret", slipped: true, trick: "call" }));
  await say("What did they shout?");
  expect((await view()).clues).toEqual(["Starts with M", "They shouted Margaret"]);
  expect(await t.query(api.games.card, { code })).toBeNull();
});

it("a friend hiding the name isn't sent what's been worked out", async () => {
  const { t, view, join } = await friends();
  await join();
  await t.run(async (ctx) => { const d = (await ctx.db.query("doors").first())!; await ctx.db.patch("doors", d._id, { clues: ["Starts with M"] }); });
  expect((await view(jo)).clues).toEqual([]);
  expect((await view(sam)).clues).toEqual(["Starts with M"]);
});

it("each game has one of today's stories, never the same twice running, and never the weather", async () => {
  const t = start();
  expect((await (await solo(t)).view()).paper).toBeNull(); // no news in yet
  await printed(t);
  let last = "";
  const seen = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const g = await solo(t), paper = (await g.view()).paper!;
    expect(STORIES).toContain(paper.text);
    expect(paper.text).not.toBe(last);
    expect(["bbc.com", "bbc.co.uk"]).toContain(paper.site);
    expect(paper.url).toMatch(/^https:\/\/www\.bbc\./);
    expect(typeof paper.picture).toBe(paper.text === STORIES[0] ? "string" : "undefined");
    seen.add((last = paper.text));
    if (i) continue;
    await g.say("Did you see that in the paper?");
    expect(brain.mock.lastCall![0]).toMatchObject({ paper: paper.text });
  }
  expect(seen.size).toBe(3);
  const f = await friends(t);
  await f.join();
  expect((await f.view()).paper).toBeNull();
});

it("being rumbled plays back what gave you away, and only then", async () => {
  const { say, view } = await solo();
  for (const [words, suspicion] of [["Who are you?", 1], ["Nice hedge", 1], ["Remind me of your name", 2], ["What's your name?", 3]] as const) {
    expect((await view()).tells).toEqual([]);
    brain.mockResolvedValueOnce(answered("Hm.", { suspicion }));
    await say(words);
  }
  expect(await view()).toMatchObject({ phase: "over", ending: { how: "caught" }, tells: ["Who are you?", "Remind me of your name", "What's your name?"] });
});

it("counts what everybody's calling them, and only ordinary names", async () => {
  const t = start(), street = () => t.query(api.games.street, { person: "neighbour" });
  expect(await street()).toEqual({ day: "", played: 0, right: 0, names: [] });
  for (const called of ["Kevin", "Barbara", "kevin", "Kevin", "Bumface", "Zebedee"]) await (await solo(t)).introduce(`This is ${called}`);
  const right = await solo(t);
  await right.introduce(`This is ${await secret(t, right.code)}`);
  await right.introduce("This is Kevin"); // no second go
  await (await solo(t, "gym")).introduce("This is Barbara");
  const f = await friends(t);
  await f.join();
  await f.introduce("This is Barbara"); // between friends
  const last = await solo(t);
  await last.pass(till(await last.view()) + 1);
  await pass(t, NAME_SECONDS + 9); // said nothing
  const now = await street();
  expect(now).toEqual({ day: dayOf(Date.now()), played: 8, right: 1, names: [{ name: "Kevin", count: 3 }, { name: "Barbara", count: 1 }] });
  expect(JSON.stringify(await t.run((ctx) => ctx.db.query("street").collect()))).not.toMatch(/bumface|zebedee/i);
  vi.setSystemTime(Date.now() + 24 * 3600 * 1000);
  await (await solo(t)).introduce("This is Dave");
  expect(await street()).toMatchObject({ played: 1, names: [{ name: "Dave", count: 1 }] });
});

it("adds up right when lots of games finish together, and shows the top eight", async () => {
  const t = start(), names = ["Kevin", "Barbara", "Dave", "Susan", "Nigel", "Brian", "Linda", "Paul", "Karen", "Gary"];
  const games = [];
  for (let i = 0; i < 55; i++) games.push({ g: await solo(t), called: names[Math.floor((Math.sqrt(8 * i + 1) - 1) / 2)]! }); // one Kevin, two Barbaras...
  await Promise.all(games.map(({ g, called }) => g.introduce(`This is ${called}`)));
  const now = await t.query(api.games.street, { person: "neighbour" });
  expect(now.played).toBe(55);
  expect(now.names.map((n) => n.count)).toEqual([10, 9, 8, 7, 6, 5, 4, 3]);
  expect(now.names[0]!.name).toBe("Gary");
  expect((await t.run((ctx) => ctx.db.query("street").collect())).length).toBeLessThanOrEqual(8);
});

it("times each part of a reply for Sentry, with none of the words", async () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "x");
  vi.stubEnv("SENTRY_DSN", "https://abc@sentry.test/1");
  const sent: string[] = [];
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
    if (url.includes("sentry.test")) { sent.push(init.body); return new Response(""); }
    vi.setSystemTime(Date.now() + 900);
    return Response.json({ content: [{ type: "text", text: "Marvellous hedge" }], stop_reason: "end_turn" });
  });
  brain.mockImplementationOnce(async (_about, ask) => answered(await ask("s", "u")));
  const { t, say, code } = await solo(), name = await secret(t, code);
  await say("Purple wellingtons?");
  await vi.advanceTimersByTimeAsync(1);
  await t.finishInProgressScheduledFunctions();
  const trace = JSON.parse(sent[0]!.split("\n")[2]!) as { spans: { op: string; start_timestamp: number; timestamp: number }[] };
  expect(trace.spans.map((s) => s.op)).toEqual(["reply.save", "reply.ask", "reply.check", "reply.keep"]);
  expect(trace.spans[1]!.timestamp - trace.spans[1]!.start_timestamp).toBeCloseTo(0.9, 1);
  for (const secretish of ["wellingtons", "Marvellous", name, code]) expect(sent.join()).not.toContain(secretish);
});

it("the microphone lasts for game after game, but not for a script", async () => {
  vi.stubEnv("ASSEMBLYAI_API_KEY", "x");
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(Response.json({ token: "pass" }))));
  const t = start();
  const passes = async (ip: string, key: string, most: number) => {
    let got = 0;
    while (got < most && (await t.withRequestMetadata({ ip }).action(api.voice.hear, { key }).then(() => true, () => false))) got++;
    return got;
  };
  expect(await passes("203.0.113.1", sam, 5 * 6)).toBe(30); // five games one after the other, on the backup every time
  expect(await passes("203.0.113.1", sam, 100)).toBeLessThan(5);
  let all = 0;
  for (let i = 0; i < 20; i++) all += await passes("203.0.113.9", String(i).padStart(32, "x"), 100); // a new browser every time
  expect(all).toBe(100);
  expect(await passes("203.0.113.2", jo, 30)).toBe(30);
});

it("a busy hour can't shut the game for the day", async () => {
  const t = start(), open = (n: number) => t.withRequestMetadata({ ip: `198.51.100.${Math.floor(n / 200)}` }).mutation(api.games.start, { key: String(n).padStart(32, "x"), person: "gym" });
  for (let n = 0; n < 1000; n++) await open(n);
  await expect(open(1000)).rejects.toThrow("Try again");
  vi.setSystemTime(Date.now() + 3600 * 1000);
  await open(1001);
}, 30_000);

it("asks for the shortest microphone pass that works", async () => {
  vi.stubEnv("ASSEMBLYAI_API_KEY", "x");
  const paid = vi.fn((_url: string, _init: { body: string }) => Promise.resolve(Response.json({ token: "pass" })));
  vi.stubGlobal("fetch", paid);
  await start().action(api.voice.hear, { key: sam });
  expect(JSON.parse(paid.mock.calls[0]![1].body)).toMatchObject({ product: "streaming", expires_in_seconds: 5, max_session_duration_seconds: 330 });
});

it("somebody opening your card sees where the name slipped, and nothing you said", async () => {
  const { t, code, view, say, introduce } = await solo(), name = await secret(t, code);
  brain.mockResolvedValueOnce(answered("Hm.", { suspicion: 1 }));
  await say("My phone number's 07700 900123");
  brain.mockResolvedValueOnce(answered(`It just says ${name}.`, { slipped: true }));
  await say("What's on the mug?");
  expect((await view(kim)).lines).toHaveLength(5); // still playing, so they're watching
  await introduce("This is Zebedee");
  expect((await view(kim)).lines).toEqual([{ who: "them", text: `It just says ${name}.`, mood: "chatty" }]);
  expect(JSON.stringify(await view(kim))).not.toMatch(/07700|mug\?/);
  expect(await view()).toMatchObject({ tells: ["My phone number's 07700 900123"] });
  expect((await view()).lines).toHaveLength(5);
  const clean = await solo();
  await clean.introduce("This is Zebedee");
  expect((await clean.view(kim)).lines).toEqual([]);
});

it("a card never says anything rude, though you can see what you said", async () => {
  const { t, code, view, card, introduce } = await solo();
  await introduce("This is Wankface");
  expect((await view()).ending!.called).toBe("Wankface");
  for (const shown of [await view(kim), await card(), await t.query(api.games.cards, { key: sam }), await (await t.fetch(`/door/${code}`)).text()]) {
    expect(JSON.stringify(shown)).toContain("something else");
    expect(JSON.stringify(shown)).not.toMatch(/wank/i);
  }
  for (const fine of ["Kevin", "Siobhán", "Shital", "Harshit", "Dick", "Mary Jane", "Zebedee", null]) expect(politely(fine)).toBe(fine === "Dick" ? "something else" : fine);
  for (const not of ["Shit", "dick head", "F4ce", "www.site", "One two three", "Arsehole", "Fück", "X"]) expect(politely(not), not).toBe("something else");
});

it("every round with the same person is a different night, and never opens the same way or ends on the same card twice running", async () => {
  const t = start(), rounds: { tonight: string | null; first: string; card: string }[] = [];
  for (let i = 0; i < 9; i++) {
    const g = await solo(t, "gym"), now = await g.view();
    expect(byId(now.tonight)?.person).toBe("gym");
    expect(rounds.slice(-3).map((r) => r.tonight)).not.toContain(now.tonight);
    expect(rounds.map((r) => r.first)).not.toContain(now.lines[0]!.text);
    expect(JSON.stringify(now)).not.toContain("past");
    await g.say("How's the training?");
    await pass(t, 20);
    const past = brain.mock.lastCall![0].past!;
    expect(past).toHaveLength(Math.min(3, i) * 2); // the opening and one answer, from each of the last three
    for (const r of rounds.slice(-3)) expect(past).toContain(r.first);
    await g.ready();
    await g.introduce("This is Barnaby");
    const card = (await t.run(async (ctx) => (await ctx.db.query("cards").order("desc").first())!)).message;
    if (rounds.length) expect(card).not.toBe(rounds.at(-1)!.card);
    rounds.push({ tonight: now.tonight ?? null, first: now.lines[0]!.text, card });
    expect(await t.run(async (ctx) => (await ctx.db.query("doors").order("desc").first())!.past)).toBeFalsy(); // the copy's gone with the round
  }
});

it("a friend at the door isn't given anything to be up to", async () => {
  const f = await friends();
  await f.join();
  expect((await f.view()).tonight).toBeNull();
});
