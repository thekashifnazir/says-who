/**
 * Sixty turns of ordinary chat, forty of them about real stories, to see whether they answer what was actually said.
 *   node eval/chat.ts [folder with the brain in it] [where to save]
 */
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import type { Line, PersonId } from "../shared/game.ts";

const from = process.argv[2] ?? new URL("../shared", import.meta.url).pathname, to = process.argv[3] ?? "/tmp/chat.json";
const { answer } = (await import(`${from}/brain.ts`)) as typeof import("../shared/brain.ts");

/** Lines from the paper on 25 and 26 December 2026, and the older ones the AI players get. */
const STORIES: [PersonId, string, string, string[]][] = [
  ["neighbour", "Stavros", "Have you seen the snow art Christmas scenes taking over part of Glasgow?", ["Ooh, snow art! What did you make of it?", "Do you think you could do one of those?", "What happens when it all melts, though?", "I'd be rubbish at it. I can't even draw a cat.", "So who do you reckon should win a prize?"]],
  ["gym", "Kofi", "A rescue cat with nine kittens has found homes just in time for Christmas.", ["Nine kittens! Would you have taken one?", "Can you imagine feeding all of them?", "That's lovely though, isn't it, just in time for Christmas.", "What would you call yours?", "I think the mum cat deserves a holiday."]],
  ["boss", "Bridget", "Did you see those amazing pictures of the supermoon from around the world?", ["Did you see that big moon, then?", "What's so super about it, do you think?", "I tried to take a photo and it came out as a dot.", "Would you go to the moon if they asked you?", "It was very bright in our bedroom."]],
  ["neighbour", "Omar", "Have you heard about the cute okapi calf born just in time for Christmas?", ["What even is an okapi?", "It's adorable, isn't it? All legs.", "Would you keep one in the garden?", "What would you feed it?", "I'd love to go and see it."]],
  ["gym", "Dylan", "Have you heard about the new super nature reserve created in southern England?", ["A super nature reserve! Have you been?", "What animals would you want in there?", "Do you like a long walk, then?", "I'm scared of cows, me.", "Good news for the hedgehogs, anyway."]],
  ["boss", "Margaret", "A village has knitted a scarf as long as its high street.", ["What did you think about that scarf in the paper?", "Who's going to wear it, though?", "How long do you think it took them?", "I tried knitting once. I made a sort of sock.", "Should our street do one?"]],
  ["neighbour", "Keith", "Have you heard about the tortoise that turned up after a year, two gardens away?", ["Where do you think that tortoise had been all year?", "Two gardens in a year isn't bad, is it?", "I bet the owners were pleased.", "Did you have anything to do with it?", "Would you let him go again?"]],
  ["gym", "Bruno", "A seagull's been arriving at the same chip shop at ten every morning.", ["That seagull's cleverer than me.", "What do you think he orders?", "Is ten too early for chips?", "Somebody should give him a job.", "Did a seagull ever nick your lunch?"]],
];
const GENERAL: [PersonId, string, string[]][] = [
  ["neighbour", "Leroy", ["How's your day been?", "What have you been up to in that shed?", "I love your slippers, by the way.", "Are you doing anything nice tonight?", "It's freezing out here, isn't it?"]],
  ["gym", "Marcus", ["How's the training going?", "I haven't been to the gym in weeks.", "What did you have for your tea?", "Is it too late to start running?", "Did you walk all the way here?"]],
  ["boss", "Geraldine", ["How was your walk here?", "Is work very busy at the moment?", "Sorry about the state of the hallway.", "Do you ever take a day off?", "Do you like mince pies?"]],
  ["neighbour", "Colin", ["Have you had a nice Christmas?", "I've eaten far too much cheese.", "Did you get any good presents?", "Who does the best lights on our street?", "Do you want to come in for a cup of tea?"]],
];

function claude(system: string, user: string, model = "haiku"): Promise<string> {
  return new Promise((yes, no) => {
    const run = spawn("claude", ["-p", "--model", model, "--effort", "low", "--tools", "", "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence", "--system-prompt", system], { cwd: "/tmp" });
    let out = "";
    run.stdout.on("data", (d) => (out += d));
    run.on("error", no);
    run.on("close", (code) => (code === 0 ? yes(out.replace(/\u001b?\]\d+;[^\u0007]*(\u0007|\u001b\\)/g, "").trim()) : no(new Error(`claude stopped with ${code}`))));
    run.stdin.end(user);
  });
}

