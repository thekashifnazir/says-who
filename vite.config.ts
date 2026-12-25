import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { TITLE } from "./shared/title.ts";

/** Links that need the real web address. Set SITE_URL when building for the live site; without it they're left out. */
function site(): Plugin {
  const url = process.env.SITE_URL?.replace(/\/$/, "");
  return {
    name: "site-address",
    transformIndexHtml: (html) => html.replaceAll("%TITLE%", TITLE).replace("<!--SITE-->", url
      ? `<link rel="canonical" href="${url}/" /><meta property="og:url" content="${url}/" /><meta property="og:image" content="${url}/door.jpg" /><meta property="og:image:alt" content="A front door. Somebody’s knocking, and you’ve forgotten his name." />`
      : ""),
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "robots.txt", source: `User-agent: *\nDisallow: /d/\n${url ? `Sitemap: ${url}/sitemap.xml\n` : ""}` });
      if (url) this.emitFile({ type: "asset", fileName: "sitemap.xml", source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}/</loc></url><url><loc>${url}/how</loc></url></urlset>\n` });
    },
  };
}

export default defineConfig({ plugins: [react(), site()] });
