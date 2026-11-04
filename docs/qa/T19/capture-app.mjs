import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const req = createRequire(path.join(root, 'web/package.json'));
const { chromium } = req('@playwright/test');
const phase = process.argv[2] || 'before';
const out = path.join(root, 'docs/qa/T19');
const log = fs.createWriteStream(path.join(out, 'app-server.log'));
const server = spawn(process.execPath, [req.resolve('next/dist/bin/next'), 'dev', '--hostname', '127.0.0.1', '--port', '3639'], {
  cwd: path.join(root, 'web'), env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' }, windowsHide: true,
});
server.stdout.pipe(log); server.stderr.pipe(log);
let browser;
const report = { errors: [], models: [], captions: [], passed: false };
try {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch('http://127.0.0.1:3639/dev/npc')).ok) break; } catch {}
    if (i === 59) throw Error('Server startup timeout');
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  browser = await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'] });
  let page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  async function prepare(tier) {
  page.on('pageerror', error => report.errors.push(error.message));
  await page.goto('http://127.0.0.1:3639/dev/npc');
  await page.waitForFunction(() => window.__MIND_GYM__?.snapshot().ready && window.__MIND_GYM_NPC__, undefined, { timeout: 60000 });
  await page.waitForTimeout(2500);
  await page.evaluate((tier) => {
    window.__NPC_PREVIEW__.setClock('2026-11-04T12:07:00+09:00');
    window.__MIND_GYM_NPC__.quality(tier);
    window.__MIND_GYM_NPC__.movePlayer([29.4, 0, 17.4]);
    window.dispatchEvent(new CustomEvent('mind-gym:set-view', { detail: 'first' }));
  }, tier);
  await page.waitForFunction(() => window.__POSING_QA__, undefined, { timeout: 10000 });
  // Face the stage from its front using the normal drag-look input (spawn yaw is 85 degrees).
  const yawDrag = (95 * Math.PI / 180) / 0.0025;
  for (let part = 0; part < 3; part++) {
    await page.mouse.move(330, 330);
    await page.mouse.down();
    await page.mouse.move(330 - yawDrag / 3, 390, { steps: 6 });
    await page.mouse.up();
  }
  // Use the existing dev clock and actual scheduled state transition; only shorten the walk.
  await page.evaluate(() => {
    window.__MIND_GYM_NPC__.setActor('trainer_lower', { position: [29.4, 0, 18.65], path: [], lastPosingId: null });
    window.__NPC_PREVIEW__.setClock('2026-11-04T12:15:00+09:00');
  });
  await page.waitForFunction(() => window.__POSING_QA__.snapshot().show?.caption.includes('프론트 더블'), undefined, { timeout: 15000 });
  await page.waitForTimeout(2500);
  }
  await prepare('low');
  report.camera = await page.evaluate(() => window.__MIND_GYM__.snapshot().camera);
  async function sample(label) {
    await page.waitForTimeout(5500);
    report[label] = await page.evaluate(() => { const s=window.__MIND_GYM__.snapshot(); return { fps:s.fps,calls:s.calls,triangles:s.triangles,frameP95:s.frameP95,rendererInfo:s.rendererInfo, quality:s.quality }; });
    await page.screenshot({path:path.join(out,`${phase}-${label}.png`)});
  }
  await sample('mobile');
  report.overlap = await page.evaluate(() => {
    const rect=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom};};
    return {caption:rect('.posing-show-caption'), toolbar:rect('.mgw-toolbar'), selector:rect('.npc-nearby')};
  });
  await page.close();
  page = await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  await prepare('medium');
  await sample('pc');
  await page.evaluate(()=> {
    window.__NPC_PREVIEW__.setClock('2026-11-04T12:07:00+09:00');
    ['trainer_lower','trainer_upper','trainer_free','trainer_yoga'].forEach((id,i)=>window.__MIND_GYM_NPC__.setActor(id,{position:[27.9+i,0,20.1],path:[],state:'Idle',until:Date.now()+99999999999,yaw:0,lastPosingId:null}));
  });
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    window.__MIND_GYM_NPC__.setActor('trainer_lower',{position:[29.4,0,19.1],path:[],state:'Idle',posingPhase:undefined,until:Date.now()+99999999999,lastPosingId:'posing:1793762100000'});
    window.__MIND_GYM_NPC__.movePlayer([29.4,0,17.4]);
    window.dispatchEvent(new CustomEvent('mind-gym:set-view',{detail:'first'}));
  });
  await page.waitForTimeout(5500);
  report.cardScene = await page.evaluate(()=>{const s=window.__MIND_GYM__.snapshot();return {fps:s.fps,calls:s.calls,triangles:s.triangles};});
  await page.screenshot({path:path.join(out,`${phase}-pc-card.png`)});
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>window.__MIND_GYM_NPC__.quality('low'));
  await page.waitForTimeout(1500);
  await page.screenshot({path:path.join(out,`${phase}-mobile-card.png`)});
  const o=report.overlap;
  const separate=(a,b)=>!a||!b||a.right<=b.x||b.right<=a.x||a.bottom<=b.y||b.bottom<=a.y;
  report.budgetsPassed=report.mobile.fps>=30&&report.mobile.calls<=100&&report.pc.fps>=55&&report.pc.calls<=150&&report.cardScene.calls<=150;
  report.overlapPassed=separate(o.caption,o.toolbar)&&separate(o.caption,o.selector);
  report.passed=report.errors.length===0&&(phase==='before'||(report.budgetsPassed&&report.overlapPassed));
  if(!report.passed)throw Error('Final budget or overlap assertion failed');
} catch (error) {
  report.failure = String(error); process.exitCode = 1;
} finally {
  fs.writeFileSync(path.join(out, `${phase}-app-report.json`), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
  await browser?.close();
  if (server.pid) try { execFileSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true }); } catch {}
  log.end();
}

