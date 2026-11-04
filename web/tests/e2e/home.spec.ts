import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("홈에서 WebGL 장면을 표시하고 회전과 동작 줄이기를 지원한다", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("/dev/smoke");
  await expect(page.getByRole("heading", { name: "MIND GYM" })).toBeVisible();

  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible();
  await expect
    .poll(() =>
      canvas.evaluate((element) => {
        if (!(element instanceof HTMLCanvasElement)) return false;
        const context = element.getContext("webgl2");
        return context !== null && !context.isContextLost();
      }),
    )
    .toBe(true);

  await page.getByRole("button", { name: "회전 멈추기" }).click();
  const pausedFrame = await canvas.screenshot();
  expect((await canvas.screenshot()).equals(pausedFrame)).toBe(true);
  await page.getByRole("button", { name: "회전 재생" }).click();
  await expect
    .poll(async () => !(await canvas.screenshot()).equals(pausedFrame))
    .toBe(true);
  await page.getByRole("button", { name: "회전 멈추기" }).click();

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);

  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(accessibility.violations).toEqual([]);

  await page.screenshot({
    path: testInfo.outputPath("home.png"),
    fullPage: true,
  });

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(
    page.getByRole("button", { name: "화면 움직임 줄이기 사용 중" }),
  ).toBeDisabled();
  await page.reload();
  await expect(canvas).toBeVisible();
  await expect(
    page.getByRole("button", { name: "화면 움직임 줄이기 사용 중" }),
  ).toBeDisabled();
  const reducedMotionFrame = await canvas.screenshot();
  expect((await canvas.screenshot()).equals(reducedMotionFrame)).toBe(true);
  expect(errors).toEqual([]);
});
