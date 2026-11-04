import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { dependency, qa, root } from './deps.mjs';
const { chromium } = await dependency('@playwright/test', 'index.mjs');
const manifest = JSON.parse(fs.readFileSync(path.join(root,'web/public/models/interior/manifest.json'),'utf8'));
const images = path.join(qa,'renders');fs.mkdirSync(images,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const filename=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!filename.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 try{const bytes=fs.readFileSync(filename);res.writeHead(200,{'Content-Type':types[path.extname(filename)]??'application/octet-stream'});res.end(bytes);}catch{res.writeHead(404);res.end();}
});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(3815,'127.0.0.1',resolve)});
let browser;
const results=[],errors=[];
try{
 browser=await chromium.launch({headless:true,args:['--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:420,height:340},deviceScaleFactor:1});
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto('http://127.0.0.1:3815/docs/qa/T15/viewer.html');
 await page.waitForFunction(()=>window.ready===true);
 for(const asset of manifest.models){
  const file=path.join(root,'web/public',asset.url);
  const bytes=fs.readFileSync(file);
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),asset.sha256);
  const result=await page.evaluate(asset=>window.renderAsset(asset,'front'),asset);
  assert.equal(result.meshes,1,asset.id);assert.equal(result.materials,1,asset.id);
  assert.equal(result.animations,0,asset.id);assert.equal(result.nonfinite,0,asset.id);
  assert.equal(result.triangles,asset.triangles,asset.id);
  assert(result.triangles<=asset.maxTriangles,asset.id);
  assert(Math.abs(result.min[1])<.002,asset.id+' bottom origin');
  assert(Math.abs(result.center[0])<.002&&Math.abs(result.center[2])<.002,asset.id+' center origin');
  assert(result.textureSizes.length===2&&result.textureSizes.every(t=>t.width<=1024&&t.height<=1024));
  assert(result.size.every((v,i)=>Math.abs(v-asset.sizeMeters[i])<.003),asset.id+' bounds');
  await page.screenshot({path:path.join(images,`${asset.id}.png`)});
  await page.evaluate(asset=>window.renderAsset(asset,'back'),asset);
  await page.screenshot({path:path.join(images,`${asset.id}-back.png`)});
  results.push(result);console.log(`PASS ${asset.id}: ${result.triangles} triangles, 1 mesh/material`);
 }
 assert.equal(errors.length,0,errors.join('\n'));
 const report={testedAt:new Date().toISOString(),loader:'Three.js GLTFLoader + MeshoptDecoder, Chromium WebGL2',passed:results.length,expected:manifest.models.length,totalBytes:manifest.totalBytes,budgetBytes:8000000,errors,results};
 fs.writeFileSync(path.join(qa,'validation.json'),JSON.stringify(report,null,2)+'\n');
 console.log(`PASS ${results.length}/${manifest.models.length}, ${manifest.totalBytes} bytes`);
}finally{
 await browser?.close();await new Promise(resolve=>server.close(resolve));
}
