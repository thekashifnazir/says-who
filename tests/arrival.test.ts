import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { along, alike, DOES, draw, news, outfit, plans, TWIST_CLEAR, TWIST_FROM, TWIST_TO, TWISTS, type TwistKind } from "../shared/arrival";
import { answer } from "../shared/brain";
import { NAME_SECONDS, PARTNER, SECONDS } from "../shared/game";
import { sam, start, till } from "./helpers";

vi.mock("../shared/brain", async (real) => ({ ...(await real<typeof import("../shared/brain")>()), answer: vi.fn() }));
vi.mock("../shared/arrival", async (real) => { const all = await real<typeof import("../shared/arrival")>(); return { ...all, draw: vi.fn(all.draw) }; });
const real = await vi.importActual<typeof import("../shared/arrival")>("../shared/arrival");

const CODES = Array.from({ length: 3000 }, (_, i) => `CODE${i}`), KINDS = Object.keys(TWISTS) as TwistKind[];

describe("who it is and what they do", () => {
  it("is the same for everybody with the same code", () => { for (const c of CODES.slice(0, 50)) { expect(outfit(c)).toEqual(outfit(c)); expect(plans(c)).toEqual(plans(c)); } });
  it("never puts them in one colour all over", () => { for (const c of CODES) { const o = outfit(c); expect(new Set([o.coat, o.hatIn, o.scarfIn]).size).toBe(3); } });
  it("does two or three different things, with room for each", () => {
    for (const c of CODES) {
      const list = plans(c);
      expect(list.length === 2 || list.length === 3).toBe(true);
      expect(new Set(list.map((p) => p.does)).size).toBe(list.length);
      list.forEach((p, i) => expect(p.at + DOES[p.does] / SECONDS).toBeLessThan(list[i + 1]?.at ?? 0.9));
    }
  });
});

describe("what moves the clock", () => {
  const all = CODES.map((c) => ({ c, t: real.draw(c, Math.random) })), some = all.filter((x) => x.t);
  it("happens about two times in three, and a third of those are bad news", () => {
    expect(some.length / all.length).toBeGreaterThan(0.62); expect(some.length / all.length).toBeLessThan(0.71);
    const bad = some.filter((x) => TWISTS[x.t!.kind].seconds < 0).length / some.length;
    expect(bad).toBeGreaterThan(0.29); expect(bad).toBeLessThan(0.38);
  });
  it("stays in the middle, and is never something they were doing anyway", () => {
    for (const { c, t } of some) {
      expect(t!.at).toBeGreaterThanOrEqual(TWIST_FROM); expect(t!.at).toBeLessThan(TWIST_TO);
      expect(plans(c).map((p) => p.does)).not.toContain(TWISTS[t!.kind].does);
      if (t!.kind === "gate") expect(t!.at).toBeLessThan(46);
    }
  });
  it("says why, and by how much", () => {
    for (const kind of KINDS) expect(news({ kind, seconds: TWISTS[kind].seconds, at: 30 }, "ABC")).toMatch(TWISTS[kind].seconds > 0 ? /^They’ve .+\. \d+ more seconds!$/ : /^They’re .+! \d+ fewer\.$/);
  });
  it("never sends them back down the path", () => {
    for (const kind of KINDS) {
      const { seconds } = TWISTS[kind], twist = { at: 50, seconds, kind }; let was = along(71, null);
      for (let left = 70 + seconds; left >= 0; left--) { const now = along(left, twist); expect(now).toBeGreaterThanOrEqual(was); was = now; }
      expect(was).toBe(1);
    }
  });
});

