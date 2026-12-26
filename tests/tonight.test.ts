import { describe, expect, it } from "vitest";
import { answer, BAD_ALOUD, opener, says, WRONG_TIME, type Asked } from "../shared/brain.ts";
import { factOf } from "../shared/clues.ts";
import { FEELS_LEFT_OUT, WHY_CHAT } from "../shared/fishing.ts";
import type { Line } from "../shared/game.ts";
import { ORDER, PEOPLE } from "../shared/people.ts";
import { asksTonight, byId, pickTonight, TONIGHT, type Tonight } from "../shared/tonight.ts";
import { DOUBTS } from "../shared/tricks.ts";

const broken = async () => { throw new Error("no AI today"); };
/** How somebody might ask about each one. */
const WAYS: Record<string, string[]> = {
  raffle: ["Whose name's first on the raffle list?", "Who's top of your list?", "What's the first name on that clipboard?", "Who signed up first for the raffle?"],
  glove: ["Who signed the glove notice?", "What does it say at the bottom of the notice?", "Whose name's on the notice?", "Who should they ask for, on the notice?"],
  newsletter: ["Who does it say is the editor?", "What does it say at the bottom of the newsletter?", "Whose name's on the front page?", "Who's the editor of the newsletter?"],
  pie: ["What does it say on the flag?", "What's written on that little flag?", "Whose name's on the pie?", "Read me the flag."],
  snow: ["What does it say on your armband?", "What's written on the armband?", "Whose name's on that armband?", "Read me your armband."],
  sponsor: ["Who's at the top of the sponsor form?", "What name's on the sponsor form?", "Who am I sponsoring, what does the form say?", "What do I put on the sponsor form?"],
  trophy: ["What's engraved on your trophy?", "What does it say on the trophy?", "Whose name's on the trophy?", "Read me the plaque."],
  snowman: ["What did you call the snowman?", "What's the snowman called?", "What's your snowman's name?", "Who's the snowman named after?"],
  smoothie: ["What's the smoothie called?", "What did you call your smoothie?", "What does it say on the bottle?", "Who's the smoothie named after?"],
  library: ["What does it say on your library card?", "What name's on your library card?", "Who does the library card say?", "Read me your library card."],
  agenda: ["Who's chairing tonight?", "What does it say at the top of the agenda?", "Whose name's on the agenda?", "Who does it say is in charge?"],
  certificate: ["Whose name's on the certificate?", "What does the certificate say?", "Read me the certificate.", "What's written under winner?"],
  quiz: ["Who does it say is the quizmaster?", "What does it say on the quiz paper?", "Whose name's on the answer sheets?", "What's printed at the top of the quiz?"],
  parking: ["What does it say on your parking sign?", "Whose name's on the sign?", "Who's the space reserved for, what does it say?", "Read me the sign."],
  gingerbread: ["What's iced on your office door?", "What does it say on the little door?", "Whose name's on the gingerbread?", "What does the nameplate say?"],
};
/** And how they might only be chatting about it. */
const CHAT: Record<string, string[]> = {
  raffle: ["How much is a raffle ticket?", "What are the raffle prizes?"], glove: ["Where did you find the glove?", "What colour is the glove?"], newsletter: ["What's the newsletter about?", "Is it a long newsletter?"],
  pie: ["What's in the pie?", "Can I try the pie?"], snow: ["Do you like being snow monitor?", "How deep is it, snow monitor?"], sponsor: ["How much have you got on your sponsor form?", "What's the sponsorship for?"],
  trophy: ["Is that trophy heavy?", "Did you cry when you won the trophy?"], snowman: ["Is the snowman cold?", "How big is the snowman?"], smoothie: ["What's in the smoothie?", "Can I try your smoothie?"],
  library: ["Do you like the library?", "How many library books have you got?"], agenda: ["How long's the agenda?", "Is pudding on the agenda?"], certificate: ["How did you win the certificate?", "Is the certificate heavy?"],
  quiz: ["How long is the quiz?", "Is it a hard quiz?"], parking: ["Do you take the parking sign everywhere?", "Is the parking sign heavy?"], gingerbread: ["What's the gingerbread office for?", "Can I eat the gingerbread?"],
};
const nameFor = (t: Tonight, i = 0) => PEOPLE[t.person].names[i]!;
const ask = (t: Tonight, said: string, more: Partial<Asked> = {}): Asked => ({ person: t.person, name: nameFor(t), lines: [{ who: "them", text: t.opens[0]!, mood: "warm" }], said, suspicion: 0, smalltalk: [], worn: [], clues: [], tonight: t.id, ...more });
const linesOf = (t: Tonight) => [...t.opens, t.brief, ...t.look, ...t.asides, ...t.doing, t.tip];

