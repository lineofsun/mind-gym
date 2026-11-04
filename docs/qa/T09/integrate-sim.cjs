const path = require('node:path'), fs = require('node:fs'), assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const root = path.resolve(__dirname,'../../..'), r = createRequire(path.join(root,'web/package.json'));
const { chromium, devices } = r('@playwright/test');
const { createHash } = require('node:crypto');
const output = path.join(__dirname,'integration'); fs.mkdirSync(output,{recursive:true});
const bigThree = ['back_squat','bench_press','conventional_deadlift'];
const specFor = id => JSON.parse(fs.readFileSync(path.join(root,'web/content/sim',id+'.json'),'utf8'));
const digest = buffer => createHash('sha256').update(buffer).digest('hex');
const mode = process.argv[2] || 'matrix';
const report = {date:new Date().toISOString(),mode,rows:[],errors:[]};

(async()=>{
  const browser = await chromium.launch({headless:true});
  try {
    const mobile = mode === 'matrix';
    const context = await browser.newContext(mobile ? {...devices['Pixel 7'],viewport:{width:390,height:844},deviceScaleFactor:2.625} : {viewport:{width:1440,height:1080}});
    const page = await context.newPage(); page.on('pageerror',e=>report.errors.push(e.message));
    await page.goto('http://127.0.0.1:3103/dev/sim',{waitUntil:'networkidle'});
    const sim = page.getByTestId('machine-sim');
    const pause = async()=>{const button=page.getByRole('button',{name:'일시정지',exact:true});if(await button.count())await button.click();};
    const select = async id=>{await page.getByTestId('exercise-select').selectOption(id);await page.locator(`canvas[data-rig-ready="${id}"]`).waitFor({timeout:15000});};
    const setHolding = async value=>{ const button=page.getByTestId('hold-button'); await button.focus(); if(value)await page.keyboard.down('Space');else await page.keyboard.up('Space'); };
    const completeRep = async spec=>{
      let holding=false,lastDrive=false;
      if(spec.phases[1].name==='eccentric') {await setHolding(true);await setHolding(false);}
      for(const phase of spec.phases.slice(1)) {
        const role=phase.role??phase.name;
        const drive=role==='concentric'?true:role==='eccentric'?false:lastDrive;
        if(drive!==holding){await setHolding(drive);holding=drive;}
        await page.waitForTimeout((phase.durationSec+.14)*1000);
        lastDrive=drive;
      }
      if(holding)await setHolding(false);
    };
    if(mode==='lessons') {
      for(const id of bigThree) {
        const spec=specFor(id); await select(id); await page.getByTestId('mode-experience').click();
        await page.locator('[data-lesson="1"]').waitFor();
        const panel=page.getByTestId('lesson-panel');
        assert(await panel.locator('.sim-next').isDisabled(),'setup gate must block');
        for(const checkbox of await panel.locator('input[type=checkbox]').all())await checkbox.check();
        await panel.locator('.sim-next').click();
        const drill=spec.lesson.steps[1].breathDrill;
        for(let i=0;i<drill.cycles;i++){await setHolding(true);await page.waitForTimeout((drill.inSec+.2)*1000);await setHolding(false);await page.waitForTimeout((drill.outSec+.2)*1000);}
        await panel.locator('.sim-next').click();
        for(const checkbox of await panel.locator('input[type=checkbox]').all())await checkbox.check();
        await panel.locator('.sim-next').click();
        const reps=spec.lesson.steps[3].reps;
        for(let rep=0;rep<reps;rep++){await completeRep(spec);console.log(id,'rep input',rep+1,'state',await sim.getAttribute('data-rep'));}
        assert.equal(await sim.getAttribute('data-rep'),String(reps));
        await panel.locator('.sim-next').click();
        for(const checkbox of await panel.locator('input[type=checkbox]').all())await checkbox.check();
        await page.getByTestId('sim-stage').screenshot({path:path.join(output,id+'-ghost.png')});
        await panel.locator('.sim-next').click();
        await page.getByTestId('sim-summary').waitFor(); await page.getByTestId('sandbox-completion').waitFor();
        assert.equal(await sim.getAttribute('data-completed'),'true');
        await page.screenshot({path:path.join(output,id+'-summary.png'),fullPage:true});
        report.rows.push({id,lessonSteps:6,reps,summary:true,onComplete:true,text:await page.getByTestId('sim-summary').innerText()});
        console.log(id,'LESSON PASS');
        await page.getByRole('button',{name:'다시 연습하기',exact:true}).click();
        assert.equal(await sim.getAttribute('data-lesson'),'1');
        await page.getByTestId('mode-demo').click();
      }
    } else {
      const ids=await page.locator('#exercise-picker option').evaluateAll(o=>o.map(v=>v.value));
      report.environment={viewport:'390x844',dpr:2.625,canvasDprCap:1.25,touch:true,mobile:true,realPhone:false,browser:await browser.version()};
      for(const id of ids) {
        const spec=specFor(id); await page.getByTestId('mode-demo').click(); await select(id);
        await page.waitForTimeout(1500);
        const frames=await page.evaluate(async()=>{let count=0;const start=performance.now();let end=start;await new Promise(resolve=>{const f=now=>{count++;end=now;if(now-start>=2500)resolve();else requestAnimationFrame(f);};requestAnimationFrame(f);});return {frames:count,seconds:(end-start)/1000,fps:count*1000/(end-start)};});
        assert(frames.fps>=30,id+' mobile emulation must reach 30 fps');
        const stats=await page.locator('canvas').evaluate(c=>({...c.dataset}));
        await pause();
        const before=digest(await page.getByTestId('sim-stage').screenshot());
        await page.getByTestId('mistake-select').selectOption(spec.mistakes[0].id);await page.waitForTimeout(80);
        const after=digest(await page.getByTestId('sim-stage').screenshot());
        assert.notEqual(before,after,id+' ghost should change paused scene');
        await page.getByTestId('mistake-select').selectOption('');
        await page.getByRole('button',{name:'0.5×',exact:true}).click();
        assert.equal(await page.getByRole('button',{name:'0.5×',exact:true}).getAttribute('aria-pressed'),'true');
        await page.getByTestId('mode-experience').click();
        await page.locator(`canvas[data-rig-ready="${id}"]`).waitFor();
        let experience;
        if(bigThree.includes(id)) {experience={lessonSetup:await sim.getAttribute('data-lesson')==='1'};}
        else {
          const start=Number(await sim.getAttribute('data-t'));
          await setHolding(true);if(spec.phases[1].name==='eccentric')await setHolding(false);
          await page.waitForTimeout(850);
          const progressed=Number(await sim.getAttribute('data-t'));
          await setHolding(false); await pause();
          assert(Math.abs(progressed-start)>.01,id+' hold input must move rig');
          experience={holdChangedT:true,from:start,to:progressed};
          const slider=page.getByRole('slider',{name:'동작 위치'});
          if(spec.experience.inputs.includes('drag')) {
            await slider.focus();await slider.press('Home');
            for(let key=0;key<40;key++)await slider.press('ArrowUp');
            await page.waitForFunction(()=>Math.abs(Number(document.querySelector('[data-testid="machine-sim"]').dataset.t)-.4)<.001,{},{timeout:2000});
            experience.keyboardSlider=true;
          } else {
            assert.equal(await slider.count(),0,id+' cadence input must follow hold-only spec');
            experience.cadenceInput=true;
          }
        }
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert(!overflow,id+' mobile overflow');
        if(bigThree.includes(id)||id==='leg_press'||id==='lat_pulldown')await page.screenshot({path:path.join(output,id+'-mobile-experience.png'),fullPage:true});
        report.rows.push({id,frames,stats,ghostChangedPausedFrame:true,speedSelection:true,experience,overflow});
        fs.writeFileSync(path.join(__dirname,'integration-'+mode+'.json'),JSON.stringify(report,null,2));
        console.log(id,frames.fps.toFixed(1)+' fps','demo / experience PASS');
      }
    }
    assert.equal(report.errors.length,0,'page errors');
    report.pass=true;
  } catch(e){report.failure=String(e.stack??e);console.error(e);process.exitCode=1;}
  finally {fs.writeFileSync(path.join(__dirname,'integration-'+mode+'.json'),JSON.stringify(report,null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
