import fs from "node:fs";
import process from "node:process";
import { defineConfig } from "@playwright/test";

const systemChrome = "/usr/bin/google-chrome";
const executablePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
  (fs.existsSync(systemChrome) ? systemChrome : undefined);

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  webServer: {
    command: "npm run preview -- --port 4173 --host 127.0.0.1",
    port: 4173,
    reuseExistingServer: true,
    timeout: 30_000,
  },
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://127.0.0.1:4173",
    headless: true,
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
});
