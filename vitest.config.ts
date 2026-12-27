import { defineConfig } from "vitest/config";
export default defineConfig({ define: { __PICS__: JSON.stringify("test") }, test: { testTimeout: 60_000, /* GitHub's machines are several times slower */ environment: "edge-runtime", server: { deps: { inline: ["convex-test"] } } } });
