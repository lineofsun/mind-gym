import {createRequire} from 'node:module';import {spawn,execFileSync} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';
const root=process.cwd(),req=createRequire(path.join(root,'web/package.json')),{chromium}=req('@playwright/test'),out=path.join(root,'docs/qa/T17');
const log=fs.createWriteStream(path.join(out,'app-server.log'));
const server=spawn(process.execPath,[req.resolve('next/dist/bin/next'),'start','--hostname','127.0.0.1','--port','3621'],{cwd:path.join(root,'web'),env:{...process.env,NEXT_TELEMETRY_DISABLED:'1'},windowsHide:true});server.stdout.pipe(log);server.stderr.pipe(log);
let browser;
try{
 for(let i=0;i<30;i++){try{if((await fetch('http://127.0.0.1:3621/')).ok)break;}catch{}if(i===29)throw Error('Server startup timeout');await new Promise(r=>setTimeout(r,500));}
 browser=await chromium.launch({headless:true,args:['--use-angle=d3d11','--enable-webgl','--ignore-gpu-blocklist']});const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],models=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().includes('/models/characters/'))models.push({url:r.url(),status:r.status()})});
 await page.route('**/api/**',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(route.request().url().endsWith('/auth/session')?{id:'t17-local-preview',nickname:'아기검증',gender:'female'}:[])}));
 await page.route('**/models/characters/*/lod*.glb',route=>{const url=new URL(route.request().url());const relative=url.pathname.split('/characters/')[1],file=path.join(out,'candidate',relative);return fs.existsSync(file)?route.fulfill({status:200,contentType:'model/gltf-binary',body:fs.readFileSync(file)}):route.continue()});
 await page.goto('http://127.0.0.1:3621/');
 await page.waitForResponse(r=>r.url().includes('/visitor_base/lod')&&r.status()===200,{timeout:30000}).catch(()=>{if(!models.some(m=>m.url.includes('/visitor_base/lod')&&m.status===200))throw Error('Visitor GLB did not load')});
 await page.waitForTimeout(1800);await page.screenshot({path:path.join(out,'app-mobile.png')});

 const report={errors,models,scope:'Mobile 390x844 production app, local mock API session and candidate GLBs intercepted before main approval. Motion independently checked in playback-report.json.',passed:errors.length===0&&models.some(m=>m.url.includes('/visitor_base/lod')&&m.status===200)&&!models.some(m=>/visitor_(male|female)/.test(m.url))};
 fs.writeFileSync(path.join(out,'app-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(!report.passed)process.exitCode=1;
}finally{await browser?.close();if(server.pid)try{execFileSync('taskkill',['/PID',String(server.pid),'/T','/F'],{stdio:'ignore',windowsHide:true})}catch{}log.end();}
