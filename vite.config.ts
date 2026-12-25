import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { TITLE } from "./shared/title.ts";
import { css, LOOKS, pick } from "./src/theme.ts";

const look = pick(process.env.VITE_LOOK);

/** Links that need the real web address. Set SITE_URL when building for the live site; without it they're left out. */
function site(): Plugin {
  const url = process.env.SITE_URL?.replace(/\/$/, "");
  return {
    name: "site-address",
    transformIndexHtml: (html) => html.replaceAll("%TITLE%", TITLE).replaceAll("%PANEL%", LOOKS[look].page.panel).replace("<!--COLOURS-->", `<style>${css(look)}</style>`).replace("<!--SITE-->", url
      ? `<link rel="canonical" href="${url}/" /><meta property="og:url" content="${url}/" /><meta property="og:image" content="${url}/door.jpg" /><meta property="og:image:alt" content="A front door. Somebody’s knocking, and you’ve forgotten his name." />`
      : ""),
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "robots.txt", source: `User-agent: *\nDisallow: /d/\n${url ? `Sitemap: ${url}/sitemap.xml\n` : ""}` });
      if (url) this.emitFile({ type: "asset", fileName: "sitemap.xml", source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}/</loc></url><url><loc>${url}/how</loc></url></urlset>\n` });
    },
  };
}

/** The two fonts the front page is set in, asked for straight away. The styles go after the door that's drawn in the page, so it shows without waiting for them. */
function firstPaint(): Plugin {
  let styles = "";
  return {
    name: "first-paint",
    enforce: "post",
    transformIndexHtml: { order: "post", handler: (html, { bundle }) => html.replace("<!--FONTS-->", Object.keys(bundle ?? {})
      .filter((f) => /(bagel-fat-one-latin-400|bricolage-grotesque-latin-wght)-normal.*\.woff2$/.test(f))
      .map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/${f}" />`).join(""))
      .replace(/\s*<link rel="stylesheet"[^>]*>/, (link) => { styles = link.trim(); return ""; })
      .replace("<noscript>", () => `${styles}<noscript>`) },
  };
}

export default defineConfig({ plugins: [react(), site(), firstPaint()] });
