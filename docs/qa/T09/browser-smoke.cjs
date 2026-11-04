const path = require('node:path');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const root = path.resolve(__dirname, '../../..');
const r = createRequire(path.join(root, 'web/package.json'));
const { chromium } = r('@playwright/test');
(async () => {
  const browser = await chromium.launch({ ...(fs.existsSync(chromium.executablePath()) ? {} : { channel: 'msedge' }), headless: true });
  try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1080 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:3103/dev/sim', { waitUntil: 'networkidle', timeout: 120000 });
  await page.locator('canvas[data-rig-ready]').waitFor({ timeout: 60000 });
  await page.waitForTimeout(2500);
  const desktop = await page.locator('canvas').evaluate(c => ({ ...c.dataset }));
  console.log('initial canvas', desktop);
  await page.getByRole('button', { name: '일시정지', exact: true }).click();
  await page.screenshot({ path: path.join(__dirname, 'desktop-smoke.png'), fullPage: true, animations: 'disabled', timeout: 60000 });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: path.join(__dirname, 'mobile-smoke.png'), fullPage: true });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  const report = { errors, desktop, mobileOverflow: overflow };
  fs.writeFileSync(path.join(__dirname, 'browser-smoke.json'), JSON.stringify(report, null, 2));
  console.log(report);
  if (errors.length || overflow) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
