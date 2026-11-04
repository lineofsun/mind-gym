const path = require('node:path');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const r = createRequire(path.resolve(__dirname, '../../../web/package.json'));
const { chromium } = r('@playwright/test');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const report = { date: new Date().toISOString(), route: '/dev/sim', exercise: 'leg_press', frames: [], errors: [] };
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 1000 } });
    page.on('pageerror', error => report.errors.push(error.message));
    await page.goto('http://127.0.0.1:3103/dev/sim', { waitUntil: 'networkidle' });
    await page.getByTestId('exercise-select').selectOption('leg_press');
    await page.locator('canvas[data-rig-ready="leg_press"]').waitFor();
    const folder = path.join(__dirname, 'gif-frames', 'demo-leg_press');
    fs.mkdirSync(folder, { recursive: true });
    for (let index = 0; index < 28; index++) {
      await page.waitForTimeout(200);
      report.frames.push({ timeMs: Date.now(), t: Number(await page.getByTestId('machine-sim').getAttribute('data-t')) });
      await page.getByTestId('sim-stage').screenshot({ path: path.join(folder, String(index).padStart(3, '0') + '.png') });
    }
    if (report.errors.length || new Set(report.frames.map(frame => frame.t)).size < 12) throw new Error('Demo recording did not advance cleanly');
    report.pass = true;
  } finally {
    fs.writeFileSync(path.join(__dirname, 'demo-recording.json'), JSON.stringify(report, null, 2));
    console.log('Live demo recording', report.pass ? 'PASS' : 'FAIL');
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
