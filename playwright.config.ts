import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  timeout: 20_000,
  use: { baseURL: "http://localhost:5174" },
  webServer: { command: "npm run dev -- --port 5174 --strictPort --bypass-lock", port: 5174, reuseExistingServer: true },
  projects: [
    { name: "phone", use: { ...devices["iPhone 13"], defaultBrowserType: "chromium", browserName: "chromium" } },
    { name: "iphone", use: { ...devices["iPhone 13"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
});
