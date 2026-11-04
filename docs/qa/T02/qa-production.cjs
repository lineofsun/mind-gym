const fs = require("node:fs");
const path = require("node:path");
const { chromium, devices } = require(path.resolve(__dirname, "../../../web/node_modules/@playwright/test"));
const report = { at: new Date().toISOString(), errors: [], warnings: [] };
(async () => {
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ ...devices["Pixel 7"], viewport: { width: 375, height: 812 } });
    const page = await context.newPage();
    page.on("pageerror", error => report.errors.push(error.message));
    page.on("console", message => {
      if (message.type() === "error") report.errors.push(message.text());
      if (message.type() === "warning") report.warnings.push(message.text());
    });
    await page.goto("http://127.0.0.1:3210/?world-preview=1", { waitUntil: "domcontentloaded" });
    await page.locator('[data-world-ready="true"]').waitFor({ timeout: 60000 });
    await page.getByRole("button", { name: "입장하기", exact: true }).tap();
    await page.getByText("어서 오세요. 바닥을 눌러 걸어 보세요.", { exact: true }).waitFor();
    report.debugObjectPresent = await page.evaluate(() => "__MIND_GYM__" in window);
    report.fpsOverlayCount = await page.getByTestId("world-fps").count();
    report.view = await page.getByTestId("mind-gym-world").getAttribute("data-world-view");
    if (report.debugObjectPresent || report.fpsOverlayCount || report.view !== "first") throw new Error("프로덕션 상태 계약 위반");
    await page.screenshot({ path: path.join(__dirname, "production-mobile.png") });
    await context.close();
    const desktop = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const fly = await desktop.newPage();
    fly.on("pageerror", error => report.errors.push(error.message));
    await fly.goto("http://127.0.0.1:3210/?world-preview=1", { waitUntil: "domcontentloaded" });
    await fly.locator('[data-world-ready="true"]').waitFor({ timeout: 60000 });
    await fly.getByRole("button", { name: "설정", exact: true }).click();
    await fly.getByLabel("화면 품질").selectOption("low");
    await fly.getByRole("button", { name: "설정", exact: true }).click();
    const framesDir = path.join(__dirname, "frames");
    fs.mkdirSync(framesDir, { recursive: true });
    await fly.screenshot({ path: path.join(framesDir, "fly-00.png") });
    await fly.getByRole("button", { name: "입장하기", exact: true }).click();
    for (let i = 1; i < 16; i++) {
      await fly.screenshot({ path: path.join(framesDir, `fly-${String(i).padStart(2, "0")}.png`) });
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    await fly.getByText("어서 오세요. 바닥을 눌러 걸어 보세요.", { exact: true }).waitFor();
    report.flyinCapture = { sourceFrames: 16, viewport: [1280, 720], quality: "low", build: "production" };
    await desktop.close();
  } catch (error) {
    report.errors.push(String(error.stack ?? error));
  } finally {
    if (report.errors.length) process.exitCode = 1;
    fs.writeFileSync(path.join(__dirname, "production-report.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    await browser?.close();
  }
})();
