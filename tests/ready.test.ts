import { afterEach, describe, expect, it, vi } from "vitest";
import { keepTyping, prefersTyping } from "../src/keys";
import { doneAsking, howToAllow, isAsking, micNow, micWords, needsReady, noMic, ready, whyNot } from "../src/ready";
import { api } from "../convex/_generated/api";
import { sam, start } from "./helpers";

const nav = (state: string | null) => ({ mediaDevices: { getUserMedia: () => {} }, permissions: { query: async () => { if (!state) throw new Error("no such permission"); return { state }; } } }) as unknown as Navigator;
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1", ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36", LAPTOP = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
afterEach(() => vi.unstubAllGlobals());

describe("the microphone, every way it can be", () => {
  it("knows where it stands", async () => {
    expect(await micNow(nav("granted"))).toBe("yes"); expect(await micNow(nav("denied"))).toBe("no"); expect(await micNow(nav("prompt"))).toBe("ask");
    expect(await micNow(nav(null))).toBe("ask"); expect(await micNow({} as Navigator)).toBe("none");
  });
  it("yes already: nothing about microphones, and straight in", () => { expect(micWords("yes", false, LAPTOP)).toMatchObject({ mic: null, does: "in" }); });
  it("not asked yet: one button brings the question up, and typing's there too", () => { expect(micWords("ask", false, IPHONE)).toMatchObject({ mic: expect.stringMatching(/^Say yes/), does: "ask", type: true }); });
  it("asked, and it wasn't a yes: another go, or typing", () => { expect(micWords("ask", true, IPHONE)).toMatchObject({ main: "Ask me again", does: "ask", type: true }); });
  it("said no: how to change it in their browser, and carry on typing", () => {
    for (const [agent, how] of [[IPHONE, /Website Settings/], [ANDROID, /Permissions/], [LAPTOP, /click the icon left of the address/], [IPHONE.replace("Version/18.1", "CriOS/143.0"), /phone’s Settings/], ["Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0", /browser’s settings/]] as const) { expect(howToAllow(agent)).toMatch(how); expect(micWords("no", false, agent)).toMatchObject({ small: howToAllow(agent), does: "type" }); }
  });
  it("hasn't got one: just type", () => { expect(micWords("none", false, IPHONE)).toMatchObject({ does: "type", type: false }); });
});

it("asks once ever, waits for an answer, and backing out isn't one", async () => {
  expect(needsReady()).toBe(true);
  const first = ready(), second = ready(); expect(isAsking()).toBe(true); doneAsking(false); expect(await first).toBe(false); expect(await second).toBe(false); expect(needsReady()).toBe(true);
  const again = ready(); doneAsking(true); expect(await again).toBe(true); expect(needsReady()).toBe(false); expect(isAsking()).toBe(false); expect(await ready()).toBe(true); expect(isAsking()).toBe(false);
});

const INSIDE = [IPHONE.replace(" Version/18.1", "").replace(" Safari/604.1", ""), ANDROID.replace("Android 10; K", "Android 14; Pixel 8; wv")];
it("inside another app, it says to open a real browser", () => {
  expect(howToAllow(INSIDE[0]!)).toMatch(/open this page in Safari/); expect(howToAllow(INSIDE[1]!)).toMatch(/open this page in Chrome/);
  expect(micWords("none", false, INSIDE[0]!).small).toMatch(/Safari/);
});
it("asked, and refused without a question: it says how to put it right, not only to ask again", () => { expect(micWords("ask", true, ANDROID).small).toBe(howToAllow(ANDROID)); });
it("knows why the microphone didn't start, and says nothing about anything else", () => {
  const dom = (name: string) => new DOMException("x", name);
  expect(["NotAllowedError", "NotFoundError", "NotReadableError"].map((n) => whyNot(dom(n)))).toEqual(["blocked", "none", "busy"]);
  expect(whyNot(new TypeError("undefined is not an object"))).toBe("none"); expect(whyNot(new Error("The microphone wouldn't start."))).toBe("stuck"); expect(whyNot(new Error("The microphone service took too long."))).toBe("line");
  expect(whyNot(new Error("Left before it started."))).toBeNull();
  expect(noMic("blocked", ANDROID)).toContain(howToAllow(ANDROID));
});
it("only remembers typing when they chose it, and forgets what the old version kept after a failure", () => {
  vi.stubGlobal("localStorage", { getItem: (k: string) => (k === "say" ? "type" : null), setItem: () => {} });
  expect(prefersTyping()).toBe(false); keepTyping(true); expect(prefersTyping()).toBe(true); keepTyping(false); expect(prefersTyping()).toBe(false);
});
it("takes a reason and nothing else, a few times a day from each browser", async () => {
  const t = start(), warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  for (let i = 0; i < 9; i++) await t.mutation(api.voice.trouble, { key: sam, why: "blocked" });
  expect(warn.mock.calls).toEqual(Array.from({ length: 5 }, () => ["Microphone: blocked"]));
  await expect(t.mutation(api.voice.trouble, { key: sam, why: "what they said" as never })).rejects.toThrow();
  warn.mockRestore();
});