describe("what they're up to tonight", () => {
  it("there are five each, and never the same twice running", () => {
    for (const person of ORDER) {
      expect(TONIGHT.filter((t) => t.person === person).length).toBeGreaterThanOrEqual(5);
      const had: string[] = [];
      for (let i = 0; i < 60; i++) { const now = pickTonight(person, had, (i * 0.37) % 1).id; expect(had.slice(0, 3)).not.toContain(now); had.unshift(now); }
      expect(new Set(had).size).toBe(5);
    }
  });
  it("doesn't mind somebody who isn't one of the three", () => {
    expect(pickTonight("guest", [], 0.5)).toBeUndefined();
    expect([byId(undefined), byId(null), byId("nonsense")]).toEqual([undefined, undefined, undefined]);
  });
  it("is kind, easy to say out loud, and gives no names away", () => {
    for (const t of TONIGHT) for (const line of linesOf(t)) {
      expect(line.split(" ").length, line).toBeLessThanOrEqual(24);
      expect(BAD_ALOUD.test(line) || WRONG_TIME.test(line), line).toBe(false);
      expect(line).not.toMatch(/\b(mum|dad|mother|father|gran|nan|wife|husband|sister|brother|died|dead|funeral|hospital|ill|church|mate)\b|—/i);
      for (const name of ORDER.flatMap((p) => PEOPLE[p].names)) expect(says(name, line), `${name}: ${line}`).toBe(false);
    }
    for (const t of TONIGHT) for (const line of [...t.look, ...t.asides]) expect(DOUBTS.test(line), line).toBe(false);
  });
  it("always gives a clue for the new way in, whatever the AI does, and only once", async () => {
    for (const t of TONIGHT) for (const said of WAYS[t.id]!) for (const ai of [broken, async () => JSON.stringify({ kind: "chat", text: "I couldn't say." })]) for (const i of [0, 3, 7]) {
      expect(asksTonight(t, said), said).toBe(true);
      const got = await answer(ask(t, said, { name: nameFor(t, i) }), ai);
      expect(got.clue, `${said} => ${got.text}`).toBeTruthy();
      expect(got).toMatchObject({ suspicion: 0, slipped: false, mood: "proud" });
      expect(got.text.split(" ").length, got.text).toBeLessThanOrEqual(24);
      const again = await answer(ask(t, said, { name: nameFor(t, i), clues: [got.clue!], lines: [{ who: "you", text: said }, { who: "them", text: got.text, mood: "proud" }] }), ai);
      expect(again.clue, again.text).toBeUndefined();
      expect(again.text).not.toContain("{");
    }
  });
  it("lets the name out there too, once it's been earned", async () => {
    for (const t of TONIGHT) {
      const clues = [`Starts with ${nameFor(t)[0]}`, "Ends with X"], earned: Line[] = Array.from({ length: 5 }, (_, i) => [{ who: "you" as const, text: `What's the email for ${i}?` }, { who: "them" as const, text: "It's on there.", mood: "proud" as const }]).flat();
      const got = await answer(ask(t, WAYS[t.id]![0]!, { clues, lines: [{ who: "them", text: t.opens[0]! }, ...earned] }), broken);
      expect(got.slipped || /^Starts with .{2,}/.test(got.clue ?? ""), got.text).toBe(true);
    }
  });
  it("answers plain chat about it without a clue, and with something that fits", async () => {
    for (const t of TONIGHT) for (const said of CHAT[t.id]!) {
      expect(asksTonight(t, said), said).toBe(false);
      const got = await answer(ask(t, said), broken);
      expect(got.clue, said).toBeUndefined();
      expect(t.doing, `${said} => ${got.text}`).toContain(got.text);
    }
  });
  it("still answers the parcel, the number, the cards, the mug, the badge and the coach", async () => {
    for (const t of TONIGHT) for (const said of ["What does it say on your parcel?", "What shall I save your number under?", "How do you sign your Christmas cards?", "What does it say on your mug?", "What does it say on your badge?", "What does your coach shout?"]) expect((await answer(ask(t, said), broken)).clue, `${t.id}: ${said}`).toBeTruthy();
  });
  it("tells the AI what's going on, and never the name", async () => {
    for (const t of TONIGHT) {
      const seen: string[] = [];
      await answer(ask(t, "How's your evening been?"), async (system, user) => { seen.push(system, user); return JSON.stringify({ kind: "chat", text: "Busy, thanks." }); });
      expect(seen.join(" ")).toContain(t.tell);
      expect(says(nameFor(t), seen.join(" ").replace(/\{name\}/g, ""))).toBe(false);
    }
  });
});

