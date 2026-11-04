// Deferred local-browser validation. Always closes its browser and 3616 server.
import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../../..');
const manifestFile=process.argv[2],id=process.argv[3];
if(!manifestFile||!id){console.log('node playback-check.mjs <manifest.json> <character-id>');process.exit(0);}
const manifest=JSON.parse(fs.readFileSync(manifestFile,'utf8'));const config=manifest.characters.find(c=>c.id===id&&c.enabled);if(!config)throw Error('Unknown or disabled character');
const require=createRequire(path.join(root,'web/package.json'));const {chromium}=require('@playwright/test');const ts=require('typescript');
const threeRoot=path.resolve(require.resolve('three'),'../..');const candidate=path.resolve(root,manifest.candidateDirectory),folder=path.join(candidate,id);
function child(base,suffix){const file=path.resolve(base,suffix);const rel=path.relative(base,file);if(rel.startsWith('..')||path.isAbsolute(rel))throw Error('Invalid path');return file;}
const server=http.createServer((req,res)=>{try{
  const url=new URL(req.url,'http://127.0.0.1');let data,type='application/javascript';
  if(url.pathname==='/'){data=fs.readFileSync(path.join(here,'playback-viewer.html'));type='text/html';}
  else if(url.pathname==='/character-material.js'){data=ts.transpileModule(fs.readFileSync(path.join(root,'web/lib/characters/toon-material.ts'),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;}
  else if(url.pathname==='/robot-adapter.js')data=fs.readFileSync(path.join(here,'robot-adapter.js'));
  else if(url.pathname==='/code-robot.js'){data=ts.transpileModule(fs.readFileSync(path.join(root,'web/components/npc/mannequin.tsx'),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX}}).outputText.replaceAll('"react/jsx-runtime"','"/robot-adapter.js"').replaceAll('"react"','"/robot-adapter.js"').replaceAll('"@react-three/fiber"','"/robot-adapter.js"');}
  else if(url.pathname.startsWith('/three/'))data=fs.readFileSync(child(threeRoot,decodeURIComponent(url.pathname.slice(7))));
  else if(url.pathname.startsWith('/model/')){data=fs.readFileSync(child(candidate,decodeURIComponent(url.pathname.slice(7))));type='model/gltf-binary';}
  else{res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':type});res.end(data);
}catch(e){res.writeHead(500);res.end(String(e));}});
let browser;
try {
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(3616,'127.0.0.1',resolve);});
  browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:800,height:1100}});const results=[];
  for(const lod of [0,1]) {
    await page.goto(`http://127.0.0.1:3616/?id=${encodeURIComponent(id)}&lod=${lod}`);await page.waitForFunction(()=>window.validation?.ready,{},{timeout:180000});
    const result=await page.evaluate(()=>window.validation);if(config.rig!==false&&(!result.bones||result.bones.length!==53||!result.clips?.length))result.passed=false;
    if(config.rig!==false&&['idle','walk','wave'].some(n=>!result.clips?.some(c=>c.name.toLowerCase().includes(n))))result.passed=false;
    await page.screenshot({path:path.join(folder,`lod${lod}-front.png`)});if(result.passed){await page.evaluate(()=>window.captureAngle(Math.PI/4));await page.screenshot({path:path.join(folder,`lod${lod}-45deg.png`)});}
    if(result.passed&&lod===0){await page.evaluate(()=>window.captureAngle(Math.PI/2));await page.screenshot({path:path.join(folder,'idle-side.png')});await page.evaluate(()=>window.captureAngle(Math.PI));await page.screenshot({path:path.join(folder,'idle-back.png')});await page.evaluate(()=>window.captureAngle(0));for(const clip of ['walk','wave']){await page.evaluate(name=>window.captureClip(name,.7),clip);await page.screenshot({path:path.join(folder,clip+'-front.png')});}}
    if(result.passed&&lod===0)result.stretchDiagnostics=await page.evaluate(()=>window.stretchDiagnostics());
    results.push(result);
  }
  fs.writeFileSync(path.join(folder,'playback-report.json'),JSON.stringify(results,null,2));
  if(id==='ai_honeyram') {await page.goto('http://127.0.0.1:3616/?id=ai_honeyram&code=1');await page.waitForFunction(()=>window.validation?.ready);await page.screenshot({path:path.join(here,'honeyram-code-front.png')});await page.evaluate(()=>window.captureAngle(Math.PI/2));await page.screenshot({path:path.join(here,'honeyram-code-side.png')});}
  const reportFile=path.join(folder,'output-report.json'),output=JSON.parse(fs.readFileSync(reportFile,'utf8'));output.animationPlaybackVerified=results.every(r=>r.passed);output.playbackEvidence='playback-report.json';fs.writeFileSync(reportFile,JSON.stringify(output,null,2));
  console.log(JSON.stringify(results,null,2));if(!output.animationPlaybackVerified)process.exitCode=1;
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
