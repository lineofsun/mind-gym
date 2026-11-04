const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const { createHash } = require('node:crypto');
const r = createRequire(path.resolve(__dirname, '../../../web/package.json'));
const { chromium, devices } = r('@playwright/test');
const digest = data => createHash('sha256').update(data).digest('hex');
const report = { date: new Date().toISOString(), errors: [] };
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    page.on('pageerror', error => report.errors.push(error.message));
    await page.goto('http://127.0.0.1:3103/dev/sim', { waitUntil: 'networkidle' });
    await page.getByTestId('exercise-select').selectOption('lat_pulldown');
    await page.getByTestId('mode-experience').click();
    await page.locator('canvas[data-rig-ready="lat_pulldown"]').waitFor();
    const sim = page.getByTestId('machine-sim');
    const hold = page.getByTestId('hold-button');
    await hold.scrollIntoViewIfNeeded();
    const box = await hold.boundingBox();
    assert(box);
    const cdp = await context.newCDPSession(page);
    const touch = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 };
    const start = Number(await sim.getAttribute('data-t'));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [touch] });
    await page.waitForTimeout(800);
    assert.equal(await hold.getAttribute('aria-pressed'), 'true');
    const moved = Number(await sim.getAttribute('data-t'));
    assert(moved > start + .05, 'real touch hold must advance movement');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    assert.equal(await hold.getAttribute('aria-pressed'), 'false');
    assert.equal(await sim.getAttribute('data-playing'), 'false');
    report.touchHold = { start, moved, pointerCancelReleased: true, pointerCancelPaused: true };

    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    assert.equal(await sim.getAttribute('data-playing'), 'false');
    const paused = Number(await sim.getAttribute('data-t'));
    await page.waitForTimeout(150);
    report.windowBlurPaused = Number(await sim.getAttribute('data-t')) === paused;

    const slider = page.getByRole('slider', { name: '동작 위치' });
    await slider.focus();
    await slider.press('Home');
    for(let i=0;i<40;i++)await slider.press('ArrowUp');
    await page.waitForTimeout(80);
    assert.equal(await slider.inputValue(), '0.4');
    assert.equal(Number(await sim.getAttribute('data-t')), .4);
    report.keyboardSliderChangedT = true;
    await page.getByTestId('mode-demo').click();
    await page.locator('[data-testid="machine-sim"][data-mode="demo"]').waitFor();
    await page.locator('canvas[data-rig-ready="lat_pulldown"]').waitFor();
    await page.getByRole('button', { name: '일시정지', exact: true }).click();
    await page.waitForTimeout(100);

    const canvasHash = async () => digest(await page.locator('canvas').screenshot());
    const before = await canvasHash();
    await page.getByRole('button', { name: '정면', exact: true }).click();
    const front = await canvasHash();
    await page.getByRole('button', { name: '측면', exact: true }).click();
    const side = await canvasHash();
    assert.notEqual(before, front);
    assert.notEqual(front, side);
    await page.getByRole('button', { name: '근육 보기', exact: true }).click();
    const plain = await canvasHash();
    assert.notEqual(side, plain);
    report.cameraAndMuscleChangedCanvas = true;

    const weight = page.locator('.sim-load-options button').last();
    await weight.click();
    assert.equal(await weight.getAttribute('aria-pressed'), 'true');
    const weighted = await canvasHash();
    assert.notEqual(plain, weighted, 'load must alter visible pin/stack');
    report.loadChangedCanvas = true;

    const mistake = await page.getByTestId('mistake-select').locator('option').nth(1).getAttribute('value');
    await page.getByTestId('mistake-select').selectOption(mistake);
    const ghost = await canvasHash();
    assert.notEqual(weighted, ghost, 'ghost must alter canvas, not only its label');
    report.ghostChangedCanvas = true;
    await page.getByTestId('sim-stage').screenshot({ path: path.join(__dirname, 'mobile-touch-ghost.png'), scale: 'css' });
    report.visualControlsPass = true;
    assert.equal(report.errors.length, 0);
    assert(report.windowBlurPaused, 'window blur must freeze experience t');
    report.pass = true;
  } catch (error) {
    report.failure = String(error.stack ?? error);
    process.exitCode = 1;
  } finally {
    fs.writeFileSync(path.join(__dirname, 'interactions.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
