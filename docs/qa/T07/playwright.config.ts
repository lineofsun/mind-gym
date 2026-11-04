import { createRequire } from "node:module";
import { resolve } from "node:path";
const { defineConfig } = createRequire(resolve(__dirname, "../../../web/package.json"))("@playwright/test");
export default defineConfig({
  testDir: resolve(__dirname, "../../../web/tests/e2e"),
  testMatch: "npc-*.spec.ts",
  workers: 1, fullyParallel: false, retries: 0, timeout: 120_000,
  reporter: [["list"], ["json", { outputFile: resolve(__dirname, "browser-results.json") }]],
  outputDir: resolve(__dirname, "test-results"),
  use: { baseURL: "http://localhost:3407", viewport: { width: 1440, height: 900 },
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
    trace: "retain-on-failure", screenshot: "only-on-failure" },
});
