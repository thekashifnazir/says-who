import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { internal } from "../convex/_generated/api";
import { ageOf, dayOf, isInStory, namesSomebody, pickBits, SPARE_BITS, storiesIn, wrongWith, type Page } from "../shared/smalltalk";
import { start } from "./helpers";

/** Lets the workflow run all its steps, and waits out the gaps between goes. */
const morning = async (t: ReturnType<typeof start>) => { await t.mutation(internal.news.refresh, {}); await t.finishAllScheduledFunctions(() => vi.advanceTimersByTime(500), 3000); };

const NOW = Date.UTC(2026, 11, 25, 9);
const card = (when: string, title: string, words: string, id: string) =>
  `[${when}\\\n\\\n![A photo of a sad funeral](https://pics.test/${id}.jpg)\\\n\\\n**${title}**\\\n\\\n${words}\\\n\\\n${when}](https://www.bbc.com/news/articles/${id})\n\n`;
const uplifting: Page = {
  url: "https://www.bbc.co.uk/news/topics/up", title: "Uplifting stories",
  text: "# Uplifting stories\n\n"
    + card("9 hrs ago", "Goose moves into Tesco car park", "Shoppers in Hull have been feeding a goose living in the car park at Tesco.", "goose")
    + card("1 day ago", "Snow art takes over Glasgow", "More than 20 shop windows in Glasgow have been covered in snow art.", "snow")
    + card("2 days ago", "Two polar bears killed", "The polar bears were shot, police said, after a rare sighting.", "bears")
    + card("3 days ago", "Rescue cat has nine kittens", "The unusual litter have all found homes in time for Christmas.", "cat")
    + card("3 Nov 2026", "Giant pumpkin wins prize", "The giant pumpkin was too big for the village hall.", "old"),
};
const weather: Page = {
  url: "https://weather.metoffice.gov.uk/forecast/uk", title: "UK weather",
  text: "# UK weather\n\n### Today:\n\nMild and breezy, with rain in the north.\n\n### Saturday:\n\nColder.\n\n### Outlook for Sunday to Tuesday:\n\nChangeable.\n",
};

describe("reading the pages", () => {
  test("dates", () => {
    expect([ageOf("9 hrs ago", NOW), ageOf("3 days ago", NOW), ageOf("16 Dec 2026", NOW), ageOf("Just now", NOW), ageOf("BBC Sport", NOW)]).toEqual([0, 3, 9, 0, null]);
    expect(dayOf(Date.UTC(2026, 6, 1, 23, 30))).toBe("2026-07-02"); // London's an hour on in summer
  });

  test("each card is its own story, old ones go, and picture words don't count", () => {
    const stories = storiesIn(uplifting, NOW);
    expect(stories.map((s) => s.url.split("/").at(-1))).toEqual(["goose", "snow", "bears", "cat"]);
    expect(stories[0].text).toBe("Goose moves into Tesco car park Shoppers in Hull have been feeding a goose living in the car park at Tesco.");
  });

  test("only the weather for now", () => {
    expect(storiesIn(weather, NOW).map((s) => s.text)).toEqual(["Today: Mild and breezy, with rain in the north."]);
  });

  test("a round-up is split up, and a look back at the year is left alone", () => {
    const text = "# Stories to make you smile\n\n5 days ago\n\nHello from Yorkshire, here are some stories.\n\n## Cheese week\n\nA shop in York has sold fifty kinds of cheese.\n\n## Bad news\n\nA hospital has closed its doors for good.";
    expect(storiesIn({ url: "https://www.bbc.co.uk/news/articles/x", title: "Stories to make you smile", text }, NOW).map((s) => s.title)).toEqual(["Cheese week", "Bad news"]);
    expect(storiesIn({ url: "https://www.bbc.co.uk/news/articles/x", title: "A year of Yorkshire stories", text }, NOW)).toEqual([]);
    expect(storiesIn({ url: "https://www.bbc.co.uk/news/articles/x", title: "No date", text: text.replace("5 days ago", "") }, NOW)).toEqual([]);
  });

  test("Newsround's headlines, without the videos and quizzes", () => {
    const link = (title: string, id: string) => `- [${title}](https://www.bbc.co.uk/newsround/articles/${id})\n\n![x](https://pics.test/x.jpg)\n\n`;
    const text = `# Newsround\n\n## Top stories\n\n${link("New nature reserve created in southern England", "a")}${link("What is a supermoon and when is it?", "b")}## Latest news\n\n${link("Cute okapi calf born in time for Christmas", "c")}## Bite-sized videos\n\n${link("Something much older that is not news", "d")}`;
    expect(storiesIn({ url: "https://www.bbc.co.uk/newsround", title: "Home", text }, NOW).map((s) => s.url.at(-1))).toEqual(["a", "c"]);
  });
});

