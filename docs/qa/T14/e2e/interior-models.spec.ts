import { test, expect } from "../../../../web/node_modules/@playwright/test/index.js";

test("공개 장비 18종 로드 후 실제 러닝머신 클릭이 기존 장비 ID를 선택합니다", async ({page,isMobile}) => {
  test.setTimeout(150000);
  await page.goto('/dev/npc');
  await page.waitForFunction(()=>{
    const app=window as unknown as {__MIND_GYM__?:{snapshot:()=>{ready:boolean}},__MIND_GYM_INTERIOR_QA__?:{snapshot:()=>{loaded:number,expected:number}}};
    const models=app.__MIND_GYM_INTERIOR_QA__?.snapshot();
    return app.__MIND_GYM__?.snapshot().ready && models?.loaded===18 && models.expected===18;
  },null,{timeout:120000});
  await page.evaluate(()=>{
    (window as unknown as {__MIND_GYM_NPC__:{movePlayer:(point:number[])=>void}}).__MIND_GYM_NPC__.movePlayer([3.625,0,5.2]);
  });
  await page.getByTestId('mind-gym-world').evaluate(el=>{
    let fiber=(el as unknown as Record<string,any>)[Object.keys(el).find(k=>k.startsWith('__reactFiber'))!];
    while(fiber){const v=fiber.memoizedProps?.value;if(v?.runtime?.position&&v?.store){v.runtime.yaw=0;v.runtime.pitch=-.45;v.runtime.zoom=3;v.store.setState({view:'first'});break;}fiber=fiber.return;}
  });
  await page.waitForTimeout(3000);
  const point=await page.evaluate(()=>{
    return (window as unknown as {__MIND_GYM__:{project:(point:number[])=>{x:number,y:number}}}).__MIND_GYM__.project([3.625,.13,3.65]);
  });
  expect(point.x).toBeGreaterThan(0);expect(point.y).toBeGreaterThan(0);
  expect(point.x).toBeLessThan(page.viewportSize()!.width);expect(point.y).toBeLessThan(page.viewportSize()!.height);
  if(isMobile) await page.touchscreen.tap(point.x,point.y);
  else await page.mouse.click(point.x,point.y);
  await expect.poll(()=>page.evaluate(()=>(window as unknown as {__MIND_GYM__:{snapshot:()=>{selected:string|null}}}).__MIND_GYM__.snapshot().selected)).toBe('treadmill_12');
});
