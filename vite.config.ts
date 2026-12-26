import react from "@vitejs/plugin-react";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { build, defineConfig, type Plugin } from "vite";
import { TITLE } from "./shared/title.ts";
import { FRONTS } from "./src/studio/layout.ts";
import { COLOURS, css } from "./src/theme.ts";

const here = import.meta.dirname;

/** Links that need the real web address. Set SITE_URL when building for the live site; without it they're left out. */
function site(): Plugin {
  const url = process.env.SITE_URL?.replace(/\/$/, "");
  return {
    name: "site-address",
    transformIndexHtml: (html) => html.replaceAll("%TITLE%", TITLE).replaceAll("%PICS%", stamp).replaceAll("%PANEL%", COLOURS.neighbour.page.panel).replace("<!--COLOURS-->", `<style>${css()}</style>`).replace("<!--SITE-->", url
      ? `<link rel="canonical" href="${url}/" /><meta property="og:url" content="${url}/" /><meta property="og:image" content="${url}/door.jpg?v=${stamp}" /><meta property="og:image:alt" content="A front door. Somebody’s knocking, and you’ve forgotten his name." />`
      : ""),
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "robots.txt", source: `User-agent: *\nDisallow: /d/\n${url ? `Sitemap: ${url}/sitemap.xml\n` : ""}` });
      if (url) this.emitFile({ type: "asset", fileName: "sitemap.xml", source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}/</loc></url><url><loc>${url}/how</loc></url><url><loc>${url}/learn</loc></url></urlset>\n` });
    },
  };
}

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : f.name.startsWith(".") ? [] : [`${dir}/${f.name}`])).sort();
/** Changes whenever anything in public/ does. See src/pic.ts. */
const stamp = files(`${here}/public`).reduce((h, f) => h.update(f.slice(here.length)).update(readFileSync(f)), createHash("sha256")).digest("hex").slice(0, 8);
const chat = JSON.parse(readFileSync(`${here}/eval/results/chat.json`, "utf8")) as { sense?: boolean }[];
const define = { __PICS__: JSON.stringify(stamp), __CHAT__: JSON.stringify({ sense: chat.filter((c) => c.sense).length, of: chat.length }) };

/**
 * Everything the front page needs to look right travels inside index.html: the styles, the few letters it's set in, a tiny
 * blurred picture of the door for each shape of screen, and first.ts. So the first thing anybody sees is the page itself.
 */
function firstPaint(): Plugin {
  const inline = (file: string, type: string) => `url(data:${type};base64,${readFileSync(`${here}/${file}`).toString("base64")})`;
  const face = (name: string, file: string, weight: number) => `@font-face{font-family:"${name}";font-weight:${weight};src:${inline(`src/fonts/${file}.woff2`, "font/woff2")} format("woff2")}`;
  return {
    name: "first-paint",
    enforce: "post",
    transformIndexHtml: { order: "post", handler: async (html, { bundle }) => {
      const made = await build({ configFile: false, logLevel: "silent", define, build: { write: false, lib: { entry: `${here}/src/first.ts`, formats: ["iife"], name: "first" } } });
      const script = [made].flat().flatMap((m) => ("output" in m ? m.output : [])).find((o) => o.type === "chunk")!.code;
      const tiny = FRONTS.map((n) => `--front-neighbour-${n}:${inline(`src/fronts/neighbour-${n}.webp`, "image/webp")}`).concat(["neighbour", "gym", "boss", "made"].map((who) => `--face-${who}:${inline(`src/fronts/face-${who}.webp`, "image/webp")}`)).join(";");
      html = html.replace("<!--FIRST-->", () => `<style>${face("Bagel First", "bagel-first", 400)}${face("Bricolage First", "bricolage-first", 700)}:root{${tiny}}</style>`).replace("<!--SCRIPT-->", () => `<script>${script.trim()}</script>`);
      return html.replace(/<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/, (link, file: string) => {
        const css = bundle?.[file];
        return css?.type === "asset" ? `<style>${String(css.source).trim()}</style>` : link;
      });
    } },
  };
}

export default defineConfig({ define, plugins: [react(), site(), firstPaint()] });
