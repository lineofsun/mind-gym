import { expect, test } from "@playwright/test";
import { resolve } from "node:path";

test("입구 근접 시점·랜딩 크기·WASD 및 터치 조작", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(180_000);
  const prefix = isMobile ? "375" : "1440";
  const capture = (name: string, fullPage = false) =>
    page.screenshot({
      path: resolve("../docs/qa/T12", `${prefix}-${name}.png`),
      fullPage,
    });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(
    () => window.__MIND_GYM__?.snapshot().ready,
    null,
    { timeout: 90_000 },
  );
  const world = page.getByTestId("mind-gym-world");
  await expect(world).toHaveAttribute("data-world-view", "third");
  await expect(world).toHaveAttribute("data-world-interactive", "false");
  const preview = await page.locator(".mg-landing-preview").boundingBox();
  const entry = await page.locator(".mg-entry").boundingBox();
  expect(preview).not.toBeNull();
  if (isMobile)
    expect(preview!.height / page.viewportSize()!.height).toBeCloseTo(0.45, 1);
  else {
    expect(preview!.y).toBeCloseTo(entry!.y, 0);
    expect(preview!.height).toBeGreaterThan(entry!.height - 70);
  }
  const initial = await page.evaluate(() => window.__MIND_GYM__!.snapshot());
  expect(initial.clickToMove).toBe(false);
  // 미리보기는 강제 포커스와 키 입력에도 움직이지 않습니다.
  await world
    .locator("canvas")
    .evaluate((el) => (el as HTMLCanvasElement).focus());
  await page.keyboard.press("KeyV");
  await page.keyboard.down("KeyW");
  await page.waitForTimeout(300);
  await page.keyboard.up("KeyW");
  expect(
    await page.evaluate(() => window.__MIND_GYM__!.snapshot().position),
  ).toEqual(initial.position);
  await expect(world).toHaveAttribute("data-world-view", "third");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const still = await page.evaluate(
    () => window.__MIND_GYM__!.snapshot().camera,
  );
  await page.waitForTimeout(300);
  expect(
    await page.evaluate(() => window.__MIND_GYM__!.snapshot().camera),
  ).toEqual(still);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator(".mg-wordmark").focus();
  await page.waitForTimeout(700);
  await capture("landing", true);
  await world
    .locator("canvas")
    .screenshot({
      path: resolve("../docs/qa/T12", `${prefix}-landing-room.png`),
    });

  if (isMobile)
    await page
      .locator(".mg-segmented-options label")
      .filter({ hasText: "여" })
      .click();
  await page
    .getByLabel("닉네임", { exact: false })
    .fill(`t12${isMobile ? "m" : "d"}${Date.now().toString(36).slice(-5)}`);
  await page
    .getByLabel("비밀번호 (필수)", { exact: true })
    .fill("demo-password-123");
  await page
    .getByLabel("비밀번호 확인", { exact: false })
    .fill("demo-password-123");
  await page.getByRole("checkbox", { name: "만 14세 이상입니다" }).check();
  await page.getByRole("button", { name: "MIND GYM 입장하기" }).click();
  await expect(page.locator(".mg-hud")).toBeVisible();
  await page.waitForFunction(
    () => {
      const s = window.__MIND_GYM__?.snapshot();
      return s?.ready && s.view === "third" && !s.flying;
    },
    null,
    { timeout: 90_000 },
  );
  await expect(world).toHaveAttribute("data-visitor-name", /^t12/);
  await expect(world).toHaveAttribute(
    "data-visitor-gender",
    isMobile ? "female" : "male",
  );
  await page.waitForTimeout(1500);
  await capture("entered");
  await world
    .locator("canvas")
    .screenshot({ path: resolve("../docs/qa/T12", `${prefix}-room.png`) });
  if (!isMobile)
    await page.screenshot({
      path: resolve("../docs/qa/T12/avatar-back.png"),
      clip: { x: 430, y: 280, width: 440, height: 540 },
    });
  const entered = await page.evaluate(() => window.__MIND_GYM__!.snapshot());
  expect(entered.position).toEqual([23, 0, 15.5]);
  expect(entered.yaw).toBeCloseTo((85 * Math.PI) / 180);
  expect(entered.camera.position[1]).toBeCloseTo(1.9, 1);
  expect(entered.camera.direction[0]).toBeLessThan(-0.9);
  expect(errors).toEqual([]);
  if (process.env.T12_PREVIEW_ONLY === "1") return;

  const canvas = world.locator("canvas");
  if (isMobile) {
    const joystick = await page.getByTestId("world-joystick").boundingBox();
    const x = joystick!.x + joystick!.width / 2,
      y = joystick!.y + joystick!.height / 2;
    const session = await page.context().newCDPSession(page);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: y - 55 }],
    });
    await page.waitForTimeout(750);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 265, y: 450 }],
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: 325, y: 450 }],
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } else {
    await canvas.focus();
    await page.keyboard.down("KeyW");
    await page.waitForTimeout(750);
    await page.keyboard.up("KeyW");
    await page.mouse.move(650, 450);
    await page.mouse.down();
    await page.mouse.move(730, 450, { steps: 8 });
    await page.mouse.up();
  }
  const moved = await page.evaluate(() => window.__MIND_GYM__!.snapshot());
  expect(entered.position[0] - moved.position[0]).toBeGreaterThan(0.25);
  expect(Math.abs(entered.yaw - moved.yaw)).toBeGreaterThan(0.05);
  await page
    .getByRole("button", { name: "1인칭 시점 선택", exact: true })
    .click();
  await expect(world).toHaveAttribute("data-world-view", "first");
  await capture("first-person");
  await page
    .getByRole("button", { name: "근접 시점 선택", exact: true })
    .click();
  await expect(world).toHaveAttribute("data-world-view", "third");
  if (isMobile) {
    const session = await page.context().newCDPSession(page);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [
        { x: 180, y: 460, id: 1 },
        { x: 280, y: 460, id: 2 },
      ],
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        { x: 175, y: 460, id: 1 },
        { x: 285, y: 460, id: 2 },
      ],
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        { x: 80, y: 460, id: 1 },
        { x: 350, y: 460, id: 2 },
      ],
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect
      .poll(() => page.evaluate(() => window.__MIND_GYM__!.snapshot().zoom))
      .toBeLessThan(2);
  }
  await page.mouse.move(isMobile ? 275 : 1000, 450);
  await page.mouse.wheel(0, -10000);
  await expect
    .poll(() => page.evaluate(() => window.__MIND_GYM__!.snapshot().zoom))
    .toBe(1.5);
  await capture("zoom-min");
  await page.mouse.wheel(0, 10000);
  await expect
    .poll(() => page.evaluate(() => window.__MIND_GYM__!.snapshot().zoom))
    .toBe(6);
  await capture("zoom-max");
  await page.getByRole("button", { name: /전체 지도/ }).click();
  await expect(world).toHaveAttribute("data-world-view", "dollhouse");
  expect(errors).toEqual([]);
  await info.attach("camera-and-movement", {
    body: JSON.stringify({ entered, moved }, null, 2),
    contentType: "application/json",
  });
});