describe("the screen", () => {
  test.each([
    "They've put down a lovely old donkey at the farm.",
    "The lollipop lady passed away and they've painted the crossing.",
    "A swan's been attacked by a dog down at the park.",
    "They\u2019ve had thieves in at the garden centre again.",
    "The Prime Minister's got a new cat at Downing Street.",
    "There's a giant nativity made of cheese in Leeds.",
    "Somebody's mum has knitted a cover for the postbox.",
    "The council's painted a zebra crossing in the wrong place.",
    "A seal's turned up at the hospital in Whitby.",
    "They've cancelled the fireworks because of the flooding.",
    "The King's opened a new cheese shop in Ludlow.",
    "A care home has had a llama in to see patients.",
    "The whole street came out in memory of the old cat.",
    "They reckon the turkeys got bird flu this year.",
    "A goose survived three nights stuck up a chimney.",
    "They've made the biggest gun out of chocolate in York.",
    "There's an escaped prisoner dressed as a snowman.",
    "The vicar's done a sponsored silence for the roof.",
    "A lorry full of sprouts has overturned in a crash.",
    "They've said goodbye to the oldest tortoise in Britain.",
    "Two chip shops have fallen out over a giant haddock.",
    "Some whales have washed up on the beach at Cromer.",
    "The orphaned hedgehogs are doing ever so well.",
  ])("throws out: %s", (line) => expect(wrongWith(line)).toBe("grim"));

  test.each([
    "They've found a goose living in the car park at Tesco.",
    "The deadline's gone for the giant marrow competition in Kent.",
    "Apparently there's a warehouse in Warwick full of rubber ducks.",
    "They've lit up every window in the street in Glasgow.",
    "A new super nature reserve has been made in southern England.",
    "Did you know London Zoo's got a new okapi calf?",
    "They've dressed a statue up as Father Christmas in Stoke.",
    "Some penguins have got their own swimming pool in Edinburgh.",
    "Classic cars have been going round and round Grassington.",
    "There's a village in Essex with a skillet throwing contest.",
  ])("lets through: %s", (line) => expect(wrongWith(line)).toBeNull());

  test("nobody's named, and it's never about one person", () => {
    for (const line of ["Kevin's grown the biggest leek in the whole of Wales.", "I see Taylor Swift has bought a chip shop in Hull.", "They've named a snowplough after Keith up in Scotland.", "Zeus Braintree's been riding trains without a ticket again."]) expect(namesSomebody(line)).toBe(true);
    for (const line of ["Tower Bridge has been stuck open all morning.", "The Christmas lights are up in Milton Keynes Park.", "I'm told I've missed the best of the snow."]) expect(namesSomebody(line)).toBe(false);
    expect(wrongWith("A man in Hull has built a Tardis in the garden.")).toBe("about somebody");
    expect(wrongWith("A postie's been cheered on his very last round in Leeds.")).toBe("about somebody");
  });

  test("it's got to sound like talking", () => {
    expect(wrongWith("A goose moved in.")).toBe("wrong length");
    expect(wrongWith("They've found a goose living in the car park at Tesco and it won't leave for anybody at all.")).toBe("wrong length");
    for (const line of ["Goose found living in a car park at Tesco", "They've found a goose \u2014 a goose \u2014 in the Tesco car park.", "Go to www.tesco.com and look at the goose they've found.", "They've found a goose (alive) in the Tesco car park."]) expect(wrongWith(line)).toBe("not how people talk");
    expect(wrongWith("They found a goose in the Tesco car park yesterday.")).toBe("says when");
    expect(wrongWith("It's staying mild tonight, with rain up in the north.", true)).toBeNull();
  });

  test("the spare lines pass it too", () => { for (const line of SPARE_BITS) expect([line, wrongWith(line)]).toEqual([line, null]); });
});

