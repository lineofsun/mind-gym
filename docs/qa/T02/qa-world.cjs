/* 실행: node docs/qa/T02/qa-world.cjs. 3210의 별도 워크트리 개발 서버를 검사합니다. */
const fs = require("node:fs");
const path = require("node:path");
const { chromium, devices } = require(path.resolve(__dirname,"../../../web/node_modules/@playwright/test"));
const layout = require("../../../web/content/layout.json");
const report = {at:new Date().toISOString(),browserArgs:[],headed:false,browserChannel:"chromium-headless-shell",desktop:null,mobile:null,errors:[]};
const delay = ms=>new Promise(resolve=>setTimeout(resolve,ms));
const shot = (p,name)=>p.screenshot({path:path.join(__dirname,`${name}.png`)});
const state = p=>p.evaluate(()=>{const s=window.__MIND_GYM__.snapshot();delete s.samples;return s;});
async function measure(p,ms=10000){
 console.log("측정 시작",ms);
 const frames = await p.evaluate(async duration=>{
  const samples=[];let previous=performance.now();const end=previous+duration;
  return await new Promise(resolve=>{function sample(now){samples.push(now-previous);previous=now;if(now<end)requestAnimationFrame(sample);else resolve(samples);}requestAnimationFrame(sample);setTimeout(()=>resolve(samples),duration+2000);});
 },ms);
 if(!frames.length)throw new Error("측정 창에서 rAF 프레임이 없습니다");
 const sorted=[...frames].sort((a,b)=>a-b);
 return {durationMs:frames.reduce((a,b)=>a+b,0),frames:frames.length,meanFps:1000*frames.length/frames.reduce((a,b)=>a+b,0),p95FrameMs:sorted[Math.floor(sorted.length*.95)],p99FrameMs:sorted[Math.floor(sorted.length*.99)],...await state(p)};
}
async function ready(p){console.log("페이지 진입");await p.goto("http://127.0.0.1:3210/?world-preview=1",{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>window.__MIND_GYM__?.snapshot().ready,null,{timeout:60000,polling:100});console.log("월드 준비됨");}
async function enter(p){await p.getByRole("button",{name:"입장하기",exact:true}).click();await p.waitForFunction(()=>{const s=window.__MIND_GYM__.snapshot();return s.view==="first"&&!s.flying;});await delay(500);}
async function go(p,id){
 await p.getByRole("button",{name:"설정",exact:true}).click();await p.getByLabel("둘러볼 구역").selectOption(id);await p.getByRole("button",{name:"이 구역으로 걸어가기"}).click();
 const target=layout.waypoints[id];
 await p.waitForFunction(([x,z])=>{const s=window.__MIND_GYM__.snapshot();return Math.hypot(s.position[0]-x,s.position[2]-z)<.75&&s.pathLength===0;},[target[0],target[2]],{timeout:40000});
 await delay(180);return state(p);
}
async function desktop(browser){
 const context=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1});const p=await context.newPage();
 p.on("pageerror",e=>report.errors.push(e.message));await ready(p);await delay(10000);const overview=await measure(p);await shot(p,"desktop-dollhouse");await enter(p);await delay(8000);
 const firstPerson=await measure(p);await shot(p,"desktop-first");
 report.desktop={overview,firstPerson};
 const clickTarget=[26,0,15.3];const screen=await p.evaluate(point=>window.__MIND_GYM__.project(point),clickTarget);await p.mouse.click(screen.x,screen.y);
 await p.waitForFunction(()=>Math.hypot(window.__MIND_GYM__.snapshot().position[0]-26,window.__MIND_GYM__.snapshot().position[2]-15.3)<.35&&window.__MIND_GYM__.snapshot().pathLength===0,null,{timeout:15000});
 const floorClick=await state(p);await shot(p,"floor-click");await p.keyboard.press("Escape");await p.waitForFunction(()=>!window.__MIND_GYM__.snapshot().locked);await delay(300);
 await p.locator("canvas").focus();const before=await state(p);await p.keyboard.down("a");try {await p.waitForFunction(([x,z])=>{const s=window.__MIND_GYM__.snapshot();return Math.hypot(s.position[0]-x,s.position[2]-z)>.5;},[before.position[0],before.position[2]],{timeout:8000});}finally{await p.keyboard.up("a");}const after=await state(p);
 if(Math.hypot(after.position[0]-before.position[0],after.position[2]-before.position[2])<.4)throw new Error("WASD 이동 실패");
 await p.keyboard.press("v");await delay(300);const third=await state(p);if(third.view!=="third")throw new Error("V 시점 전환 실패");await shot(p,"desktop-third");await p.keyboard.press("v");
 const visits=[];
 for(const id of layout.tour.filter(id=>id!=="entrance")){console.log("구역 이동",id);const arrived=await go(p,id);if(arrived.zone!==id)throw new Error(`구역 진입 불일치: ${id}/${arrived.zone}`);visits.push({id,position:arrived.position,zone:arrived.zone});if(["yoga","posing","cardio","free"].includes(id))await shot(p,`zone-${id}`);}
 await p.getByRole("button",{name:"설정",exact:true}).click();await p.getByLabel("화면 품질").selectOption("medium");await p.getByRole("button",{name:"설정",exact:true}).click();await delay(3000);const posingMedium=await measure(p,7000);await shot(p,"posing-medium");
 await p.getByRole("button",{name:"설정",exact:true}).click();await p.getByLabel("화면 품질").selectOption("low");await p.getByRole("button",{name:"설정",exact:true}).click();
 const framesDir=path.join(__dirname,"frames");fs.mkdirSync(framesDir,{recursive:true});
 await p.getByRole("button",{name:/전체 보기/}).click();await delay(300);await p.getByRole("button",{name:"입장하기",exact:true}).click();
 for(let i=0;i<16;i++){await p.screenshot({path:path.join(framesDir,`fly-${String(i).padStart(2,"0")}.png`)});await delay(120);}
 report.desktop={overview,firstPerson,floorClick,keyboardDistance:Math.hypot(after.position[0]-before.position[0],after.position[2]-before.position[2]),thirdPerson:third.view,visits,posingMedium};await context.close();
}
async function mobile(browser){
 const context=await browser.newContext({...devices["Pixel 7"],viewport:{width:375,height:812}});const p=await context.newPage();p.on("pageerror",e=>report.errors.push(e.message));await ready(p);await enter(p);await delay(10000);const performance=await measure(p);await shot(p,"mobile-first");
 const session=await context.newCDPSession(p);const before=await state(p);
 await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:70,y:610}]});await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:70,y:565}]});await delay(800);await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});const after=await state(p);
 const joystickDistance=Math.hypot(after.position[0]-before.position[0],after.position[2]-before.position[2]);if(joystickDistance<.4)throw new Error("모바일 조이스틱 실패");
 const yawBefore=after.yaw;await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:280,y:400}]});await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:330,y:410}]});await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});const drag=await state(p);if(Math.abs(drag.yaw-yawBefore)<.05)throw new Error("모바일 드래그 시점 실패");
 await p.getByRole("button",{name:/내 모습/}).tap();await delay(300);await shot(p,"mobile-third");
 report.mobile={performance,joystickDistance,dragYawDelta:drag.yaw-yawBefore};
 const target=[26.7,0,16];const screen=await p.evaluate(point=>window.__MIND_GYM__.project(point),target);console.log("모바일 탭",screen,await state(p));await p.touchscreen.tap(screen.x,screen.y);await p.waitForFunction(()=>Math.hypot(window.__MIND_GYM__.snapshot().position[0]-26.7,window.__MIND_GYM__.snapshot().position[2]-16)<.35&&window.__MIND_GYM__.snapshot().pathLength===0,null,{timeout:15000});const tap=await state(p);
 report.mobile={performance,joystickDistance,dragYawDelta:drag.yaw-yawBefore,tap,viewport:{width:375,height:812},device:"Pixel 7 Playwright 에뮬레이션"};await context.close();
}
(async()=>{let browser;try{browser=await chromium.launch({headless:true});await desktop(browser);console.log("desktop 완료");await mobile(browser);console.log("mobile 완료");}catch(e){report.errors.push(String(e.stack??e));process.exitCode=1;}finally{fs.writeFileSync(path.join(__dirname,"browser-report.json"),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await browser?.close();}})();
