import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

const baseURL = "http://localhost:3512";
export default defineConfig({
  ...base,
  testMatch: /t12-gameview\.spec\.ts$/,
  outputDir: "../docs/qa/T12/test-results",
  reporter: [
    ["list"],
    ["json", { outputFile: "../docs/qa/T12/e2e-results.json" }],
  ],
  use: {
    ...base.use,
    baseURL,
    actionTimeout: 15_000,
    navigationTimeout: 60_000,
  },
  projects: base.projects?.map((project) => ({
    ...project,
    use: { ...project.use, deviceScaleFactor: 1 },
  })),
  webServer: {
    command: "pnpm dev --hostname 127.0.0.1 --port 3512",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_API_MODE: "mock" },
  },
});
