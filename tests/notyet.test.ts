import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { NAME_SECONDS, PARTNER } from "../shared/game";
import { asksInstead } from "../shared/names";
import { jo, sam, start, till } from "./helpers";

vi.mock("../shared/arrival", async (real) => ({ ...(await real<typeof import("../shared/arrival")>()), draw: () => null }));
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

async function game() {
  const t = start(), { code } = await t.mutation(api.games.start, { key: sam, person: "neighbour" }), me = { code, key: sam }, said = () => t.mutation(api.games.finished, { ...me, line: PARTNER });
  return {
    view: async () => (await t.query(api.games.view, me))!, ready: async () => { await t.mutation(api.games.ready, me); await said(); }, said, notYet: (key = sam) => t.mutation(api.games.notYet, { code, key }),
    introduce: (words: string) => t.mutation(api.games.introduce, { ...me, words }),
    pass: async (s: number) => { await vi.advanceTimersByTimeAsync(s * 1000); await t.finishInProgressScheduledFunctions(); },
  };
}

it("goes back to the chat with exactly the time there'd have been anyway, however often", async () => {
  const { view, ready, notYet, pass, said } = await game();
  await pass(9); // he's said hello, so the clock's going
  const { endsAt } = await view();
  for (const wait of [10, 7]) {
    await pass(wait);
    await ready();
    expect(await view()).toMatchObject({ phase: "introduce", before: endsAt });
    await pass(3);
    await notYet();
    expect(await view()).toMatchObject({ phase: "door", endsAt, before: null });
    await notYet(); // twice does nothing
    expect(await view()).toMatchObject({ phase: "door", endsAt });
  }
  await pass(NAME_SECONDS + 5); // the "this is" clocks they left behind don't end it
  expect(await view()).toMatchObject({ phase: "door", endsAt });
  await pass(till(await view()) + 1); // and the chat's own clock still works, once
  await said();
  const last = await view();
  expect(last).toMatchObject({ phase: "introduce", before: null });
  expect(last.endsAt! - Date.now()).toBeCloseTo(NAME_SECONDS * 1000, -2);
  await pass(NAME_SECONDS + 1);
  expect(await view()).toMatchObject({ phase: "over", ending: { how: "silent" } });
});

it("doesn't go back once the chat would have been over, and only you can", async () => {
  const { view, ready, notYet, pass } = await game();
  await pass(till(await view()) - 4);
  await ready();
  await expect(notYet(jo)).rejects.toThrow("only watching");
  await pass(5);
  await notYet();
  expect((await view()).phase).toBe("introduce");
});

it("says how many seconds you had to spare, if you went early and got it right", async () => {
  const play = async (how: "right" | "wrong", early: boolean) => {
    const t = start(), { code } = await t.mutation(api.games.start, { key: sam, person: "neighbour" }), me = { code, key: sam };
    const name = await t.run(async (ctx) => (await ctx.db.query("doors").withIndex("by_code", (q) => q.eq("code", code)).unique())!.name!);
    const pass = async (s: number) => { await vi.advanceTimersByTimeAsync(s * 1000); await t.finishInProgressScheduledFunctions(); };
    await pass(20);
    const from = till((await t.query(api.games.view, me))!);
    await t.mutation(api.games.ready, me);
    await t.mutation(api.games.notYet, me); // it's the last time you said it that counts
    if (early) { await pass(29); await t.mutation(api.games.ready, me); await pass(9); } else await pass(till((await t.query(api.games.view, me))!) + 1);
    await t.mutation(api.games.introduce, { ...me, words: how === "right" ? name : "Zebedee" });
    const { spare } = (await t.query(api.games.card, { code }))!;
    return { spare, from };
  };
  const { spare, from } = await play("right", true);
  expect([from - 30, from - 29]).toContain(spare); // however long you then take to say it
  expect((await play("wrong", true)).spare).toBeUndefined();
  expect((await play("right", false)).spare).toBeUndefined();
});

it("a question isn't a name, and doesn't end it", async () => {
  const { view, ready, introduce } = await game();
  await ready();
  const { endsAt } = await view();
  await expect(introduce("What is on your bottle?")).rejects.toThrow("Just the name!");
  expect(await view()).toMatchObject({ phase: "introduce", endsAt });
  await introduce("Is it Zebedee?");
  expect((await view()).ending?.called).toBe("Zebedee");
});

