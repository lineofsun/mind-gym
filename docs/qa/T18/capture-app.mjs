import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const req = createRequire(path.join(root, 'web/package.json'));
const { chromium } = req('@playwright/test');
const out = path.join(root, 'docs/qa/T18');
const log = fs.createWriteStream(path.join(out, 'app-server.log'));
const server = spawn(process.execPath, [req.resolve('next/dist/bin/next'), 'dev', '--hostname', '127.0.0.1', '--port', '3630'], {
  cwd: path.join(root, 'web'), env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' }, windowsHide: true,
});
server.stdout.pipe(log); server.stderr.pipe(log);
let browser;
const report = { errors: [], models: [], captions: [], passed: false };
try {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch('http://127.0.0.1:3630/dev/npc')).ok) break; } catch {}
    if (i === 59) throw Error('Server startup timeout');
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  browser = await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('response', response => {
    if (response.url().includes('/models/characters/')) report.models.push({ url: response.url(), status: response.status() });
  });
  await page.goto('http://127.0.0.1:3630/dev/npc');
  await page.waitForFunction(() => window.__MIND_GYM__?.snapshot().ready && window.__MIND_GYM_NPC__, undefined, { timeout: 60000 });
  await page.evaluate(() => {
    window.__NPC_PREVIEW__.setClock('2026-11-04T12:07:00+09:00');
    window.__MIND_GYM_NPC__.quality('medium');
    window.__MIND_GYM_NPC__.movePlayer([29.4, 0, 17.4]);
    window.dispatchEvent(new CustomEvent('mind-gym:set-view', { detail: 'first' }));
  });
  await page.waitForFunction(() => window.__POSING_QA__, undefined, { timeout: 10000 });
  // Face the stage from its front using the normal drag-look input (spawn yaw is 85 degrees).
  await page.mouse.move(1050, 350);
  await page.mouse.down();
  await page.mouse.move(1050 - (95 * Math.PI / 180) / 0.0025, 530, { steps: 12 });
  await page.mouse.up();
  // Use the existing dev clock and actual scheduled state transition; only shorten the walk.
  await page.evaluate(() => {
    window.__MIND_GYM_NPC__.setActor('trainer_lower', { position: [29.4, 0, 18.65], path: [], lastPosingId: null });
    window.__NPC_PREVIEW__.setClock('2026-11-04T12:15:00+09:00');
  });
  await page.waitForFunction(() => window.__POSING_QA__.snapshot().show?.caption.includes('프론트 더블'), undefined, { timeout: 15000 });
  await page.waitForTimeout(2500);
  report.camera = await page.evaluate(() => window.__MIND_GYM__.snapshot().camera);
  await page.screenshot({ path: path.join(out, 'posing-show.png') });
  report.captions.push(await page.locator('.posing-show-caption').innerText());
  const expected = ['프론트 랫', '사이드 체스트', '백 더블', '앱도미널', '피지크'];
  for (const name of expected) {
    await page.waitForFunction(name => window.__POSING_QA__.snapshot().show?.caption.includes(name), name, { timeout: 16000 });
    report.captions.push(await page.locator('.posing-show-caption').innerText());
  }
  await page.waitForFunction(() => window.__MIND_GYM_NPC__.snapshot().actors.find(actor => actor.id === 'trainer_lower').posingPhase === 'return', undefined, { timeout: 16000 });
  report.afterShow = await page.evaluate(() => ({ show: window.__POSING_QA__.snapshot().show, actor: window.__MIND_GYM_NPC__.snapshot().actors.find(actor => actor.id === 'trainer_lower') }));
  await page.getByRole('button', { name: /거울 앞 포징 체험/ }).click();
  report.practicePoseCount = await page.getByRole('dialog', { name: '포징 체험', exact: true }).locator('button[aria-pressed]').count();
  report.passed = report.errors.length === 0 && report.captions.length === 6 && report.practicePoseCount === 6 && report.afterShow.show === null;
  if (!report.passed) throw Error('App assertions failed');
} catch (error) {
  report.failure = String(error); process.exitCode = 1;
} finally {
  fs.writeFileSync(path.join(out, 'app-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
  await browser?.close();
  if (server.pid) try { execFileSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true }); } catch {}
  log.end();
}

