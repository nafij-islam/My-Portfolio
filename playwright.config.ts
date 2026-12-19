import fs from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const WIN_CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const localExecutablePath =
  process.platform === "win32" && fs.existsSync(WIN_CHROME_PATH)
    ? WIN_CHROME_PATH
    : undefined;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: {
    timeout: 8_000,
  },
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3015",
    trace: "on-first-retry",
    launchOptions: localExecutablePath
      ? {
          executablePath: localExecutablePath,
          headless: true,
        }
      : undefined,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npx next start -p 3015 -H 127.0.0.1",
    url: "http://127.0.0.1:3015",
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