it("knows a question from a guess", () => {
  for (const said of ["What is on your bottle?", "what does it say on your mug", "Um, who are you?", "What's your name?", "How do you sign your cards?", "Can you tell me again?", "Did your coach shout it?", "Is that your parcel?", "So, where's it written?", "Tell me your name"]) expect(asksInstead(said), said).toBe(true);
  for (const said of ["Keith", "This is Keith?", "Is it Keith?", "Is it Zebedee?", "Will", "Will?", "This is... um, Wendy", "What about Keith?", "What's his name, Keith", "May", "Who, Barbara?", "This is my neighbour, Hugo", "Art", "Is that Zebedee?", "Dee"]) expect(asksInstead(said), said).toBe(false);
});

it("a friend who's closed the tab is gone in about five seconds", async () => {
  const t = start(), { code } = await t.mutation(api.games.invite, { key: sam, person: "neighbour" });
  await t.mutation(api.games.join, { code, key: jo });
  const beat = (who: string, key: string) => t.mutation(api.presence.heartbeat, { roomId: code, userId: `${who}|${key}`, sessionId: who, interval: 2000 });
  const pass = async (ms: number) => { await vi.advanceTimersByTimeAsync(ms); await t.finishInProgressScheduledFunctions(); };
  const { roomToken } = await beat("you", sam), online = async () => (await t.query(api.presence.list, { roomToken })).find((p) => p.userId === "them")?.online;
  await beat("them", jo);
  for (let i = 0; i < 4; i++) { await pass(2000); await beat("you", sam); await beat("them", jo); expect(await online()).toBe(true); }
  let gone = 0;
  while (gone < 20 && (await online())) { await pass(1000); gone++; if (gone % 2 === 0) await beat("you", sam); }
  expect(gone).toBeLessThanOrEqual(6);
});

it("giving up gets you his name and a card, once, and it's over for good", async () => {
  const t = start(), { code } = await t.mutation(api.games.start, { key: sam, person: "neighbour" }), me = { code, key: sam }, view = async (key = sam) => (await t.query(api.games.view, { code, key }))!;
  const pass = async (s: number) => { await vi.advanceTimersByTimeAsync(s * 1000); await t.finishInProgressScheduledFunctions(); };
  await expect(t.mutation(api.games.leave, { code, key: jo, tell: true })).rejects.toThrow("only watching");
  await pass(10);
  expect((await view()).name).toBeNull();
  await t.mutation(api.games.leave, { ...me, tell: true });
  const over = await view();
  expect(over).toMatchObject({ phase: "over", endsAt: null, quit: { by: "you", told: true }, ending: { how: "silent", called: null } });
  const card = (await t.query(api.games.card, { code }))!;
  expect(card).toMatchObject({ how: "silent", called: null, name: over.name });
  expect(card.message).toContain(`from ${over.name}`);
  await t.mutation(api.games.leave, { ...me, tell: false });
  await t.mutation(api.games.introduce, { ...me, words: over.name! }); // too late now
  await t.action(api.games.say, { ...me, words: "Hello?" });
  await pass(200);
  expect(await view()).toMatchObject({ quit: { told: true }, ending: { how: "silent" }, lines: over.lines });
  expect(await t.query(api.games.cards, { key: sam })).toHaveLength(1);
});

it("just going leaves no card or gossip, and nothing to come back to", async () => {
  const t = start(), { code } = await t.mutation(api.games.start, { key: sam, person: "gym" }), me = { code, key: sam };
  await t.mutation(api.games.ready, me);
  await t.mutation(api.games.leave, { ...me, tell: false });
  await vi.advanceTimersByTimeAsync(300_000); await t.finishInProgressScheduledFunctions();
  expect(await t.query(api.games.view, me)).toMatchObject({ phase: "over", quit: { by: "you", told: false }, rang: null });
  expect(await t.query(api.games.cards, { key: sam })).toEqual([]);
  expect(await t.run((ctx) => ctx.db.query("gossip").collect())).toEqual([]);
  expect((await t.query(api.games.street, { person: "gym" })).played).toBe(0);
});

it("either friend can go, and the other one's told", async () => {
  for (const [key, by] of [[sam, "you"], [jo, "them"]] as const) {
    const t = start(), { code } = await t.mutation(api.games.invite, { key: sam, person: "boss" });
    await t.mutation(api.games.leave, { code, key: sam, tell: false }); // nobody's there yet, so the link still works
    await t.mutation(api.games.join, { code, key: jo });
    await t.mutation(api.games.leave, { code, key, tell: by === "them" }); // only the one who's asking can give up
    for (const who of [sam, jo]) expect(await t.query(api.games.view, { code, key: who })).toMatchObject({ phase: "over", quit: { by, told: false } });
  }
});
