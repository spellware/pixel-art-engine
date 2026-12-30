import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  expect: {
    timeout: 5000,
  },
  forbidOnly: Boolean(process.env["CI"]),
  fullyParallel: true,
  reporter: [ [ "list" ] ],
  retries: process.env["CI"] ? 1 : 0,
  testDir: "./e2e",
  use: {
    ...devices["Desktop Chrome"],
    launchOptions: {
      args: [ "--no-sandbox" ],
      executablePath: process.env["CHROMIUM_PATH"] || undefined,
    },
    locale: "en-GB",
    timezoneId: "UTC",
    viewport: {
      height: 900,
      width:  1280,
    },
  },
  workers: process.env["CI"] ? 2 : 3,
});