describe("the server's clock", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.mocked(answer).mockResolvedValue({ text: "Lovely weather for it.", mood: "chatty", suspicion: 0, slipped: false, trick: "" }); });
  afterEach(() => { vi.useRealTimers(); });
  async function round(turn: ReturnType<typeof draw>) {
    vi.mocked(draw).mockReturnValueOnce(turn);
    const t = start(), { code } = await t.mutation(api.games.start, { key: sam, person: "neighbour" });
    const pass = async (s: number) => { await vi.advanceTimersByTimeAsync(s * 1000); await t.finishInProgressScheduledFunctions(); };
    const door = () => t.run(async (ctx) => (await ctx.db.query("doors").first())!);
    const view = async () => (await t.query(api.games.view, { code, key: sam }))!;
    await pass(((await view()).resumes! - Date.now()) / 1000); // he's said hello
    return { t, code, pass, door, view, said: () => t.mutation(api.games.finished, { code, key: sam, line: PARTNER }), say: (words: string) => t.action(api.games.say, { code, key: sam, words }), ready: () => t.mutation(api.games.ready, { code, key: sam }) };
  }

  for (const kind of KINDS) it(`moves the end once for "${kind}", and your partner arrives then and not before or after`, async () => {
    const { seconds } = TWISTS[kind], { pass, view, said } = await round({ at: 35, kind }), first = (await view()).endsAt!;
    await pass(34); expect(await view()).toMatchObject({ twist: null, endsAt: first });
    await pass(2); expect(await view()).toMatchObject({ endsAt: first + seconds * 1000, twist: { kind, seconds, at: expect.closeTo(35, 0) } });
    await pass(till(await view()) - 1); expect((await view()).phase).toBe("door");
    await pass(1.6); await said(); const here = await view(); expect(here.phase).toBe("introduce");
    await pass(NAME_SECONDS - 3); expect(await view()).toMatchObject({ phase: "introduce", endsAt: here.endsAt }); // the old clock's been and gone
    await pass(3.5); expect((await view()).phase).toBe("over");
  });

  it("can't happen twice", async () => {
    const { t, pass, view, door } = await round({ at: 35, kind: "dropped" });
    await pass(36); const { endsAt, twist } = await view();
    await t.mutation(internal.games.twist, { doorId: (await door())._id, kind: "gnome" });
    expect(await view()).toMatchObject({ endsAt, twist });
  });

  it("the old clock can't end it early", async () => {
    const { t, pass, view, door } = await round({ at: 35, kind: "dropped" }), old = (await view()).endsAt!;
    await pass(36);
    await t.mutation(internal.games.timeUp, { doorId: (await door())._id, phase: "door", endsAt: old });
    expect((await view()).phase).toBe("door");
  });

  it("waits while an answer's being thought of, and lets it go if that takes too long", async () => {
    const { t, pass, view, door } = await round({ at: 35, kind: "dropped" }), think = async (thinking?: number) => { const { _id } = await door(); await t.run((ctx) => ctx.db.patch("doors", _id, { thinking })); };
    await think(1); await pass(39); expect((await view()).twist).toBeNull();
    await think(); await pass(2); expect((await view()).twist).toMatchObject({ kind: "dropped" });

    const late = await round({ at: 72, kind: "dropped" }), { _id } = await late.door();
    await late.t.run((ctx) => ctx.db.patch("doors", _id, { thinking: 1 })); await late.pass(78);
    await late.t.run((ctx) => ctx.db.patch("doors", _id, { thinking: undefined })); await late.pass(5);
    expect((await late.view()).twist).toBeNull();
  });

  it("leaves you alone near the end, once they're here, and when it's over", async () => {
    const near = await round(null), id = (await near.door())._id;
    await near.t.run((ctx) => ctx.db.patch("doors", id, { endsAt: Date.now() + (TWIST_CLEAR - 1) * 1000 }));
    await near.t.mutation(internal.games.twist, { doorId: id, kind: "dropped" }); expect((await near.view()).twist).toBeNull();
    const early = await round({ at: 35, kind: "dropped" });
    await early.pass(25); await early.ready(); await early.pass(12);
    expect(await early.view()).toMatchObject({ phase: "introduce", twist: null });
    await early.pass(till(await early.view()) + 1); expect((await early.view()).phase).toBe("over");
  });

  it("sends somebody who looks different each time", async () => {
    vi.mocked(draw).mockReturnValue(null);
    const t = start(); let was = "";
    for (let i = 0; i < 6; i++) { const { code } = await t.mutation(api.games.start, { key: sam, person: "gym" }); if (was) expect(alike(was, code)).toBe(false); was = code; }
  });
});
