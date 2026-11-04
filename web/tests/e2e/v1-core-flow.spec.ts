/**
 * V1 핵심 흐름 E2E(마스터 §13 P1·§14): 가입 → 입장(T02 월드) → 이동 → 기구 선택 → 기구 패널(T08)
 * → 시연 보기(T09V MachineSim demo) → 체험하기(experience).
 *
 * 월드 이동·기구 선택은 개발 서버 전용 진단 객체 `window.__MIND_GYM__`(T02, 프로덕션에서는 제거)로
 * 결정적으로 수행한다(실제 마우스 경로 이동은 T02 QA 스크립트와 world-preview.spec에서 확인).
 */
import { expect, test, type Page } from "@playwright/test";

async function signup(page: Page, nickname: string) {
  await page.goto("/");
  await page.getByLabel("닉네임", { exact: false }).fill(nickname);
  await page.getByLabel("비밀번호 (필수)", { exact: true }).fill("demo-password-123");
  await page.getByLabel("비밀번호 확인", { exact: false }).fill("demo-password-123");
  await page.getByRole("checkbox", { name: "만 14세 이상입니다" }).check();
  await page.getByRole("button", { name: "MIND GYM 입장하기" }).click();
  await expect(page.locator(".mg-hud")).toBeVisible();
}

test.describe("V1 핵심 흐름", () => {
  test("입장 → 이동 → 기구 → 시연 → 체험", async ({ page }) => {
    test.setTimeout(180_000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await signup(page, `v1core${Date.now().toString(36).slice(-5)}`);

    // 입장: HUD 아래에 T02 월드가 뜨고 준비(내비메시)가 끝난다
    const world = page.getByTestId("mind-gym-world");
    await expect(world).toBeVisible();
    await page.waitForFunction(() => window.__MIND_GYM__?.snapshot().ready === true, null, {
      timeout: 120_000,
      polling: 200,
    });
    await page.waitForFunction(
      () => {
        const s = window.__MIND_GYM__!.snapshot();
        return s.view === "first" && !s.flying;
      },
      null,
      { timeout: 60_000 },
    );

    // 이동: 하체 Zone으로 걸어가기(Recast 경로)
    const start = await page.evaluate(() => window.__MIND_GYM__!.snapshot().position);
    expect(await page.evaluate(() => window.__MIND_GYM__!.navigateTo("lower"))).toBe(true);
    await page.waitForFunction(
      ([x, z]) => {
        const s = window.__MIND_GYM__!.snapshot();
        return s.pathLength === 0 && Math.hypot(s.position[0] - x, s.position[2] - z) > 2;
      },
      [start[0], start[2]] as [number, number],
      { timeout: 60_000 },
    );

    // 기구 선택 → T08 기구 패널이 레그 프레스로 열린다
    expect(await page.evaluate(() => window.__MIND_GYM__!.selectEquipment("leg_press_01"))).toBe(true);
    const dialog = page.getByRole("dialog", { name: "기구 정보", exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "레그 프레스", exact: true })).toBeVisible();

    // 시연 보기: MachineSim demo가 패널 안에서 돈다
    await dialog.getByRole("tab", { name: "시연 보기" }).click();
    const sim = dialog.getByTestId("machine-sim");
    await expect(sim).toHaveAttribute("data-mode", "demo");
    await expect(dialog.locator('canvas[data-rig-ready="leg_press"]')).toBeVisible({ timeout: 30_000 });
    await expect(dialog.getByTestId("sim-caption")).not.toBeEmpty({ timeout: 10_000 });

    // 체험하기: experience 모드와 홀드 입력이 준비된다
    await dialog.getByRole("tab", { name: "체험하기" }).click();
    await expect(dialog.getByTestId("machine-sim")).toHaveAttribute("data-mode", "experience");
    await expect(dialog.getByTestId("hold-button")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("문의 목 흐름: 새 문의 작성 → PIN 설정 → 접수 → PIN 열람", async ({ page }) => {
    test.setTimeout(120_000);
    await signup(page, `v1inq${Date.now().toString(36).slice(-5)}`);
    await page.getByRole("button", { name: /^문의(?: \d+)? 열기$/ }).click();
    const dialog = page.getByRole("dialog", { name: "문의", exact: true });
    await expect(dialog).toBeVisible();
    const content = "스쿼트를 처음 배우는데 무릎이 불편해요. 어떻게 시작하면 좋을까요?";
    await dialog.getByRole("button", { name: "새 문의 작성" }).click();
    await dialog.getByLabel("문의 내용", { exact: false }).fill(content);
    await dialog.getByRole("button", { name: "PIN 설정으로 계속" }).click();
    await dialog.getByLabel("열람 PIN (필수)", { exact: true }).fill("0123");
    await dialog.getByLabel("열람 PIN 확인", { exact: false }).fill("0123");
    await dialog.getByRole("button", { name: "체험 문의 접수하기" }).click();
    await expect(dialog.getByRole("heading", { name: "문의가 접수됐어요" })).toBeVisible();
    // 목록으로 돌아가 PIN으로 열람(잘못된 PIN은 거절)
    await dialog.getByRole("button", { name: "PIN으로 열기", exact: true }).click();
    await dialog.getByLabel("문의 열람 PIN", { exact: false }).fill("9999");
    await dialog.getByRole("button", { name: "내용과 답변 열기" }).click();
    await expect(dialog.getByRole("alert").first()).toBeVisible();
    await dialog.getByLabel("문의 열람 PIN", { exact: false }).fill("0123");
    await dialog.getByRole("button", { name: "내용과 답변 열기" }).click();
    await expect(dialog.getByText(content, { exact: true })).toBeVisible();
  });
});
