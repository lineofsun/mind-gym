/**
 * T09 샌드박스 E2E: 스쿼트 시연 → 체험(레슨 6단계) 1세트 → 요약 카드.
 *
 * 작성만 하고 실행은 V4에서 한다(공유 폴더에서 Playwright 실행 금지).
 * 샌드박스 `/dev/sim`(Codex T09V 소유)에 대한 가정:
 *  - 기구 목록에서 "바벨 백스쿼트"를 고르면 시연이 시작되고, "체험하기" 버튼으로 체험 모드에 들어간다.
 *  - 홀드 입력은 Space 키 또는 "홀드" 버튼, 레슨 전진은 "다음" 버튼, 체크 항목은 checkbox 역할.
 *  - 요약 카드에는 "요약" 제목과 반복 수·템포 정확도·자세 팁, "운동기록에 저장" 버튼이 있다.
 * 셀렉터가 실제 구현과 다르면 V4에서 data-testid(`sim-hold`, `sim-next`, `sim-summary`)로 맞춘다.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const EXERCISE_KO = "바벨 백스쿼트";
const HOLD_BUTTON = /홀드|누르기|밀기|hold/i;

async function holdFor(page: Page, seconds: number) {
  const button = page.getByRole("button", { name: HOLD_BUTTON }).first();
  if (await button.isVisible().catch(() => false)) {
    await button.dispatchEvent("pointerdown");
    await page.waitForTimeout(seconds * 1000);
    await button.dispatchEvent("pointerup");
    return;
  }
  await page.keyboard.down("Space");
  await page.waitForTimeout(seconds * 1000);
  await page.keyboard.up("Space");
}

async function nextStep(page: Page) {
  const next = page.getByTestId("sim-next").or(page.getByRole("button", { name: /다음/ })).first();
  await expect(next).toBeEnabled();
  await next.click();
}

async function checkAllItems(page: Page) {
  const boxes = page.getByRole("checkbox");
  const count = await boxes.count();
  for (let i = 0; i < count; i += 1) {
    const box = boxes.nth(i);
    if (!(await box.isChecked())) await box.check();
  }
}

/** 백스쿼트 1회: 뗌 3초(하강) → 하단 0.5초 → 누름 1.5초(상승) */
async function squatRep(page: Page, first: boolean) {
  if (first) {
    await page.keyboard.down("Space");
    await page.waitForTimeout(300);
  }
  await page.keyboard.up("Space");
  await page.waitForTimeout(3500);
  await page.keyboard.down("Space");
  await page.waitForTimeout(1600);
}

test.describe("시연·체험 샌드박스", () => {
  test("스쿼트 시연에서 자막·속도·실수 고스트가 동작한다", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/dev/sim");
    await page.getByRole("button", { name: EXERCISE_KO }).or(page.getByText(EXERCISE_KO)).first().click();
    await expect(page.locator("canvas").first()).toBeVisible();

    // 단계 자막이 위상에 맞춰 바뀐다(setup → eccentric)
    await expect(page.getByText(/세이프티 바|내려가요|일어나요/)).toBeVisible({ timeout: 10_000 });

    // 0.5× 속도와 일시정지
    await page.getByRole("button", { name: /0\.5/ }).click();
    await page.getByRole("button", { name: /일시정지|멈추기|pause/i }).click();

    // 흔한 실수 고스트 비교 토글
    const mistake = page.getByRole("button", { name: /무릎이 안으로 모임/ }).or(page.getByLabel(/무릎이 안으로 모임/));
    await mistake.first().click();
    await expect(page.getByText(/무릎이 안으로 모임/)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("체험 모드 레슨 6단계를 끝내면 요약 카드가 뜬다", async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto("/dev/sim");
    await page.getByRole("button", { name: EXERCISE_KO }).or(page.getByText(EXERCISE_KO)).first().click();
    await page.getByRole("button", { name: /체험하기/ }).click();

    // ① 세팅 검증
    await expect(page.getByText(/세팅 검증/)).toBeVisible();
    await expect(page.getByText(/20kg|빈 봉/)).toBeVisible();
    await checkAllItems(page);
    await nextStep(page);

    // ② 브레이싱·호흡: 누른 채 들이마시고 떼며 내쉬기 × 2
    await expect(page.getByText(/브레이싱/)).toBeVisible();
    for (let i = 0; i < 2; i += 1) {
      await holdFor(page, 2.2);
      await page.waitForTimeout(1600);
    }
    await nextStep(page);

    // ③ 체크포인트 4개 확인(데모가 해당 위상에 멈춤)
    await expect(page.getByText(/체크포인트/)).toBeVisible();
    await checkAllItems(page);
    await nextStep(page);

    // ④ 템포 체험 1세트 × 5회(빈 봉 20kg)
    await expect(page.getByText(/템포 체험/)).toBeVisible();
    for (let rep = 0; rep < 5; rep += 1) await squatRep(page, rep === 0);
    await page.keyboard.up("Space");
    await expect(page.getByText(/5\s*회|5 \/ 5|5\/5/)).toBeVisible({ timeout: 10_000 });
    await nextStep(page);

    // ⑤ 흔한 실수 고스트 비교: 4종 모두 열람
    await expect(page.getByText(/실수/)).toBeVisible();
    for (const label of ["무릎이 안으로 모임", "벗 윙크", "굿모닝", "고개 젖힘"]) {
      await page.getByRole("button", { name: new RegExp(label) }).or(page.getByLabel(new RegExp(label))).first().click();
    }
    await nextStep(page);

    // ⑥ 요약 카드
    const summary = page.getByTestId("sim-summary").or(page.getByText(/결과 요약|요약 카드/).locator(".."));
    await expect(summary.first()).toBeVisible();
    await expect(page.getByText(/템포 정확도/)).toBeVisible();
    await expect(page.getByText(/자세 점수|자세 팁/)).toBeVisible();
    await expect(page.getByRole("button", { name: /운동기록에 저장|저장/ })).toBeVisible();

    const accessibility = await new AxeBuilder({ page }).analyze();
    expect(accessibility.violations).toEqual([]);
  });
});