describe("is it really in the story?", () => {
  const story = "Goose moves into Tesco car park. Shoppers in Hull have been feeding a goose living in the car park at Tesco for 9 weeks.";
  test("yes", () => {
    expect(isInStory("They've found a goose living in the car park at Tesco.", story)).toBe(true);
    expect(isInStory("Shoppers have been feeding a goose in Hull for nine weeks.", story)).toBe(true);
  });
  test("no: wrong place, wrong number, wrong animal and shop, or made up", () => {
    expect(isInStory("There's a goose living in the car park at Asda.", story)).toBe(false);
    expect(isInStory("Shoppers have been feeding a goose for ten weeks.", story)).toBe(false);
    expect(isInStory("There's a penguin living in the swimming baths.", story)).toBe(false);
    expect(isInStory("Apparently something funny has happened.", story)).toBe(false);
  });
});

describe("picking", () => {
  const bits = (...lines: [number, string][]) => JSON.stringify({ bits: lines.map(([story, line]) => ({ story, line })) });
  const GOOSE = "They've found a goose living in the car park at Tesco.";

  test("Claude never sees a grim story, and code checks what it offers", async () => {
    const ask = vi.fn()
      .mockResolvedValueOnce(bits([1, GOOSE], [2, "They've covered shop windows in Leeds in snow art."], [3, "A cat's had nine kittens and they've all found homes."], [99, GOOSE], [1, GOOSE]))
      .mockResolvedValueOnce('{"good":[1,2]}');
    expect(await pickBits([uplifting], NOW, ask)).toEqual([
      { line: GOOSE, source: "https://www.bbc.com/news/articles/goose", title: "Goose moves into Tesco car park" },
      { line: "A cat's had nine kittens and they've all found homes.", source: "https://www.bbc.com/news/articles/cat", title: "Rescue cat has nine kittens" },
    ]);
    expect(ask.mock.calls[0][1]).not.toMatch(/polar|funeral|pumpkin/);
  });

  test("the second look can say no, and a muddled one means no", async () => {
    expect(await pickBits([uplifting], NOW, vi.fn().mockResolvedValueOnce(bits([1, GOOSE])).mockResolvedValueOnce('{"good":[]}'))).toEqual([]);
    expect(await pickBits([uplifting], NOW, vi.fn().mockResolvedValueOnce(bits([1, GOOSE])).mockResolvedValueOnce("They're all lovely!"))).toEqual([]);
    expect(await pickBits([uplifting], NOW, vi.fn().mockResolvedValueOnce("Sorry, no."))).toEqual([]);
  });
});

