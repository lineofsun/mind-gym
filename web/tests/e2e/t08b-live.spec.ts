import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

test.use({ viewport: { width: 375, height: 900 }, isMobile: false });
test.setTimeout(90_000);
test.skip(
  process.env.NEXT_PUBLIC_API_MODE !== "live",
  "live 어댑터용 별도 서버 실행에서만 검사",
);
const evidence = path.resolve("../docs/qa/T08b");
const recoveryCode = "TESTCode_123";
const renewedCode = "NEW-Code_456";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "mind-gym.graphics.v1",
      JSON.stringify({ view: "simple", quality: "low" }),
    ),
  );
  // Exercise the real browser adapter against HTTP fixtures, never a real account/DB.
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (!["127.0.0.1", "localhost"].includes(url.hostname))
      return route.abort();
    if (url.pathname === "/api/auth/session")
      return route.fulfill({ json: null });
    if (url.pathname.startsWith("/api/"))
      return route.fulfill({
        status: 503,
        json: {
          error: {
            code: "STORAGE_READ",
            message: "테스트에서 허용되지 않은 API",
          },
        },
      });
    return route.continue();
  });
});

async function verifyNotice(page: Page, code: string, name: string) {
  const notice = page.getByRole("dialog", {
    name: "복구 코드를 저장해 주세요",
    exact: true,
  });
  await expect(notice).toBeVisible();
  await expect(
    notice.getByLabel("나의 복구 코드", { exact: false }),
  ).toHaveValue(code);
  await page.keyboard.press("Escape");
  await expect(notice).toBeVisible();
  await mkdir(evidence, { recursive: true });
  const result = await new AxeBuilder({ page }).analyze();
  await writeFile(
    path.join(evidence, `${name}-axe.json`),
    JSON.stringify(
      { viewport: page.viewportSize(), violations: result.violations },
      null,
      2,
    ),
  );
  await page.screenshot({
    path: path.join(evidence, `${name}.png`),
    mask: [notice.getByLabel("나의 복구 코드", { exact: false })],
  });
  expect(result.violations).toEqual([]);
  await notice
    .getByRole("checkbox", { name: "복구 코드를 안전한 곳에 저장했어요" })
    .check();
  await notice.getByRole("button", { name: "저장했어요", exact: true }).click();
  await expect(notice).toHaveCount(0);
}

test("live 가입 뒤 자동로그인에 실패해도 복구 코드를 저장할 수 있다", async ({
  page,
}) => {
  let signup: Record<string, unknown> | undefined;
  await page.route("**/api/auth/signup", async (route) => {
    signup = route.request().postDataJSON();
    await route.fulfill({
      json: {
        id: "aefc4bb6-bfc0-4cc7-983b-955b6ffea576",
        nickname: "실서버연결",
        gender: "male",
        recoveryCode,
        authenticated: false,
      },
    });
  });
  await page.goto("/");
  await page.getByLabel("닉네임", { exact: false }).fill("실서버연결");
  await page
    .getByLabel("비밀번호 (필수)", { exact: true })
    .fill("live-fixture-password");
  await page
    .getByLabel("비밀번호 확인", { exact: false })
    .fill("live-fixture-password");
  await page.getByRole("checkbox", { name: "만 14세 이상입니다" }).check();
  await page.getByRole("button", { name: "MIND GYM 입장하기" }).click();
  await verifyNotice(page, recoveryCode, "live-signup-recovery-375");
  expect(signup).toMatchObject({ nickname: "실서버연결", ageConfirmed: true });
  await expect(page.locator(".mg-hud")).toHaveCount(0);
  expect(
    await page.evaluate(() => localStorage.getItem("mind-gym.demo.client.v1")),
  ).toBeNull();
});

test("live 초기 세션 조회가 실패해도 복구 후 새 코드를 안내하고 로그인 화면으로 돌아온다", async ({
  page,
}) => {
  let recovery: Record<string, unknown> | undefined;
  let finishRecovery!: () => void;
  const recoveryPending = new Promise<void>((resolve) => {
    finishRecovery = resolve;
  });
  await page.route("**/api/auth/session", async (route) => {
    await route.fulfill({
      status: 503,
      json: {
        error: {
          code: "STORAGE_READ",
          message: "세션 연결을 잠시 확인할 수 없어요.",
        },
      },
    });
  });
  await page.route("**/api/auth/recover", async (route) => {
    recovery = route.request().postDataJSON();
    await recoveryPending;
    await route.fulfill({
      json: { recovered: true, recoveryCode: renewedCode },
    });
  });
  const sessionResponse = page.waitForResponse(
    (response) => new URL(response.url()).pathname === "/api/auth/session",
  );
  await page.goto("/");
  expect((await sessionResponse).status()).toBe(503);
  await page
    .getByRole("button", {
      name: "다시 오셨나요? 닉네임으로 입장",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "복구 코드로 비밀번호 재설정", exact: true })
    .click();
  const recoveryForm = page.getByTestId("recovery-code-form");
  await expect(recoveryForm).toBeVisible();
  await recoveryForm.getByLabel("닉네임", { exact: false }).fill("실서버연결");
  await recoveryForm
    .getByLabel("복구 코드 (필수)", { exact: true })
    .fill(recoveryCode);
  await recoveryForm
    .getByLabel("새 비밀번호 (필수)", { exact: true })
    .fill("renewed-fixture-password");
  await recoveryForm
    .getByLabel("새 비밀번호 확인", { exact: false })
    .fill("renewed-fixture-password");
  try {
    await recoveryForm
      .getByRole("button", { name: "비밀번호 재설정", exact: true })
      .click();
    await expect(
      page.getByRole("dialog", {
        name: "내 속도로 시작하는 운동.",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "디자인 둘러보기", exact: false }),
    ).toHaveCount(0);
  } finally {
    finishRecovery();
  }
  await verifyNotice(page, renewedCode, "live-renewed-recovery-375");
  expect(recovery).toEqual({
    nickname: "실서버연결",
    recoveryCode,
    password: "renewed-fixture-password",
  });
  await expect(
    page.getByRole("heading", { name: "다시 만나 반가워요." }),
  ).toBeVisible();
  await expect(page.locator(".mg-hud")).toHaveCount(0);
  expect(
    await page.evaluate(() => localStorage.getItem("mind-gym.demo.client.v1")),
  ).toBeNull();
});
