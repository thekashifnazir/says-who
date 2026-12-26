import { TITLE } from "../shared/title.ts";
import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";

/**
 * The link you send. Chat apps don't run the site, so this small page gives them
 * the words for the preview, then passes real people straight on to it.
 */
const http = httpRouter();
/** How it went, in one picture. They're in public/share, and none of them says who. */
const PICTURES = { right: "He's thrilled: you got his name right.", wrong: "Green gunge. That wasn't his name.", caught: "Rumbled! He's worked it out.", silent: "An awkward silence, and your partner waiting to be introduced." };
const safe = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const HEADERS = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
/** Everything in it has to be safe already. */
const page = ({ title, text, to, picture, alt }: { title: string; text: string; to: string; picture: string; alt: string }) =>
  `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title>` +
  `<meta name="robots" content="noindex"><meta name="description" content="${text}"><meta property="og:type" content="website"><meta property="og:site_name" content="${TITLE}">` +
  `<meta property="og:title" content="${title}"><meta property="og:description" content="${text}"><meta property="og:image" content="${picture}">` +
  `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${alt}">` +
  `<meta name="twitter:card" content="summary_large_image"><meta http-equiv="refresh" content="0;url=${to}"></head><body style="background:#2742a6"><a style="color:#fff" href="${to}">Open the door</a></body></html>`;

http.route({
  pathPrefix: "/door/",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const url = new URL(request.url), code = /\/door\/([a-z]{8})\/?$/i.exec(url.pathname)?.[1]?.toUpperCase();
    const about = await ctx.runQuery(internal.games.preview, { code: code ?? "" });
    // A card's link is for somebody who's never played, so it goes to the front door, not to a stranger's results.
    const to = `${url.origin}/${code && !(about.how && url.searchParams.has("card")) ? `d/${code}` : ""}`, picture = about.how ? `share/${about.how}.jpg` : "door.jpg", alt = safe(about.how ? PICTURES[about.how] : "A cartoon front door, with somebody waiting behind it."), title = safe(about.title), text = safe(about.text);
    return new Response(page({ title, text, to, picture: `${url.origin}/${picture}`, alt }), { headers: HEADERS });
  }),
});

/** The same for somebody made up, sent round to a friend. */
http.route({
  pathPrefix: "/who/",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const url = new URL(request.url), code = /\/who\/([a-z]{8}|[1-9])\/?$/i.exec(url.pathname)?.[1]?.toUpperCase() ?? "", them = await ctx.runQuery(internal.guests.invited, { code });
    const to = `${url.origin}/${them ? `who/${code}` : "who"}`, title = safe(them ? `${them.title}’s at your door` : TITLE), text = safe(them ? `${them.line} You’ve forgotten their name. Get it out of them without asking.` : "Who have you forgotten?");
    return new Response(page({ title, text, to, picture: `${url.origin}/door.jpg`, alt: "A cartoon front door, with somebody waiting behind it." }), { headers: HEADERS });
  }),
});

export default http;
