"use strict";

const { defineConfig, devices, chromium } = require("@playwright/test");

const PORT = 4319;
const CI = !!process.env.CI;

module.exports = defineConfig({
  testDir: "e2e",
  testMatch: "**/*.spec.js",
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
  },
  webServer: {
    command: "node server.js",
    url: `http://localhost:${PORT}/healthz`,
    reuseExistingServer: !CI,
    env: {
      PORT: String(PORT),
      CHROME_PATH: process.env.CHROME_PATH || chromium.executablePath(),
    },
  },
});
