import { defineConfig } from "@playwright/test";

const PORT = 8123;

export default defineConfig({
  testDir: "test/e2e",
  fullyParallel: true,
  workers: 2, // each one encodes video, so more of them only slows the rest down
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    // On CI, "chromium" is the full browser. The default there is a cut-down
    // one that can't share a tab, so nothing gets recorded.
    channel: process.env.CI ? "chromium" : "chrome",
    trace: "retain-on-failure",
    permissions: ["microphone"],
    launchOptions: {
      args: ["--use-fake-device-for-media-stream", "--auto-accept-this-tab-capture"],
    },
  },
  webServer: {
    command: "node server/server.js",
    url: `http://localhost:${PORT}`,
    env: { PORT: String(PORT) },
  },
});
