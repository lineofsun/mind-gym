import { defineConfig } from "@playwright/test";
import path from "node:path";
import shared from "../../playwright.config.ts";

const baseURL = "http://127.0.0.1:3115";

export default defineConfig({
  ...shared,
  testDir: ".",
  testMatch: "t05-console.spec.ts",
  use: { ...shared.use, baseURL },
  webServer: {
    command: "pnpm dev --hostname 127.0.0.1 --port 3115",
    cwd: path.resolve(__dirname, "../.."),
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { NEXT_TELEMETRY_DISABLED: "1" },
  },
});
