import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { voice } from "../convex/speech";
import { filed, toneOf, voiceOf, VOICES } from "../convex/lib/speech";
import { CAST, CAST_IDS, voiceFor } from "../shared/cast";
import type { Mood } from "../shared/game";
import { sam, start } from "./helpers";

let asked: { voice: string; text: string; model: string }[], broken: boolean;
beforeEach(() => {
  vi.useFakeTimers(); vi.stubEnv("ELEVENLABS_API_KEY", "secret-key"); asked = []; broken = false;
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
    const { text, model_id } = JSON.parse(init.body) as { text: string; model_id: string };
    asked.push({ voice: /text-to-speech\/(\w+)/.exec(url)![1]!, text, model: model_id });
    return broken ? new Response("", { status: 401 }) : new Response(new Blob([`sound of ${text}`]));
  });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.useRealTimers(); });

it("fourteen different voices, none of them somebody we've already got", () => {
  expect(CAST_IDS).toHaveLength(14);
  expect(new Set([...CAST_IDS.map(voiceOf), ...Object.values(VOICES)]).size).toBe(18);
  for (const id of CAST_IDS) for (const mood of ["warm", "chatty", "proud", "puzzled", "suspicious", "hurt", "delighted"] satisfies Mood[]) for (const tone of toneOf(id, mood)) { expect(tone).toMatch(/^[a-z ,]+$/); expect(tone).not.toMatch(/\bclear/); }
});
it("suits how they talk, and who they are", () => {
  expect(voiceFor({ they: "he", manner: "Booming. Shouts across car parks." }, () => 0)).toBe("booming");
  expect(voiceFor({ they: "she", manner: "Whispers everything, like it's a secret." }, () => 0)).toMatch(/whispery|secretive/);
  expect(voiceFor({ they: "they", manner: "Never shouts. Dry and deadpan." }, () => 0)).toBe("dry");
  for (let n = 0; n < 1; n += 0.05) { expect(CAST[voiceFor({ they: "he", manner: "" }, () => n)].they).toBe("he"); expect(CAST[voiceFor({ they: "she", manner: "Very shy." }, () => n)].they).toBe("she"); }
  expect(new Set(Array.from({ length: 140 }, (_, i) => voiceFor({ they: "they", manner: "Likes a chat." }, () => i / 140))).size).toBe(14);
  expect(voiceFor({ they: "he", manner: "Booming." }, () => 0, ["booming"])).not.toBe("booming");
  expect(voiceFor({ they: "he", manner: "" }, () => 1, [...CAST_IDS])).toBeTruthy(); // met them all? Then anybody
});
it("a job, a title or where they're from makes no odds", () => {
  const plain = JSON.stringify(Array.from({ length: 20 }, (_, i) => voiceFor({ they: "they", manner: "Likes a chat." }, () => i / 20)));
  for (const title of ["Your dentist", "Your bus driver", "The jolly postie", "Your Irish plumber"]) expect(JSON.stringify(Array.from({ length: 20 }, (_, i) => voiceFor({ title, line: "Really into shouting.", they: "they", manner: "Likes a chat." } as Parameters<typeof voiceFor>[0], () => i / 20)))).toBe(plain);
});

type T = ReturnType<typeof start>;
const LINE = "Hello! I've brought the ferret. He's in the good bag.";
const ready = (t: T, voiceId = "dry") => t.action(internal.speech.prepare, { voiceId, text: LINE, whose: null });
const clips = (t: T) => t.run((ctx) => ctx.db.query("clips").collect());
async function say(t: T, voiceId: string) {
  const { code } = await t.mutation(api.games.start, { key: sam, person: "neighbour" }); asked = [];
  await t.run(async (ctx) => { const door = (await ctx.db.query("doors").withIndex("by_code", (q) => q.eq("code", code)).unique())!; await voice(ctx, { doorId: door._id, person: "guest", voiceId, line: 0, text: LINE, mood: "warm", whose: null }); });
  return async () => (await t.query(api.games.view, { code, key: sam }))!.voice;
}
it("their first words are ready before the knock, and aren't made twice", async () => {
  const t = start();
  expect(await ready(t)).toBe(true);
  expect(asked).toEqual([{ voice: voiceOf("dry"), text: "[warmly, deadpan] Hello! I've brought the ferret.", model: "eleven_v4_turbo" }, { voice: voiceOf("dry"), text: "[deadpan] He's in the good bag.", model: "eleven_v4_turbo" }]);
  expect((await clips(t)).map((c) => [c.person, c.keep])).toEqual([["dry", false], ["dry", false]]); // a week, like anything else that's made up
  expect(await ready(t)).toBe(true);
  expect(asked).toHaveLength(2);
  const now = await (await say(t, "dry"))();
  expect(now).toMatchObject({ line: 0, coming: false, clips: [expect.any(String), expect.any(String)] });
  expect(asked).toEqual([]);
});
it("if they weren't, they're made on the doorstep", async () => {
  const t = start(); broken = true;
  expect(await ready(t)).toBe(false);
  expect(await clips(t)).toEqual([]);
  broken = false;
  const now = await say(t, "dry");
  expect(await now()).toMatchObject({ coming: true, clips: [null, null] });
  await vi.advanceTimersByTimeAsync(1); await t.finishInProgressScheduledFunctions();
  expect(await now()).toMatchObject({ coming: false, clips: [expect.any(String), expect.any(String)] });
});
it("nothing to say it with, or a voice nobody's got, holds nothing up", async () => {
  const t = start();
  expect(await ready(t, "nobody")).toBe(false);
  expect(await (await say(t, "nobody"))()).toEqual({ line: 0, coming: false, clips: [null] });
  vi.stubEnv("ELEVENLABS_API_KEY", "");
  expect(await ready(t, "jolly")).toBe(false);
  expect(asked).toEqual([]);
});
it("one voice's recordings are never played for another", async () => {
  expect(new Set(await Promise.all([...CAST_IDS, "partner" as const, "boss" as const].map((id) => filed(id, LINE)))).size).toBe(16);
});
