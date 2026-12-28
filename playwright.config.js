import { defineConfig } from "@playwright/test";

const PORT = 8123;

export default defineConfig({
  testDir: "test/e2e",
  fullyParallel: true,
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.CI ? undefined : "chrome",
    trace: "retain-on-failure",
    launchOptions: {
      args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
    },
  },
  webServer: {
    command: "node server/server.js",
    url: `http://localhost:${PORT}`,
    env: { PORT: String(PORT) },
  },
});