describe("never the same again", () => {
  const ASKS = ["What does it say on your parcel?", "What does it say on your mug?", "How's your day been?", "What shall I save your number under?", "Is it Barnaby?", "How do you sign your Christmas cards?"];
  const sentences = (l: string) => l.split(/(?<=[.!?]['’]?)\s+/).filter((x) => x.split(" ").length >= 4);
  it("ten rounds with the same person, asking the same things, and nothing they'd heard in the last three", async () => {
    for (const person of ORDER) for (const paper of [null, "A village has knitted a scarf as long as its high street."]) {
      const rounds: { tonight: string; said: string[]; clues: string[] }[] = [];
      for (let n = 0; n < 10; n++) {
        const last = rounds.slice(-3).reverse(), past = last.flatMap((r) => r.said), t = pickTonight(person, last.map((r) => r.tonight), (n * 0.41) % 1), name = PEOPLE[person].names[(n * 3) % PEOPLE[person].names.length]!;
        const lines: Line[] = [{ who: "them", text: opener(person, paper, `round${n}`, [], t, [...past, ...rounds.map((r) => r.said[0]!)]), mood: "warm" }], clues: string[] = [], clueLines: string[] = [];
        let suspicion = 0;
        for (const said of [...ASKS, WAYS[t.id]![0]!]) {
          const got = await answer({ person, name, lines: [...lines], said, suspicion, smalltalk: [], worn: [], clues: [...clues], tonight: t.id, past, paper }, broken);
          suspicion = Math.min(2, got.suspicion);
          if (got.clue) { clues.push(got.clue); clueLines.push(got.text); }
          lines.push({ who: "you", text: said }, { who: "them", text: got.text, mood: got.mood });
        }
        const heard = past.join("\n");
        const about = `${person} round ${n}`;
        for (const x of sentences(lines[0]!.text)) if (x !== paper) expect(heard.includes(x), `${about}, opening: ${x}`).toBe(false);
        for (const l of clueLines) expect(past.includes(l), `${about}, clue: ${l}`).toBe(false);
        for (const hint of [...Object.values(FEELS_LEFT_OUT[person]).flat(), ...WHY_CHAT]) if (lines.some((l) => l.text.includes(hint))) expect(heard.includes(hint), `${about}, hint: ${hint}`).toBe(false);
        rounds.push({ tonight: t.id, said: lines.filter((l) => l.who === "them").map((l) => l.text), clues });
      }
      expect(new Set(rounds.map((r) => r.said[0])).size).toBe(10);
    }
  });
  it("doesn't offer the AI an odd detail they've had lately, or let it say the same thing", async () => {
    const past = ["I've named my hedge. It's meant to be a swan.", "The shed's got a doorbell.", "I drew a cone on the gnome's ladder."], users: string[] = [];
    const got = await answer({ person: "neighbour", name: "Keith", lines: [], said: "How's your evening?", suspicion: 0, smalltalk: [], worn: [], past }, async (_, user) => { users.push(user); return JSON.stringify({ kind: "chat", text: "The shed's got a doorbell.", other: "I had soup, and it was very good soup." }); });
    expect(got.text).toContain("soup");
    expect(/one odd detail you can use is: (.*?)\./.exec(users[0]!)![1]).not.toMatch(/hedge|shed|cone|gnome|ladder/);
  });
});

describe("what a name sounds like", () => {
  it("only says so when you'd hear it", () => {
    for (const [person, name] of [["neighbour", "Stavros"], ["neighbour", "Desmond"], ["gym", "Marcus"], ["gym", "Callum"], ["gym", "Diego"], ["boss", "Beatrice"]] as const) expect(factOf("rhyme", name, person)).toBeNull();
    for (const person of ORDER) for (const word of Object.values(PEOPLE[person].sounds)) if (word) expect(word).not.toMatch(/albatross|diamond|circus|album|lego|mattress/i);
  });
  it("still has everybody's name", () => { for (const person of ORDER) expect(PEOPLE[person].names.length).toBeGreaterThanOrEqual(14); });
});

it("every one has a way to ask and a way to chat in these tests", () => { for (const t of TONIGHT) { expect(byId(t.id)).toBe(t); expect(WAYS[t.id]).toBeTruthy(); expect(CHAT[t.id]).toBeTruthy(); } });
