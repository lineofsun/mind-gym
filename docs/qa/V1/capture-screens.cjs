/**
 * V1 시각 회귀 캡처 — 375·768·1024·1440px 주요 화면 PNG (docs/qa/V1/screens/).
 * 사용: node docs/qa/V1/capture-screens.cjs --url http://127.0.0.1:3311 [--widths 375,768,1024,1440]
 * 화면: landing(/), world-dollhouse(/dev/smoke?world-preview=1), world-first(입장 후 1인칭),
 *       sim-demo(/dev/sim 시연), sim-experience(체험 모드 1단계)
 * headless Chromium + SwiftShader(소프트웨어 렌더러)로 캡처하므로 성능 자료가 아니다.
 */
const path = require("node:path");
const fs = require("node:fs");
// pnpm은 playwright를 호이스팅하지 않으므로 @playwright/test(브라우저 API 재수출)를 web/node_modules에서 해석한다.
const { chromium } = require(require.resolve("@playwright/test", { paths: [path.join(__dirname, "../../../web")] }));

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  const next = process.argv[i + 1];
  return i >= 0 && next && !next.startsWith("--") ? next : fallback;
};
const url = arg("url", "http://127.0.0.1:3311");
const widths = arg("widths", "375,768,1024,1440").split(",").map(Number);
const outDir = path.join(__dirname, "screens");
fs.mkdirSync(outDir, { recursive: true });

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const manifest = [];
  for (const width of widths) {
    const height = width <= 480 ? 812 : width <= 1024 ? 1024 : 900;
    const mobile = width <= 480;
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      isMobile: mobile,
      hasTouch: mobile,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const shot = async (name) => {
      const file = path.join(outDir, `${name}-${width}.png`);
      await page.screenshot({ path: file });
      manifest.push({ name, width, height, file: path.relative(path.join(__dirname, ".."), file).split(path.sep).join("/") });
      console.log("saved", file);
    };
    try {
      await page.goto(`${url}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(1500);
      await shot("landing");

      await page.goto(`${url}/dev/smoke?world-preview=1`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => window.__MIND_GYM__ && window.__MIND_GYM__.snapshot().ready === true, null, {
        timeout: 120000,
        polling: 200,
      });
      await page.waitForTimeout(1000);
      await shot("world-dollhouse");
      await page.getByRole("button", { name: "입장하기", exact: true }).click();
      await page.waitForFunction(
        () => {
          const s = window.__MIND_GYM__.snapshot();
          return s.view === "first" && !s.flying;
        },
        null,
        { timeout: 60000 },
      );
      await page.waitForTimeout(800);
      await shot("world-first");

      await page.goto(`${url}/dev/sim`, { waitUntil: "networkidle" });
      await page.locator("canvas[data-rig-ready]").first().waitFor({ timeout: 60000 });
      await page.waitForTimeout(1200);
      await shot("sim-demo");
      await page.getByTestId("mode-experience").click();
      await page.waitForTimeout(1200);
      await shot("sim-experience");
    } catch (error) {
      console.error(`width ${width}:`, error.message);
      manifest.push({ width, error: error.message });
    }
    manifest.push({ width, pageErrors: errors });
    await context.close();
  }
  fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
