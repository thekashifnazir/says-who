import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";

/**
 * The link you send. Chat apps don't run the site, so this small page gives them
 * the words for the preview, then passes real people straight on to it.
 */
const http = httpRouter();
const safe = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

http.route({
  pathPrefix: "/d/",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const url = new URL(request.url), code = /\/d\/([a-z]{8})\/?$/i.exec(url.pathname)?.[1]?.toUpperCase() ?? "";
    const about = code ? await ctx.runQuery(internal.dare.preview, { code }) : null;
    const to = `${url.origin}/${code ? `d/${code}` : ""}`;
    const title = safe(about?.title ?? "Says Who? Win the argument. With proof."), text = safe(about?.text ?? "Settle it by link. The exact line that proves who’s right.");
    return new Response(
      `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title>` +
      `<meta name="robots" content="noindex"><meta name="description" content="${text}"><meta property="og:type" content="website"><meta property="og:site_name" content="Says Who?">` +
      `<meta property="og:title" content="${title}"><meta property="og:description" content="${text}"><meta property="og:image" content="${url.origin}/sealed.jpg">` +
      `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="A line with most of its words blacked out. Raise, or back down?">` +
      `<meta name="twitter:card" content="summary_large_image"><meta http-equiv="refresh" content="0;url=${to}"></head><body style="background:#2742a6"><a style="color:#fff" href="${to}">Open it</a></body></html>`,
      { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } },
    );
  }),
});

export default http;
