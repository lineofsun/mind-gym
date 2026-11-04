import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, createWriteStream } from 'node:fs';
import { resolve } from 'node:path';
const root = process.cwd();
const require = createRequire(resolve(root, 'web/package.json'));
const { chromium, devices } = require('@playwright/test');
const phase = process.argv[2] ?? 'before';
const desktopOnly = process.argv.includes('--desktop-only');
const requestedZones = process.argv.find(arg => arg.startsWith('--zones='))?.slice(8).split(',');
const out = resolve(root, 'docs/qa/T14', phase);
mkdirSync(out, { recursive: true });
const log = createWriteStream(resolve(out, 'server.log'));
const server = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'dev', '--hostname', '127.0.0.1', '--port', '3714'], {
  cwd: resolve(root, 'web'), env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', NEXT_PUBLIC_API_MODE: 'mock' }, windowsHide: true,
});
server.stdout.pipe(log); server.stderr.pipe(log);
let browser;
const records = [];
try {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch('http://127.0.0.1:3714')).ok) break; } catch {}
    if (i === 99) throw new Error('Server did not become ready');
    await new Promise(r => setTimeout(r, 1200));
  }
  browser = await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const mobile of desktopOnly ? [false] : [false, true]) {
    const context = await browser.newContext(mobile ? { ...devices['Pixel 7'], viewport: { width: 375, height: 812 }, deviceScaleFactor: 1 } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    page.on('console', message => { if (['error','warning'].includes(message.type())) console.log('browser:',message.text()); });
    await page.addInitScript(() => {
      const sizes = new Map(); const bindings = new Map(); let active = 0;
      const proto = WebGL2RenderingContext.prototype;
      const wrap = (name, inspect) => { const original = proto[name]; proto[name] = function(...args) { inspect(args); return original.apply(this, args); }; };
      wrap('activeTexture', a => { active = a[0]; });
      wrap('bindTexture', a => bindings.set(`${active}/${a[0]}`, a[1]));
      wrap('deleteTexture', a => sizes.delete(a[0]));
      const record = (a, width, height) => { const texture = bindings.get(`${active}/${a[0]}`); if(texture && width && height) sizes.set(texture, Math.max(sizes.get(texture) ?? 0, width * height * 4 * 4 / 3)); };
      wrap('texImage2D', a => { if(a[1] !== 0) return; const s = a[5]; record(a, a.length >= 9 ? a[3] : (s?.width ?? s?.videoWidth), a.length >= 9 ? a[4] : (s?.height ?? s?.videoHeight)); });
      wrap('texStorage2D', a => record(a, a[3], a[4]));
      window.__T14_TEXTURE_BYTES__ = () => [...sizes.values()].reduce((sum, n) => sum + n, 0);
      let calls=0,triangles=0,previous=performance.now(); const samples=[];
      const count=(mode,n,instances=1)=>{calls++;triangles+=(mode===4?n/3:mode===5||mode===6?Math.max(0,n-2):0)*instances;};
      wrap('drawElements',a=>count(a[0],a[1]));wrap('drawArrays',a=>count(a[0],a[2]));
      wrap('drawElementsInstanced',a=>count(a[0],a[1],a[4]));wrap('drawArraysInstanced',a=>count(a[0],a[2],a[3]));
      const sample=now=>{if(calls)samples.push({calls,triangles,ms:now-previous});if(samples.length>240)samples.shift();calls=triangles=0;previous=now;requestAnimationFrame(sample);};requestAnimationFrame(sample);
      window.__T14_GPU_FRAMES__=()=>samples.slice(-120);
      window.__T14_RESET_GPU__=()=>{samples.length=0;};
    });
    await page.goto('http://127.0.0.1:3714', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__MIND_GYM__?.snapshot().ready, null, { timeout: 120000 });
    await page.waitForTimeout(3500);
    if (!mobile) await page.screenshot({ path: resolve(out, 'landing.png'), fullPage: true,timeout:60000,animations:'disabled' });
    await page.getByLabel('닉네임', { exact: false }).fill(`t14${Date.now().toString(36).slice(-6)}${mobile ? 'm' : 'd'}`);
    await page.getByLabel('비밀번호 (필수)', { exact: true }).fill('demo-password-123');
    await page.getByLabel('비밀번호 확인', { exact: false }).fill('demo-password-123');
    await page.getByRole('checkbox', { name: '만 14세 이상입니다' }).check();
    await page.getByRole('button', { name: 'MIND GYM 입장하기' }).click();
    await page.locator('.mg-hud').waitFor();
    await page.waitForFunction(() => window.__MIND_GYM__?.snapshot().ready && !window.__MIND_GYM__.snapshot().flying, null, { timeout: 120000 });
    const canvas = page.getByTestId('mind-gym-world').locator('canvas');
    const place = async (zone, yaw) => {
      const points = { entrance:[23,0,15.5], reception:[17.5,0,16.7], conditioning:[28,0,9.6], free:[24.6,0,13.8], yoga:[7.8,0,13.4], cardio:[8.2,0,9.6], posing:[29.4,0,18.65] };
      await page.getByTestId('mind-gym-world').evaluate((el, {point,yaw}) => {
        let fiber=el[Object.keys(el).find(k=>k.startsWith('__reactFiber'))];
        while(fiber){const value=fiber.memoizedProps?.value;if(value?.runtime?.position && value?.store){value.runtime.stop();value.runtime.position.set(...point);value.runtime.yaw=yaw;value.runtime.pitch=0;value.runtime.zoom=3;value.store.setState({position:point,view:'third'});return;}fiber=fiber.return;}
        throw new Error('QA world context unavailable');
      }, {point:points[zone],yaw});
    };
    const setQuality = async tier => {
      await page.getByRole('button', { name: '설정', exact: true }).evaluate(el => el.click());
      await page.getByLabel('화면 품질', { exact: false }).selectOption(tier);
      await page.getByRole('button', { name: '설정', exact: true }).evaluate(el => el.click());
      await page.waitForTimeout(3500);
    };
    const capture = async (name, tier) => {
      await page.waitForTimeout(3500);
      await page.evaluate(()=>window.__T14_RESET_GPU__());
      await page.waitForFunction(()=>window.__T14_GPU_FRAMES__().length >= 120, null, {timeout:120000,polling:500});
      const state = await page.evaluate(() => {
        const s = window.__MIND_GYM__.snapshot(); const frames = s.samples.slice(-120);
        const sorted = [...frames].sort((a,b)=>a-b);
        const gpu=window.__T14_GPU_FRAMES__();
        return { ...s, interior:window.__MIND_GYM_INTERIOR_QA__?.snapshot(), samples: undefined, sampleFrames: frames.length, measuredFps: 1000/(frames.reduce((a,b)=>a+b,0)/frames.length), frameP95Measured: sorted[Math.floor(sorted.length * .95)], gpuFrames:gpu.length, gpuCallsMax:Math.max(...gpu.map(f=>f.calls)),gpuTrianglesMax:Math.max(...gpu.map(f=>f.triangles)),gpuMeasuredFps:1000/(gpu.reduce((a,b)=>a+b.ms,0)/gpu.length), textureMemoryMiBUpperBound: window.__T14_TEXTURE_BYTES__() / 1048576 };
      });
      records.push({ name, mobile, tier, ...state, errors: [...errors] });
      if (!mobile || name === 'entered') await page.screenshot({ path: resolve(out, `${mobile ? 'mobile-' + tier + '-' : ''}${name}.png`),timeout:60000,animations:'disabled' });
      console.log(JSON.stringify({ name, mobile, tier, fps: state.measuredFps, calls: state.calls, triangles: state.triangles, gpuCallsMax:state.gpuCallsMax,gpuTrianglesMax:state.gpuTrianglesMax,gpuFps:state.gpuMeasuredFps,textureMiB: state.textureMemoryMiBUpperBound, errors }));
    };
    const aim = async yaw => {
      const current = await page.evaluate(() => window.__MIND_GYM__.snapshot().yaw);
      let delta = yaw - current; while(delta > Math.PI) delta -= Math.PI * 2; while(delta < -Math.PI) delta += Math.PI * 2;
      let pixels = -delta / .0025;
      while(Math.abs(pixels) > 1) {
        const step = Math.sign(pixels) * Math.min(Math.abs(pixels), mobile ? 120 : 350);
        await page.mouse.move(mobile ? 185 : 800, 430); await page.mouse.down({button:'right'});
        await page.mouse.move((mobile ? 185 : 800) + step, 430, { steps: 5 }); await page.mouse.up({button:'right'}); pixels -= step;
      }
    };
    for (const tier of mobile ? ['low', 'medium'] : ['medium']) {
      await setQuality(tier);
      if (!requestedZones) {
        await place('entrance',85*Math.PI/180);
        await capture('entered', tier);
      }
      if (mobile && phase.endsWith('before')) continue;
      for (const [zone, yaw] of [['reception',Math.PI],['free', Math.PI / 2], ['yoga', Math.PI / 2], ['cardio', 0], ['conditioning',0], ['posing', Math.PI / 2]]) {
        if (requestedZones && !requestedZones.includes(zone)) continue;
        await place(zone,yaw); await capture(zone, tier);
      }
    }
    if (!mobile && !requestedZones) {
      const audit=[];
      await place('entrance',85*Math.PI/180);
      for(const pitch of [-1.15,1.15]) for(const zoom of [.7,6]) {
        await page.getByTestId('mind-gym-world').evaluate((el,{pitch,zoom})=>{
          let fiber=el[Object.keys(el).find(k=>k.startsWith('__reactFiber'))];
          while(fiber){const value=fiber.memoizedProps?.value;if(value?.runtime?.position && value?.store){value.runtime.pitch=pitch;value.runtime.zoom=zoom;return;}fiber=fiber.return;}
        },{pitch,zoom});
        await page.waitForTimeout(600);
        const state=await page.evaluate(()=>window.__MIND_GYM__.snapshot());
        audit.push({pitch,zoom,camera:state.camera,belowCeiling:state.camera.position[1]<=4.4001});
      }
      writeFileSync(resolve(out,'ceiling-camera.json'),JSON.stringify(audit,null,2));
      if(audit.some(row=>!row.belowCeiling))throw new Error('Camera exceeded ceiling clearance');
    }
    await context.close();
  }
} finally {
  writeFileSync(resolve(out, 'metrics.json'), JSON.stringify(records, null, 2));
  await browser?.close();
  try { execFileSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' }); } catch {}
  log.end();
}