describe("on the server", () => {
  const LINES = ["They've found a goose living in the car park at Tesco.", "They've covered shop windows in Glasgow in snow art.", "A rescue cat's nine kittens have all found homes."];
  let claude: string[], calls: { url: string; body: Record<string, unknown> }[], down: boolean, blip: number, onShow: string;
  const paid = () => calls.filter((c) => c.url.includes("firecrawl")).length;
  const photos = () => calls.filter((c) => c.body.actions).map((c) => String(c.body.url).split("/").at(-1));
  const pictures = (t: ReturnType<typeof start>) => t.run(async (ctx) => (await ctx.db.system.query("_storage").collect()).length);

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
    vi.stubEnv("FIRECRAWL_API_KEY", "test");
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    calls = []; down = false; blip = 0; onShow = "Goose moves into Tesco car park. Shoppers in Hull";
    claude = [JSON.stringify({ bits: LINES.map((line, i) => ({ story: i + 1, line })) }), '{"good":[1,2,3]}'];
    vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
      if (url.startsWith("https://shots.test/")) return new Response(new Blob(["photo"], { type: "image/png" }));
      const body = JSON.parse(init.body);
      calls.push({ url, body });
      if (url.includes("anthropic")) return Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: claude.shift() ?? "{}" }] });
      if (down) return new Response("", { status: 402 });
      if (blip-- > 0) return new Response("", { status: 500 });
      if (body.actions) return Response.json({ data: { actions: { screenshots: ["https://shots.test/1.png"], javascriptReturns: [{ value: onShow }, { value: onShow }, { value: onShow }] } } });
      if (url.endsWith("/search")) return Response.json({ data: { web: [] } });
      return Response.json({ data: { markdown: body.url.endsWith("cx2pk70323et") ? uplifting.text : "nothing here", metadata: { statusCode: 200 } } });
    });
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  test("saves today's once, however often it's run", async () => {
    const t = start();
    await morning(t);
    expect(await t.query(internal.news.today, {})).toEqual(LINES);
    const before = paid();
    expect(before).toBe(5 + LINES.length); // five to read, and a photo of each
    await morning(t);
    expect(paid()).toBe(before);
    await t.mutation(internal.news.save, { day: "2026-12-25", lines: ["x"], sources: ["y"], at: NOW });
    expect(await t.query(internal.news.today, {})).toEqual(LINES);
  });

  test("a bad day keeps yesterday's, without its weather, and tells us", async () => {
    const t = start();
    await t.mutation(internal.news.save, { day: "2026-12-24", lines: ["It's mild.", "A goose."], sources: ["https://weather.metoffice.gov.uk/forecast/uk", "https://www.bbc.com/g"], at: NOW - 86_400_000 });
    down = true;
    await morning(t);
    expect(await t.query(internal.news.today, {})).toEqual(["A goose."]);
    const jobs = await t.run((ctx) => ctx.db.system.query("_scheduled_functions").collect());
    expect(jobs.filter((j) => j.name.startsWith("alerts")).map((j) => j.args[0])).toEqual([{ code: "news-failed", status: 402 }]);
  });

  test("too few good lines counts as a bad day", async () => {
    const t = start();
    claude[1] = '{"good":[1]}';
    await morning(t);
    expect(await t.query(internal.news.today, {})).toEqual(SPARE_BITS);
  });

  test("a hiccup repeats one step, not the whole morning", async () => {
    const t = start();
    blip = 1;
    await morning(t);
    expect(await t.query(internal.news.today, {})).toEqual(LINES);
    expect(paid()).toBe(5 + LINES.length + 1);
    expect(calls.filter((c) => c.url.includes("anthropic"))).toHaveLength(2);
  });

  test("keeps a photo of each story, and bins it with the story", async () => {
    const t = start();
    await morning(t);
    expect(photos().sort()).toEqual(["cat", "goose", "snow"]);
    expect(await pictures(t)).toBe(3);
    const [news] = await t.run((ctx) => ctx.db.query("news").collect());
    expect(news!.pictures!.every(Boolean)).toBe(true);
    await t.mutation(internal.news.save, { day: news!.day, lines: ["x"], sources: ["y"], pictures: [await t.run((ctx) => ctx.storage.store(new Blob(["spare"])))], at: NOW });
    expect(await pictures(t)).toBe(3); // a second lot isn't wanted, and nor are its photos
    vi.setSystemTime(NOW + 8 * 86_400_000);
    await t.mutation(internal.games.tidy, {});
    expect(await pictures(t)).toBe(0);
  });

  test("makes the quiz from the same visit: no more Firecrawl, two questions to Claude, and no photo left over", async () => {
    const t = start(), text = "The goose has its own parking space, next to the trolleys.", page = `# Goose\n\n${text}`;
    const real = globalThis.fetch;
    vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
      const body = init?.body ? JSON.parse(init.body) : {}, came = await real(url, init);
      if (!body.actions) return came;
      const seen = body.url.endsWith("goose") ? JSON.stringify({ sentences: [{ text: "Not this one, because of what's next to it.", near: "A man was killed in a crash.", boxes: [{ x: 0, y: 0, w: 1, h: 0.1 }] }, { text, near: text, boxes: [{ x: 0, y: 0, w: 1, h: 0.1 }] }] }) : "";
      const shown = { value: onShow };
      return Response.json({ data: { markdown: page, actions: { screenshots: [1, 2, 3, 4].map((n) => `https://shots.test/${n}.png`), javascriptReturns: [shown, shown, shown, { value: seen }, { value: seen }, { value: "" }, { value: "" }, { value: seen }, { value: seen }] } } });
    });
    claude.push(JSON.stringify({ pairs: [{ story: 1, real: "A", fibs: ["The goose keeps a neat list of its favourite trolleys."] }] }), '{"good":[1]}');
    await morning(t);
    expect(paid()).toBe(5 + LINES.length);
    expect(calls.filter((c) => c.url.includes("anthropic"))).toHaveLength(4);
    const [news] = await t.run((ctx) => ctx.db.query("news").collect());
    expect(news!.twos).toMatchObject([{ fact: text, fib: "The goose keeps a neat list of its favourite trolleys.", url: expect.stringContaining("goose") }]);
    expect(await pictures(t)).toBe(4); // the paper's three, and one for the quiz
  });

  test("no photo if the headline can't be seen, or there's something sad on show", async () => {
    for (const words of ["", "Goose moves in. Most read: man killed in crash"]) {
      const t = start();
      claude = [JSON.stringify({ bits: LINES.map((line, i) => ({ story: i + 1, line })) }), '{"good":[1,2,3]}'];
      onShow = words;
      await morning(t);
      expect(await pictures(t)).toBe(0);
      expect(await t.query(internal.news.today, {})).toEqual(LINES);
    }
  });

  test("news more than a week old isn't news", async () => {
    const t = start();
    await t.mutation(internal.news.save, { day: "2026-12-10", lines: ["A goose."], sources: ["https://www.bbc.com/g"], at: NOW - 15 * 86_400_000 });
    expect(await t.query(internal.news.today, {})).toEqual(SPARE_BITS);
  });

  test("a practice copy spends nothing", async () => {
    vi.stubEnv("SPARE_FIRECRAWL", "1");
    const t = start();
    await morning(t);
    expect(calls).toEqual([]);
    expect(await t.query(internal.news.today, {})).toEqual(SPARE_BITS);
  });

  test("doorstep replies ask for a short answer with no thinking, but only where that's allowed", async () => {
    const { quickModel, modelFromSettings } = await import("../convex/lib/outside");
    const last = () => calls.at(-1)?.body;
    claude = ["hi", "hi", "hi"];
    await quickModel()?.("s", "u");
    expect(last()).toMatchObject({ model: "claude-haiku-5-5", max_tokens: 500, thinking: { type: "disabled" }, output_config: { effort: "low" } });
    await modelFromSettings()?.("s", "u");
    expect(last()).toMatchObject({ max_tokens: 8000, output_config: { effort: "medium" } });
    vi.stubEnv("AI_MODEL", "claude-sonnet-5-6");
    await quickModel()?.("s", "u");
    expect(last()).not.toHaveProperty("thinking");
  });
});
