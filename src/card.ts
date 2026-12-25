/** The picture you post back in the chat. Drawn in the browser, so nothing's uploaded. */
export type Card = { question: string; ruling: string; side: "a" | "b" | null; quote: string; site: string; forfeit: string };

const INK = "#14213d", W = 1080, H = 1350;
const READ = '"Bricolage Grotesque Variable", system-ui, sans-serif', SERIF = '"Source Serif 4 Variable", Georgia, serif', SHOUT = '"Bagel Fat One", system-ui, sans-serif';

function wrap(c: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
  }
  return line ? [...lines, line] : lines;
}

/** The biggest size that still fits, so a short line shouts and a long one is all there. */
function fit(c: CanvasRenderingContext2D, text: string, font: (px: number) => string, width: number, height: number, from: number, to: number) {
  for (let px = from; ; px -= 2) {
    c.font = font(px);
    const lines = wrap(c, text, width);
    if (px <= to || (lines.length * px * 1.28 <= height && lines.every((l) => c.measureText(l).width <= width))) return { px, lines };
  }
}

export async function drawCard(card: Card): Promise<File | null> {
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d");
  if (!c) return null;
  await Promise.all([`800 40px ${READ}`, `500 40px ${SERIF}`, `400 40px ${SHOUT}`].map((f) => document.fonts.load(f).catch(() => null)));
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string, shadow = 14) => {
    c.fillStyle = INK; c.beginPath(); c.roundRect(x + shadow, y + shadow, w, h, r); c.fill();
    c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
    c.lineWidth = 8; c.strokeStyle = INK; c.stroke();
  };
  c.fillStyle = "#2742a6"; c.fillRect(0, 0, W, H);
  c.textBaseline = "top";
  c.fillStyle = "#fff"; c.font = `400 44px ${SHOUT}`; c.fillText("Says Who?", 70, 62);
  const q = fit(c, card.question, (px) => `700 ${px}px ${READ}`, W - 140, 170, 58, 34);
  q.lines.forEach((l, i) => c.fillText(l, 70, 142 + i * q.px * 1.2));

  const top = 350, tall = 530;
  box(70, top, W - 154, tall, 12, "#fff");
  const line = fit(c, card.quote, (px) => `500 ${px}px ${SERIF}`, W - 270, tall - 150, 72, 30);
  const step = line.px * 1.34;
  line.lines.forEach((l, i) => {
    const y = top + 48 + i * step;
    c.fillStyle = "#ffe04a"; c.fillRect(110, y - 4, c.measureText(l).width + 16, line.px * 1.22);
    c.fillStyle = INK; c.fillText(l, 118, y);
  });
  c.font = `700 32px ${READ}`; c.fillStyle = "#2742a6"; c.fillText(card.site, 118, top + tall - 68);

  const r = fit(c, card.ruling, (px) => `800 ${px}px ${READ}`, W - 230, 150, 76, 40);
  const rw = Math.max(...r.lines.map((l) => c.measureText(l).width)) + 72, rh = r.lines.length * r.px * 1.16 + 44;
  box(70, 936, rw, rh, 26, card.side === "a" ? "#ff6f57" : card.side === "b" ? "#83cdff" : "#fff", 10);
  c.fillStyle = INK; r.lines.forEach((l, i) => c.fillText(l, 106, 936 + 26 + i * r.px * 1.16));
  if (card.forfeit) {
    c.fillStyle = "#fff";
    const f = fit(c, card.forfeit, (px) => `600 ${px}px ${READ}`, W - 140, 110, 42, 28);
    f.lines.forEach((l, i) => c.fillText(l, 70, 936 + rh + 40 + i * f.px * 1.2));
  }
  c.font = `600 28px ${READ}`; c.fillStyle = "#ffffffcc"; c.fillText("Word for word on the page. Checked by code, not just an AI.", 70, H - 74);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  return blob && new File([blob], "says-who.png", { type: "image/png" });
}
