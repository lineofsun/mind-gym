const path = require('node:path'), fs = require('node:fs');
const { createRequire } = require('node:module');
const r = createRequire(path.resolve(__dirname, '../../../web/package.json'));
const { chromium } = r('@playwright/test');
(async () => {
  const browser = await chromium.launch({ headless:true });
  try {
    const page = await browser.newPage({viewport:{width:820,height:850}});
    await page.goto('http://127.0.0.1:3103/dev/sim/rig',{waitUntil:'networkidle'});
    for(const id of ['back_squat','bench_press','conventional_deadlift']) {
      const folder = path.join(__dirname,'gif-frames',id); fs.mkdirSync(folder,{recursive:true});
      await page.getByLabel('검사 기구').selectOption(id);
      await page.locator(`canvas[data-rig-ready="${id}"]`).waitFor();
      const positions = Array.from({length:21},(_,i)=>i<=10?i/10:(20-i)/10);
      const slider = page.getByLabel('검사 동작 위치');
      await slider.press('Home');
      for(const [index,value] of positions.entries()) {
        if(index>0)for(let i=0;i<10;i++)await slider.press(index<=10?'ArrowRight':'ArrowLeft');
        if(Math.abs(Number(await slider.inputValue())-value)>.005)throw new Error('Slider did not reach '+value);
        await page.waitForTimeout(40);
        await page.locator('.sim-stage').screenshot({path:path.join(folder,String(index).padStart(3,'0')+'.png')});
      }
      console.log(id,'21 rendered path frames');
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
