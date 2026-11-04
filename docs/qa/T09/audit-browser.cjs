const path = require('node:path'), fs = require('node:fs');
const { createRequire } = require('node:module');
const root = path.resolve(__dirname, '../../..');
const r = createRequire(path.join(root, 'web/package.json'));
const { chromium, devices } = r('@playwright/test');
const AxeBuilder = r('@axe-core/playwright').default;
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ ...devices['Pixel 7'], viewport:{ width:390, height:844 }, deviceScaleFactor:1.25 });
    const page = await context.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:3103/dev/sim', { waitUntil:'networkidle' });
    await page.locator('canvas[data-rig-ready]').waitFor();
    const canvas = page.locator('canvas');
    await page.waitForTimeout(1500);
    const frames = await page.evaluate(async () => {
      const deltas = []; let last = performance.now(); const start = last;
      await new Promise(resolve => { const frame = now => { deltas.push(now-last); last=now; if(now-start>=8000)resolve();else requestAnimationFrame(frame); }; requestAnimationFrame(frame); });
      return { seconds:(last-start)/1000, frames:deltas.length, averageFps:deltas.length*1000/(last-start), p95Ms:deltas.sort((a,b)=>a-b)[Math.floor(deltas.length*.95)] };
    });
    const gpu = await canvas.evaluate(c => {
      const gl = c.getContext('webgl2'); const ext = gl?.getExtension('WEBGL_debug_renderer_info');
      return { renderer:ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unavailable', ...c.dataset };
    });
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
    await page.getByRole('button', {name:'일시정지',exact:true}).click();
    await page.getByRole('button', {name:'측면',exact:true}).click();
    const keyboard = page.getByRole('button', {name:'정면',exact:true});
    await keyboard.focus(); await keyboard.press('Enter');
    const keyboardCamera = await keyboard.getAttribute('aria-pressed') === 'true';
    await page.emulateMedia({ reducedMotion:'reduce' });
    await page.reload({ waitUntil:'networkidle' });
    await page.waitForTimeout(400);
    const reducedMotionPaused = await page.getByRole('button',{name:'재생',exact:true}).count() > 0;
    const report = { date:new Date().toISOString(), browser:await browser.version(), environment:{ viewport:'390x844',dpr:1.25,mobile:true,touch:true,cpuThrottle:'none',realPhone:false }, frames, gpu, errors, keyboardCamera, reducedMotionPaused, violations:axe.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})), incomplete:axe.incomplete.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})), overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth) };
    fs.writeFileSync(path.join(__dirname,'mobile-accessibility.json'),JSON.stringify(report,null,2));
    console.log(JSON.stringify(report,null,2));
    if(errors.length || report.violations.length || report.overflow || !keyboardCamera || !reducedMotionPaused || frames.averageFps<30)process.exitCode=1;
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
