import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const require = createRequire(new URL("../../../web/package.json", import.meta.url));
const { defineConfig, devices } = require("@playwright/test");
const root = fileURLToPath(new URL("../../../web/", import.meta.url));
const sharedURL = process.env.POSING_BASE_URL;
export default defineConfig({
  testDir: `${root}/tests/e2e`, testMatch: "posing-*.spec.ts", fullyParallel: false, workers: 1,
  timeout: 120_000, expect: { timeout: 30_000 },
  outputDir: fileURLToPath(new URL("./posing-test-results", import.meta.url)),
  reporter: [["list"]],
  use: { baseURL: sharedURL || "http://localhost:3452", trace: "retain-on-failure", screenshot: "only-on-failure", launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } },
  projects: [
    { name: "posing-desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "posing-mobile", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } } },
  ],
  webServer: sharedURL ? undefined : { command: "pnpm dev --hostname localhost --port 3452", cwd: root, url: "http://localhost:3452/dev/npc", reuseExistingServer: false, timeout: 180_000, env: { NEXT_TELEMETRY_DISABLED: "1" } },
});
