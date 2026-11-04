import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const require = createRequire(new URL("../../../web/package.json", import.meta.url));
const { chromium } = require("@playwright/test");
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const diagnostics = { url: "http://localhost:3407/dev/npc", ready: false, errors: [], consoleErrors: [] };
page.on("pageerror", error => diagnostics.errors.push(error.message));
page.on("console", message => { if (message.type() === "error") diagnostics.consoleErrors.push(message.text()); });
try {
  await page.goto(diagnostics.url, { timeout: 15000 });
  await page.waitForFunction(() => document.querySelector('[data-testid="mind-gym-world"]')?.getAttribute("data-world-ready") === "true" && document.querySelector('[data-testid="npc-preview-ready"]')?.textContent?.includes("독립 검증 계정"), undefined, { timeout: 40000 });
  diagnostics.ready = true;
  diagnostics.world = await page.evaluate(() => window.__MIND_GYM__.snapshot());
  console.log("3407 ready: localhost 월드·NPC·검증 계정 초기화 완료");
} finally {
  await page.screenshot({ path: fileURLToPath(new URL("npc-boot.png", import.meta.url)) });
  writeFileSync(new URL("npc-boot.json", import.meta.url), JSON.stringify(diagnostics, null, 2));
  await browser.close();
}
