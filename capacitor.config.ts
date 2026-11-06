import type { CapacitorConfig } from "@capacitor/cli";

// Wraps the built site (dist/) into a native Android app. See README → "Android app".
const config: CapacitorConfig = {
  appId: "app.kiroku.notebook",
  appName: "Kiroku",
  webDir: "dist",
  backgroundColor: "#f7f4ee",
};

export default config;
