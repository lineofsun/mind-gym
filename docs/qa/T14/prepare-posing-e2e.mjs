import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
const folder = 'docs/qa/T14/e2e';
mkdirSync(folder, {recursive:true});
const original = readFileSync('web/tests/e2e/posing-room.spec.ts','utf8');
// Keep pixel/pose assertions; initialize the north-facing camera explicitly after T12 changed entry yaw.
const copy = original
  .replace('from "@playwright/test"', 'from "../../../../web/node_modules/@playwright/test/index.js"')
  .replace('resolve("../docs/qa/T07")', 'resolve("../docs/qa/T14/posing-e2e")')
  .replace('  await page.evaluate(() => {\n    const app = window as unknown as Qa;', `  await page.getByTestId("mind-gym-world").evaluate((el) => {
    let fiber = (el as unknown as Record<string, any>)[Object.keys(el).find(k => k.startsWith("__reactFiber"))!];
    while (fiber) { const v = fiber.memoizedProps?.value; if (v?.runtime?.position && v?.store) { v.runtime.yaw = 0; v.runtime.pitch = 0; break; } fiber = fiber.return; }
  });
  await page.evaluate(() => {
    const app = window as unknown as Qa;`)
  .replace('  await expect(\n    page.getByRole("button", { name: /거울 앞 포징 체험/ }),', '  await page.waitForTimeout(12000);\n  console.log("T14 navigation", await page.evaluate(() => (window as unknown as Qa).__MIND_GYM__.snapshot()));\n  await expect(\n    page.getByRole("button", { name: /거울 앞 포징 체험/ }),')
  .replace('Chromium SwiftShader (소프트웨어 WebGL)', 'Chromium ANGLE D3D11 (GPU)');
// T12 unmounts the room layer outside; retain the already-created scene inspector during the exit assertion.
const scoped = copy.replace('    app.__MIND_GYM_NPC__.movePlayer([23.5, 0, 16.7]);', '    const roomQa = app.__POSING_QA__;\n    app.__MIND_GYM_NPC__.movePlayer([23.5, 0, 16.7]);')
  .replace('const before = app.__POSING_QA__.snapshot().reflections;', 'const before = roomQa.snapshot().reflections;')
  .replace('return { before, after: app.__POSING_QA__.snapshot().reflections };', 'return { before, after: roomQa.snapshot().reflections };');
writeFileSync(`${folder}/posing-room.spec.ts`, scoped);
