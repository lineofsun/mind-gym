/**
 * V1 FPS 측정 — T02 월드(/dev/smoke?world-preview=1) 1인칭 시점에서 품질 티어별(low/medium/high) rAF 표본,
 * 선택적으로 T09 시뮬(/dev/sim 시연)도 측정한다. GPU 렌더러 문자열(WEBGL_debug_renderer_info)을 함께 기록한다.
 *
 * 사용: node docs/qa/V1/measure-fps.cjs --url http://127.0.0.1:3311 --out docs/qa/V1/fps-desktop-gpu.json
 *         [--headed] [--mobile] [--tiers low,medium,high] [--seconds 10] [--sim]
 *  --headed : 실제 GPU(헤디드 Chromium). 기본은 headless + SwiftShader(소프트웨어 렌더러)로 표시한다.
 *  --mobile : Pixel 7 에뮬레이션(375×812). 수치는 에뮬레이션이며 실제 휴대폰이 아니다.
 */
const path = require("node:path");
const fs = require("node:fs");
// pnpm은 playwright를 호이스팅하지 않으므로 @playwright/test(브라우저 API 재수출)를 web/node_modules에서 해석한다.
const { chromium, devices } = require(require.resolve("@playwright/test", { paths: [path.join(__dirname, "../../../web")] }));

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  const next = process.argv[i + 1];
  return i >= 0 && next && !next.startsWith("--") ? next : fallback;
};
const flag = (name) => process.argv.includes(`--${name}`);
const url = arg("url", "http://127.0.0.1:3311");
const out = arg("out", path.join(__dirname, "fps.json"));
const tiers = arg("tiers", "low,medium,high").split(",").map((s) => s.trim()).filter(Boolean);
const seconds = Number(arg("seconds", "10"));
const headed = flag("headed");
const mobile = flag("mobile");

const stats = (samples) => {
  const s = samples.filter((d) => Number.isFinite(d) && d > 0);
  const total = s.reduce((a, b) => a + b, 0);
  const sorted = [...s].sort((a, b) => a - b);
  const p = (q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] ?? 0;
  return {
    frames: s.length,
    seconds: +(total / 1000).toFixed(2),
    avgFps: total > 0 ? +(s.length / (total / 1000)).toFixed(2) : 0,
    p50ms: +p(0.5).toFixed(2),
    p95ms: +p(0.95).toFixed(2),
    maxMs: +(sorted[sorted.length - 1] ?? 0).toFixed(2),
  };
};

async function sampleFrames(page, durationMs) {
  return page.evaluate(
    (duration) =>
      new Promise((resolve) => {
        const samples = [];
        let previous = performance.now();
        const end = previous + duration;
        const tick = (now) => {
          samples.push(now - previous);
          previous = now;
          if (now < end) requestAnimationFrame(tick);
          else resolve(samples);
        };
        requestAnimationFrame(tick);
        setTimeout(() => resolve(samples), duration + 3000);
      }),
    durationMs,
  );
}

async function gpuInfo(page) {
  return page.evaluate(() => {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return { renderer: "no-webgl" };
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const info = {
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
      version: gl.getParameter(gl.VERSION),
      devicePixelRatio: window.devicePixelRatio,
      hardwareConcurrency: navigator.hardwareConcurrency,
      userAgent: navigator.userAgent,
    };
    const lose = gl.getExtension("WEBGL_lose_context");
    if (lose) lose.loseContext();
    return info;
  });
}

(async () => {
  const launchArgs = headed
    ? ["--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--window-size=1920,1080", "--window-position=0,0"]
    : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
  const browser = await chromium.launch({ headless: !headed, args: launchArgs });
  const context = await browser.newContext(
    mobile
      ? { ...devices["Pixel 7"], viewport: { width: 375, height: 812 } }
      : { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 },
  );
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  const report = {
    url,
    mode: headed ? "headed (hardware GPU)" : "headless (SwiftShader software)",
    device: mobile ? "Pixel 7 emulation 375x812 (에뮬레이션, 실제 휴대폰 아님)" : "desktop 1920x1080",
    startedAt: new Date().toISOString(),
    gpu: null,
    autoTier: null,
    world: [],
    sim: null,
    pageErrors,
  };
  await page.goto(`${url}/dev/smoke?world-preview=1`, { waitUntil: "domcontentloaded" });
  report.gpu = await gpuInfo(page);
  console.log("GPU:", report.gpu.renderer);
  await page.waitForFunction(() => window.__MIND_GYM__ && window.__MIND_GYM__.snapshot().ready === true, null, {
    timeout: 120000,
    polling: 200,
  });
  await page.getByRole("button", { name: "입장하기", exact: true }).click();
  await page.waitForFunction(
    () => {
      const s = window.__MIND_GYM__.snapshot();
      return s.view === "first" && !s.flying;
    },
    null,
    { timeout: 60000 },
  );
  await page.waitForTimeout(1500);
  const readSnap = () =>
    page.evaluate(() => {
      const s = window.__MIND_GYM__.snapshot();
      return {
        quality: s.quality,
        qualityMode: s.qualityMode,
        calls: s.calls ?? null,
        triangles: s.triangles ?? null,
        buffer: s.rendererInfo.drawingBuffer,
        dpr: s.rendererInfo.pixelRatio,
        overlayFps: s.fps,
      };
    });
  report.autoTier = await readSnap();
  console.log("auto tier:", JSON.stringify(report.autoTier));
  const qualitySelect = async () => {
    const select = page.getByLabel(/화면 품질/);
    if (!(await select.isVisible().catch(() => false))) {
      await page.getByRole("button", { name: "설정", exact: true }).click();
    }
    return page.getByLabel(/화면 품질/);
  };
  for (const tier of tiers) {
    const select = await qualitySelect();
    await select.selectOption(tier);
    await page.waitForTimeout(2500); // 재질·DPR 전환 안정화
    const samples = await sampleFrames(page, seconds * 1000);
    const row = { tier, ...(await readSnap()), ...stats(samples) };
    report.world.push(row);
    console.log("world", JSON.stringify(row));
  }
  if (flag("sim")) {
    await page.goto(`${url}/dev/sim`, { waitUntil: "networkidle" });
    await page.locator("canvas[data-rig-ready]").first().waitFor({ timeout: 60000 });
    await page.waitForTimeout(1500);
    const samples = await sampleFrames(page, seconds * 1000);
    report.sim = { page: "/dev/sim back_squat demo", ...stats(samples) };
    console.log("sim", JSON.stringify(report.sim));
  }
  report.finishedAt = new Date().toISOString();
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(report, null, 2));
  console.log("saved", out, "pageErrors:", pageErrors.length);
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
