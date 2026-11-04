const path = require('node:path'), fs = require('node:fs');
const { createRequire } = require('node:module');
const root = path.resolve(__dirname, '../../..');
const r = createRequire(path.join(root, 'web/package.json'));
const { chromium } = r('@playwright/test');
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 1000 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:3103/dev/sim/rig', { waitUntil:'networkidle' });
    const ids = await page.locator('select option').evaluateAll(options => options.map(o => o.value));
    fs.mkdirSync(path.join(__dirname, 'rigs'), { recursive: true });
    for (const id of ids) {
      await page.getByLabel('검사 기구').selectOption(id);
      await page.locator(`canvas[data-rig-ready="${id}"]`).waitFor();
      await page.waitForTimeout(60);
      await page.locator('.sim-stage').screenshot({ path: path.join(__dirname, 'rigs', id + '.png') });
    }
    console.log('rig screenshots', ids.length, 'page errors', errors);
    fs.writeFileSync(path.join(__dirname, 'rig-screenshots.json'), JSON.stringify({ count:ids.length, errors, note:'격리된 기구 자세 검사 화면의 t=0.5, 실JSON 렌더링 증거' },null,2));
    if (errors.length) process.exitCode=1;
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
