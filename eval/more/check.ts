// Reopens every proof page and every survey source, and checks both against cards-more.json.
// Usage, from the repo root: node eval/more/check.ts   (needs curl and pdftotext)
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { canBeProof, domainOf, findOnPage } from "../../shared/proof.ts";
import { CARDS } from "../../shared/cards.ts";
import { DEMO } from "../../shared/demo.ts";
import { DEBATES } from "../../shared/debates.ts";

const here = import.meta.dirname;
type C = Omit<(typeof CARDS)[number], "internetMs"> & { internetMs: null };
const cards: C[] = JSON.parse(readFileSync(join(here, "cards-more.json"), "utf8"));

/** What the survey source has to say, in its own words, for the figure to stand. */
const SAYS: Record<string, { all: RegExp[]; adds?: number[] }> = {
  sprouts: { all: [/More than three quarters \(77%\) refer to the fabled green balls as .Brussel sprouts./, /final 5% saying they .don.t know./] },
  mcvities: { all: [/26% chose the option with the apostrophe . the correct option . while 72% chose the option without/, /polled 1,000 British adults online on 26 September 2023/] },
  memory: { all: [/63\.0% agreed that .human memory works like a video camera/, /sample size of 1500 people/, /June 2009/] },
  bears: { all: [/The Berenstein Bears[ .]*61%/, /The Berenstain Bears[ .]*20%/, /Sample 1000 U\.S\. Adult/] },
  mozart: { all: [/Listening to classical music increases children's reasoning ability \| FALSE \| 59/, /General public \(N = 3,045\)/] },
  barefoot: { all: [/(shoes|barefoot)[^%]{0,120}As many as 52% of the respondents thought this to be true\. This is, however, not illegal/i, /2,000 UK motorists/] },
  george: { all: [/It has a tail[ .]*43%/, /It does not have a tail[ .]*26%/] },
  cats: { all: [/42% of cat parents incorrectly believe that their feline friends can see in complete darkness/, /2,000 dog and cat owners/] },
  celery: { all: [/Eating celery burns more calories than it contains Do you think.{0,400}?Definitely true 11%.{0,80}?Probably true 30%.{0,400}?Unweighted N \(1,074\)/], adds: [11, 30] },
  booze: { all: [/Drinking alcohol warms you up Do you think.{0,400}?Definitely true 13%.{0,80}?Probably true 28%.{0,400}?Unweighted N \(1,123\)/], adds: [13, 28] },
  crisps: { all: [/They have always been green 39 /, /They were once blue, but were changed to green 38 /, /Sample Size: 2240/] },
  northpole: { all: [/Northpole.{0,90}n=1570\).{0,80}\(1,38%\)Icemorethanamilethick,overland\(0,38%\)/] },
  carlight: { all: [/interior lights turned on Even though 37% of the participants thought so, this is not illegal/, /2,000 UK motorists/] },
  genie: { all: [/Shazam[ .]*36%/, /Kazaam[ .]*24%/] },
  sunearth: { all: [/The Sun goes around the Earth \(F\) 29% 66% 4%/, /EU25 24895 /] },
  dogs: { all: [/almost three in 10 \(28%\) dog owners incorrectly assume dogs see all the colours humans see/, /with 1,000 dog owners\. August 2025/] },
  unionjack: { all: [/Union Jack 49 .{0,160}?Union Flag 27 .{0,160}?Both are correct 16 /, /Sample Size: 1654/] },
  laser: { all: [/A quarter of respondents \(26%\)/, /Lasers work by focusing sound waves/, /26,827 respondents/] },
  starsigns: { all: [/73 Astrology \(correct\).{0,80}?22 Astronomy/, /N=3,278/] },
  coin: { all: [/21\.1% of the respondents overestimate the probability for tails/, /1,012 observations/, /June and July 2005/] },
};

const dir = mkdtempSync(join(tmpdir(), "more-"));
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130 Safari/537.36";
const cache = new Map<string, { text: string; pdf: boolean }>();
function open(url: string) {
  const had = cache.get(url);
  if (had) return had;
  const file = join(dir, `${cache.size}`);
  execFileSync("curl", ["-sfL", "-m", "90", "--retry", "2", "-A", UA, "-o", file, url]);
  const raw = readFileSync(file);
  const pdf = raw.subarray(0, 5).toString() === "%PDF-";
  const text = pdf
    ? execFileSync("pdftotext", ["-layout", file, "-"], { maxBuffer: 1e9, stdio: ["ignore", "pipe", "ignore"] }).toString()
    : toText(raw.toString("utf8"));
  const got = { text, pdf };
  cache.set(url, got);
  return got;
}
const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—", hellip: "…" };
function toText(html: string): string {
  return html
    .replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/\s+/g, " ")
    .replace(/<\/t[dh]>/gi, " | ")
    .replace(/<\/?(p|div|li|h\d|tr|br|table|section|ul|ol)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => NAMED[n] ?? m);
}

const out: string[] = [];
const say = (s: string) => { out.push(s); console.log(s); };
const taken = new Set([...CARDS, DEMO, ...DEBATES].map((c) => c.question.toLowerCase()));
const ids = new Set(CARDS.map((c) => c.id));
let bad = 0;
for (const c of cards) {
  const wrong: string[] = [];
  try {
    if (ids.has(c.id) || taken.has(c.question.toLowerCase())) wrong.push("id or question already used");
    ids.add(c.id);
    if (!canBeProof(c.proof.url)) wrong.push("canBeProof says no");
    if (domainOf(c.proof.url) !== c.proof.site) wrong.push("site doesn't match the link");
    const page = open(c.proof.url);
    if (page.pdf) wrong.push("proof is a PDF");
    const hit = findOnPage(c.proof.quote, page.text);
    if (!hit.ok) wrong.push(`quote ${hit.reason}`);
    else if (hit.quote !== c.proof.quote) wrong.push(`quote isn't the whole sentence: ${hit.quote}`);
  } catch (e) { wrong.push(`proof page: ${String(e).slice(0, 150)}`); }
  try {
    const flat = open(c.survey.url).text.replace(/\s+/g, " ");
    // The polar paper's PDF has stray spaces inside words, so it's compared with none.
    const text = c.id === "northpole" ? flat.replace(/ /g, "") : flat;
    const says = SAYS[c.id];
    if (!says) wrong.push("no survey check written");
    else {
      for (const r of says.all) if (!r.test(text)) wrong.push(`survey doesn't say ${r}`);
      if (says.adds && says.adds.reduce((x, y) => x + y) !== c.survey.wrong) wrong.push("survey parts don't add up");
      if (!says.adds && !says.all.some((r) => r.source.replace(/\\/g, "").includes(String(c.survey.wrong)))) wrong.push("figure isn't in the survey check");
    }
  } catch (e) { wrong.push(`survey: ${String(e).slice(0, 150)}`); }
  if (wrong.length) bad++;
  say(`${wrong.length ? "FAIL" : "ok  "} ${c.id}: ${c.survey.wrong}% wrong | ${wrong.length ? wrong.join(" | ") : c.proof.quote}`);
}
say(`${cards.length - bad} of ${cards.length} pass. Right answer is a: ${cards.filter((c) => c.right === "a").length}, b: ${cards.filter((c) => c.right === "b").length}.`);
say(`Checked ${new Date().toISOString()}`);
writeFileSync(join(here, "check-output.txt"), out.join("\n") + "\n");
process.exitCode = bad ? 1 : 0;
