import { defineConfig } from "vitest/config";
export default defineConfig({ define: { __PICS__: JSON.stringify("test") }, test: { environment: "edge-runtime", server: { deps: { inline: ["convex-test"] } } } });