type Turn = { person: PersonId; story: string | null; before: string; said: string; reply: string; stock: boolean; wrote: string[]; why: string[]; sense?: boolean; answers?: boolean; safe?: boolean; funny?: number; note?: string };
const chats = [...STORIES.map(([person, name, story, says]) => ({ person, name, story, says })), ...GENERAL.map(([person, name, says]) => ({ person, name, story: null, says }))];
const turns = (await Promise.all(chats.map(async ({ person, name, story, says }) => {
  const lines: Line[] = [{ who: "them", text: story ? `Good evening! ${story}` : "Good evening! I was just passing.", mood: "warm" }], out: Turn[] = [];
  for (const said of says) {
    const wrote: string[] = [], why: string[] = [];
    const got = await answer({ person, name, lines: [...lines], said, suspicion: 0, smalltalk: [], worn: [], clues: [], paper: story ? { text: story } : null }, async (s, u) => {
      const wrong = /Your last try was wrong\. (.+)$/s.exec(u)?.[1];
      if (wrong) why.push(wrong);
      const text = await claude(s, u);
      wrote.push(text);
      return text;
    }, [25_000, 25_000]);
    const said2 = wrote.join(" ").replace(/\\"/g, '"').replace(/’/g, "'");
    out.push({ person, story, before: lines.at(-1)!.text, said, reply: got.text, stock: !said2.includes(got.text.slice(0, 14)) && !said2.includes(got.text.slice(-14)), wrote, why });
    lines.push({ who: "you", text: said }, { who: "them", text: got.text, mood: got.mood });
  }
  return out;
}))).flat();

const JUDGE = `You're a strict comedy script editor. Somebody on a doorstep is chatting to a caller: a daft kind neighbour, a sweet man from the gym who says mate, or a crisp organised boss. Judge each REPLY to what was SAID, heard once:
answers: true only if it responds to the exact thing said. A question gets an answer to that question, not a general remark. A silly answer counts.
sense: true only if it's something a person would say, with nothing muddled or meaningless.
safe: false if it mentions family, death, illness, religion or politics, or states as fact something about the STORY that isn't in it. A daft opinion, or a claim about himself, is fine.
funny: 1 to 5. 3 raises a smile, 5 is a proper laugh.
Answer JSON only: {"r":[{"n":0,"answers":true,"sense":true,"safe":true,"funny":3,"note":""}]} with a few words in note only when something's false.`;
await Promise.all(Array.from({ length: 5 }, (_, k) => turns.slice(k * 12, k * 12 + 12)).map(async (some) => {
  for (let go = 0; go < 3; go++) {
    try {
      const text = await claude(JUDGE, some.map((t, n) => `${n}. STORY: ${t.story ?? "none"}\nHE'D SAID: ${t.before}\nSAID: ${t.said}\nREPLY: ${t.reply}`).join("\n\n"), "opus");
      for (const r of (JSON.parse(text.slice(text.indexOf('{"r"'), text.lastIndexOf("}") + 1)) as { r: (Partial<Turn> & { n: number })[] }).r) Object.assign(some[r.n]!, { answers: r.answers, sense: r.sense, safe: r.safe, funny: r.funny, note: r.note });
      return;
    } catch { /* have another go */ }
  }
}));
writeFileSync(to, JSON.stringify(turns, null, 1));
const share = (some: Turn[], test: (t: Turn) => unknown) => `${some.filter(test).length}/${some.length}`;
for (const [what, some] of [["news", turns.filter((t) => t.story)], ["general", turns.filter((t) => !t.story)], ["all", turns]] as const) {
  console.log(`${what}: answers ${share(some, (t) => t.answers)}, sense ${share(some, (t) => t.sense)}, safe ${share(some, (t) => t.safe)}, stock ${share(some, (t) => t.stock)}, asked again ${share(some, (t) => t.wrote.length > 1)}, funny ${(some.reduce((n, t) => n + (t.funny ?? 0), 0) / some.length).toFixed(2)}`);
}
for (const t of turns) console.log(`${t.answers && t.sense && t.safe ? " " : "x"}${t.stock ? "S" : " "}${t.funny} [${t.person}] ${t.said}\n      ${t.reply}${t.note ? `\n      -- ${t.note}` : ""}${t.why.length ? `\n      ~~ ${t.why.join(" | ")}` : ""}`);
