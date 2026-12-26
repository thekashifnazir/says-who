import { defineConfig } from "@revyl/verify";

/** The phones Revyl opens for us. The game's a website, so we only need the browser that's already on them. */
export default defineConfig({
  targets: {
    iphone: { platform: "ios", app: { bundleId: "com.apple.mobilesafari" }, idleTimeoutSeconds: 300 },
    android: { platform: "android", app: { bundleId: "com.android.chrome" }, idleTimeoutSeconds: 300 },
  },
  stepTimeout: 90_000,
});
