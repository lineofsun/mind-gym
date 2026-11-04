import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import lowerRoutine from "../../content/routines/persona-lower_lover-4d.json";

test.setTimeout(90_000);
const output = path.resolve("../docs/qa/T08b");

async function signup(page: Page) {
  await page.goto("/");
  await page
    .getByLabel("닉네임", { exact: false })
    .fill(`B${Date.now().toString().slice(-9)}`);
  await page
    .getByLabel("비밀번호 (필수)", { exact: true })
    .fill("beta-test-password");
  await page
    .getByLabel("비밀번호 확인", { exact: false })
    .fill("beta-test-password");
  await page.getByRole("checkbox", { name: "만 14세 이상입니다" }).check();
  await page.getByRole("button", { name: "MIND GYM 입장하기" }).click();
  await expect(page.locator(".mg-hud")).toBeVisible();
}

async function evidence(page: Page, name: string) {
  await mkdir(output, { recursive: true });
  const result = await new AxeBuilder({ page }).analyze();
  await writeFile(
    path.join(output, `${name}-axe.json`),
    JSON.stringify(
      { viewport: page.viewportSize(), violations: result.violations },
      null,
      2,
    ),
  );
  await page.screenshot({
    path: path.join(output, `${name}.png`),
    fullPage: false,
  });
  expect(result.violations).toEqual([]);
}

test("PC Medium·휴대폰 Low 기본과 간편 보기 설정이 새로고침 후 유지된다", async ({
  page,
}, testInfo) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", {
      configurable: true,
      value: 8,
    });
    Object.defineProperty(navigator, "hardwareConcurrency", {
      configurable: true,
      value: 8,
    });
  });
  await signup(page);
  const phone = testInfo.project.name === "mobile-chromium";
  await expect(page.getByTestId("graphics-surface")).toHaveAttribute(
    "data-graphics-tier",
    phone ? "low" : "medium",
  );
  await page.getByRole("button", { name: "설정 열기", exact: true }).click();
  await page
    .getByRole("combobox", { name: "그래픽 품질", exact: false })
    .selectOption("low");
  await page
    .getByRole("combobox", { name: "화면 방식", exact: false })
    .selectOption("simple");
  await evidence(page, `settings-${page.viewportSize()!.width}`);
  await page.getByRole("button", { name: "설정 닫기", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "간편 보기", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("graphics-surface")).toHaveAttribute(
    "data-view-mode",
    "simple",
  );
  await expect(page.getByTestId("graphics-surface")).toHaveAttribute(
    "data-graphics-tier",
    "low",
  );
  await evidence(page, `simple-${page.viewportSize()!.width}`);
});

test("WebGL이 없어도 가입·자동 출석·문의 패널을 사용할 수 있다", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      ...args: unknown[]
    ) {
      if (
        kind === "webgl2" ||
        kind === "webgl" ||
        kind === "experimental-webgl"
      )
        return null;
      return original.apply(this, [kind, ...args] as Parameters<
        typeof original
      >);
    } as typeof original;
  });
  await signup(page);
  await expect(page.getByTestId("graphics-surface")).toHaveAttribute(
    "data-view-mode",
    "simple",
  );
  await expect(page.locator("canvas")).toHaveCount(0);
  await page
    .getByRole("button", { name: "기록과 안내 메뉴 열기", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "메뉴", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "메뉴 닫기", exact: true }).click();
  await page.getByRole("button", { name: "출석 열기", exact: true }).click();
  // 자동 출석의 증거: HUD 알림("오늘 출석 완료", 5초 뒤 사라짐)이 아니라 출석 패널의 연속 출석 일수(≥1)를 본다(V1).
  await expect(
    page
      .getByRole("dialog", { name: "출석", exact: true })
      .locator("strong", { hasText: /^[1-9][0-9]*일$/ })
      .first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "출석 닫기", exact: true }).click();
  await page.getByRole("button", { name: "문의 열기", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "새 문의 작성", exact: true }),
  ).toBeVisible();
  await evidence(page, `no-webgl-inquiry-${page.viewportSize()!.width}`);
});

test("D9 루틴 처방이 기본 초급에서 중급으로 선택한 경력을 따라 바뀐다", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== "desktop-chromium",
    "동일 콘텐츠 검증 중복 제외",
  );
  await page.addInitScript(() =>
    localStorage.setItem(
      "mind-gym.graphics.v1",
      JSON.stringify({ quality: "low", view: "simple" }),
    ),
  );
  await signup(page);
  await page.evaluate(() =>
    window.dispatchEvent(
      new CustomEvent("mindgym:npc-action", {
        detail: { type: "honeyram", action: "routines" },
      }),
    ),
  );
  await page.getByLabel("루틴 이름 검색", { exact: false }).fill("하체");
  const card = page
    .getByRole("list", { name: "루틴 목록" })
    .locator("li")
    .filter({ hasText: lowerRoutine.nameKo })
    .first();
  await card.getByRole("button", { name: /루틴 보기/ }).click();
  await expect(
    page.getByRole("combobox", { name: "내 운동 경력", exact: false }),
  ).toHaveValue("beginner");
  await page
    .getByRole("combobox", { name: "주차 선택", exact: true })
    .selectOption("2");
  await expect(
    page.getByText("남길 수 있는 반복 수(RIR): 1", { exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("combobox", { name: "내 운동 경력", exact: false })
    .selectOption("intermediate");
  await expect(
    page.getByText("남길 수 있는 반복 수(RIR): 1", { exact: true }),
  ).toHaveCount(9);
  await evidence(page, "routine-level-1440");
});
