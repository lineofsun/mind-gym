import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
test.use({ isMobile: false, deviceScaleFactor: 1, actionTimeout: 15000 });
// Nine complete axe scans per viewport share the worker with screenshot capture.
test.setTimeout(240_000);
const out = path.resolve("../docs/qa/T08");
const aiConsentLabel = "외부 AI 처리에 동의합니다 (필수)";
async function signup(page: Page, nickname: string, verifyAgeGate = false) {
  await page.goto("/");
  await page.getByLabel("닉네임", { exact: false }).fill(nickname);
  await page
    .getByLabel("비밀번호 (필수)", { exact: true })
    .fill("demo-password-123");
  await page
    .getByLabel("비밀번호 확인", { exact: false })
    .fill("demo-password-123");
  const ageConfirmed = page.getByRole("checkbox", {
    name: "만 14세 이상입니다",
  });
  if (verifyAgeGate) {
    await expect(ageConfirmed).not.toBeChecked();
    await page.getByRole("button", { name: "MIND GYM 입장하기" }).click();
    expect(
      await ageConfirmed.evaluate(
        (element) => (element as HTMLInputElement).validity.valueMissing,
      ),
    ).toBe(true);
    await expect(page.locator(".mg-hud")).not.toBeVisible();
  }
  await ageConfirmed.check();
  await page.getByRole("button", { name: "MIND GYM 입장하기" }).click();
  await expect(page.locator(".mg-hud")).toBeVisible();
}
async function openPanel(page: Page, label: string) {
  await page
    .getByRole("button", { name: new RegExp(`^${label}(?: \\d+)? 열기$`) })
    .click();
  await expect(
    page.getByRole("dialog", { name: label, exact: true }),
  ).toBeVisible();
}
async function closePanel(page: Page, label: string) {
  await page
    .getByRole("button", { name: `${label} 닫기`, exact: true })
    .click();
}
async function openHoneyram(page: Page) {
  await openPanel(page, "메뉴");
  await page
    .getByRole("dialog", { name: "메뉴", exact: true })
    .getByRole("button", { name: "하니램봇 안내", exact: true })
    .click();
  await expect(page.getByTestId("honeyram-panel")).toBeVisible();
}
async function submitInquiryPin(page: Page) {
  await page.getByLabel("열람 PIN (필수)", { exact: true }).fill("0123");
  await page.getByLabel("열람 PIN 확인", { exact: false }).fill("0123");
  await page.getByRole("button", { name: "체험 문의 접수하기" }).click();
  await expect(
    page.getByRole("heading", { name: "문의가 접수됐어요" }),
  ).toBeVisible();
}
type DemoAnswerFixture = {
  aiConsent: boolean;
  answerSource: "ai";
  answerVersion: number;
  reviewStatus: "unreviewed" | "edited" | "retracted";
  status: "answered" | "updated" | "revoked";
  answeredAt: string;
  answer: string;
  reviewerName?: string;
};
async function setDemoAnswer(
  page: Page,
  code: string,
  patch: DemoAnswerFixture,
) {
  // This fixture modifies the existing local demo record; no server or AI runs.
  await page.evaluate(
    ({ inquiryCode, answer }) => {
      const key = "mind-gym.demo.client.v1";
      const raw = localStorage.getItem(key);
      if (!raw) throw new Error("체험 저장소가 없습니다.");
      const state = JSON.parse(raw) as {
        sessionUserId: string;
        users: Record<string, { inquiries: { code: string }[] }>;
      };
      const inquiry = state.users[state.sessionUserId]?.inquiries.find(
        (item) => item.code === inquiryCode,
      );
      if (!inquiry) throw new Error("답변을 넣을 체험 문의가 없습니다.");
      Object.assign(inquiry, answer);
      localStorage.setItem(key, JSON.stringify(state));
    },
    { inquiryCode: code, answer: patch },
  );
}
async function reloadAndOpenInquiry(page: Page) {
  await page.reload();
  await expect(page.locator(".mg-hud")).toBeVisible();
  await openPanel(page, "문의");
  await page.getByRole("button", { name: /PIN으로 열기/ }).click();
}
async function unlockInquiry(page: Page) {
  await page.getByLabel("문의 열람 PIN", { exact: false }).fill("0123");
  await page.getByRole("button", { name: "내용과 답변 열기" }).click();
  await expect(
    page.getByRole("heading", { name: "문의와 답변", exact: true }),
  ).toBeVisible();
}
async function createInquiry(page: Page, content: string) {
  await page.getByRole("button", { name: "새 문의 작성" }).click();
  await page.getByLabel("문의 내용", { exact: false }).fill(content);
  await page.getByRole("button", { name: "PIN 설정으로 계속" }).click();
  await submitInquiryPin(page);
  await page.getByRole("button", { name: "PIN으로 열기", exact: true }).click();
}
for (const width of [375, 768, 1024, 1440]) {
  test(`T08 기록·문의·안내 ${width}px`, async ({ page }, info) => {
    test.skip(
      info.project.name !== "desktop-chromium",
      "한 프로젝트에서 4폭 행렬 실행",
    );
    await page.setViewportSize({ width, height: 1000 });
    await mkdir(out, { recursive: true });
    const errors: string[] = [],
      externalRequests: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    // V1: 검증 설정(playwright.v1.config.ts)은 다른 포트를 쓰므로 프로젝트 baseURL의 origin을 기준으로 한다.
    const origin = new URL(
      (info.project.use.baseURL as string | undefined) ?? "http://127.0.0.1:3100",
    ).origin;
    page.on("request", (request) => {
      if (/^https?:/.test(request.url()) && !request.url().startsWith(origin))
        externalRequests.push(request.url());
    });
    await page.addInitScript(() =>
      window.addEventListener("mind-gym:navigate-to-equipment", (event) =>
        sessionStorage.setItem(
          "t08-route",
          JSON.stringify((event as CustomEvent).detail),
        ),
      ),
    );
    async function audit(name: string) {
      await page.evaluate(() => document.fonts.ready);
      const panel = page.locator("#hud-activity-panel");
      if (await panel.count())
        await panel.evaluate((element) => (element.scrollTop = 0));
      const result = await new AxeBuilder({ page }).analyze();
      await writeFile(
        path.join(out, `${name}-${width}-axe.json`),
        JSON.stringify(
          { viewport: { width, height: 1000 }, violations: result.violations },
          null,
          2,
        ),
      );
      expect(
        result.violations.filter((v) =>
          ["serious", "critical"].includes(v.impact ?? ""),
        ),
      ).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page.screenshot({
        path: path.join(out, `${name}-${width}.png`),
        fullPage: true,
      });
    }
    await signup(page, `기능${width}`, width === 375);
    await openPanel(page, "출석");
    await expect(page.getByText("1일", { exact: true }).first()).toBeVisible();
    await audit("attendance");
    await closePanel(page, "출석");
    await openPanel(page, "식단");
    await page.getByLabel("음식 이름", { exact: false }).fill("현미 식사");
    await page.getByLabel("칼로리 (kcal)", { exact: false }).fill("650");
    await page.getByLabel("탄수화물 (g)", { exact: false }).fill("80");
    await page.getByLabel("단백질 (g)", { exact: false }).fill("30");
    await page.getByLabel("지방 (g)", { exact: false }).fill("20");
    await page.getByLabel("물 (ml)", { exact: false }).fill("250");
    await page.getByRole("button", { name: "식단 저장", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "현미 식사", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "현미 식사 수정", exact: true })
      .click();
    await page.getByLabel("칼로리 (kcal)", { exact: false }).fill("600");
    await page.getByRole("button", { name: "식단 수정 저장" }).click();
    await expect(page.getByText("600 kcal", { exact: true })).toBeVisible();
    await page
      .getByRole("button", { name: "물 250 ml 기록", exact: true })
      .click();
    await expect(page.getByText("500 ml", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "물 삭제", exact: true }).click();
    await expect(page.getByText("250 ml", { exact: true })).toBeVisible();
    await audit("diet");
    await closePanel(page, "식단");
    await openPanel(page, "운동");
    await page.getByLabel("1세트 반복", { exact: false }).fill("5");
    await page.getByLabel("1세트 무게 kg", { exact: false }).fill("40");
    await page.getByRole("button", { name: "세트 추가", exact: true }).click();
    await page.getByLabel("운동 시간 (분)", { exact: false }).fill("20");
    await page.getByRole("button", { name: "운동 저장", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "바벨 백스쿼트", exact: true }),
    ).toBeVisible();
    await audit("workout");
    await closePanel(page, "운동");
    await openPanel(page, "문의");
    const inquiry = "처음 헬스장을 방문했을 때 기구를 고르는 방법이 궁금해요.";
    await createInquiry(page, inquiry);
    await expect(page.getByText(inquiry, { exact: true })).not.toBeVisible();
    await page.getByLabel("문의 열람 PIN", { exact: false }).fill("9999");
    await page.getByRole("button", { name: "내용과 답변 열기" }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await page.getByLabel("문의 열람 PIN", { exact: false }).fill("0123");
    await page.getByRole("button", { name: "내용과 답변 열기" }).click();
    await expect(page.getByText(inquiry, { exact: true })).toBeVisible();
    await audit("inquiry");
    await closePanel(page, "문의");
    await openPanel(page, "메뉴");
    await audit("growth");
    await page
      .getByRole("dialog", { name: "메뉴", exact: true })
      .getByRole("button", { name: "기구 살펴보기" })
      .click();
    await expect(page.getByRole("dialog", { name: "기구 정보" })).toBeVisible();
    await audit("equipment");
    await page.getByRole("tab", { name: "출처", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "자료와 검토 상태" }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "체험하기", exact: true }).click();
    await expect(
      page.locator('[data-machine-sim-slot="experience"]'),
    ).toBeVisible();
    await page.getByRole("button", { name: "이 기구 위치 안내" }).click();
    await expect
      .poll(() => page.evaluate(() => sessionStorage.getItem("t08-route")))
      .toContain("back_squat");
    await closePanel(page, "기구 정보");
    await openPanel(page, "메뉴");
    await page
      .getByRole("dialog", { name: "메뉴", exact: true })
      .getByRole("button", { name: "하니램봇 안내", exact: true })
      .click();
    await expect(page.getByTestId("honeyram-panel")).toBeVisible();
    await expect(page.getByTestId("honeyram-panel")).toContainText("AI GUIDE");
    await expect(page.getByTestId("honeyram-availability")).toContainText(
      "답변 준비 중(대기열)",
    );
    await audit("honeyram");
    await page
      .getByRole("button", { name: "추천 루틴 보기", exact: true })
      .click();
    await expect(
      page.getByRole("region", { name: "작성된 루틴 탐색" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: /^루틴 보기 / })
      .first()
      .click();
    await audit("routine");
    await page.evaluate(() => sessionStorage.removeItem("t08-route"));
    await page
      .getByRole("button", { name: /^위치 안내/ })
      .first()
      .click();
    await expect
      .poll(() => page.evaluate(() => sessionStorage.getItem("t08-route")))
      .not.toBeNull();
    await closePanel(page, "하니램봇");
    await openPanel(page, "메뉴");
    await page
      .getByRole("dialog", { name: "메뉴", exact: true })
      .getByRole("button", { name: "유산소 홀로그램", exact: true })
      .click();
    await expect(page.getByTestId("honeyram-panel")).toHaveAttribute(
      "data-mode",
      "ai_honeyram_holo",
    );
    await page
      .getByRole("button", { name: "식단 설계 요청", exact: true })
      .click();
    await page
      .getByLabel("목표 (선택)", { exact: true })
      .fill("규칙적인 식사 기록");
    await page
      .getByRole("combobox", {
        name: "주당 운동 가능한 일수 (선택)",
        exact: true,
      })
      .selectOption("3");
    await page
      .getByLabel("평소 식습관 (선택)", { exact: true })
      .fill("아침 식사를 자주 거릅니다.");
    const aiConsent = page.getByRole("checkbox", { name: aiConsentLabel });
    await expect(aiConsent).not.toBeChecked();
    await aiConsent.check();
    await audit("design-request");
    await page.getByRole("button", { name: "PIN 설정으로 계속" }).click();
    await submitInquiryPin(page);
    await closePanel(page, "문의");
    await page.reload();
    await expect(page.locator(".mg-hud")).toBeVisible();
    await openPanel(page, "식단");
    await expect(
      page.getByRole("heading", { name: "현미 식사", exact: true }),
    ).toBeVisible();
    expect(errors).toEqual([]);
    expect(externalRequests).toEqual([]);
  });
}
test("D10 AI 처리에 동의하지 않아도 관리자 직접 답변으로 접수할 수 있다", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop-chromium");
  await page.setViewportSize({ width: 375, height: 1000 });
  await signup(page, "사람답변경로");
  await openHoneyram(page);
  await page
    .getByRole("button", { name: "식단 설계 요청", exact: true })
    .click();

  const aiConsent = page.getByRole("checkbox", { name: aiConsentLabel });
  await expect(aiConsent).not.toBeChecked();
  await expect(
    page.getByRole("radio", { name: "AI 답변 요청", exact: true }),
  ).toBeChecked();
  await expect(
    page.getByRole("link", { name: /^개인정보 처리방침/ }),
  ).toHaveAttribute("href", "/privacy");
  await page.getByRole("button", { name: "PIN 설정으로 계속" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "동의" }),
  ).toBeVisible();
  await expect(
    page.getByLabel("열람 PIN (필수)", { exact: true }),
  ).not.toBeVisible();

  await page
    .getByRole("radio", { name: "관리자가 직접 답변", exact: true })
    .check();
  await page.getByRole("button", { name: "PIN 설정으로 계속" }).click();
  await submitInquiryPin(page);
  const code = (await page
    .getByTestId("inquiry-receipt-code")
    .textContent())!.trim();
  const saved = await page.evaluate((inquiryCode) => {
    const raw = localStorage.getItem("mind-gym.demo.client.v1");
    if (!raw) throw new Error("체험 저장소가 없습니다.");
    const state = JSON.parse(raw) as {
      sessionUserId: string;
      users: Record<
        string,
        { inquiries: { code: string; aiConsent?: boolean }[] }
      >;
    };
    const inquiry = state.users[state.sessionUserId]?.inquiries.find(
      (item) => item.code === inquiryCode,
    );
    if (!inquiry) throw new Error("접수한 문의가 저장되지 않았습니다.");
    return { aiConsent: inquiry.aiConsent };
  }, code);
  expect(saved.aiConsent).toBe(false);
});

test("D10 브리지 오프라인은 대기열 상태를 표시하고 외부 AI 요청을 보내지 않는다", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop-chromium");
  await page.setViewportSize({ width: 1024, height: 1000 });
  const externalRequests: string[] = [];
  page.on("request", (request) => {
    if (
      /^https?:/.test(request.url()) &&
      new URL(request.url()).hostname !== "127.0.0.1"
    )
      externalRequests.push(request.url());
  });
  await signup(page, "대기열안내");
  await openHoneyram(page);
  await expect(page.getByTestId("honeyram-availability")).toContainText(
    "답변 준비 중(대기열)",
  );
  await expect(page.getByTestId("honeyram-panel")).toContainText(
    "외부 AI 서비스에 연결되지 않아요.",
  );
  await page
    .getByRole("button", { name: "루틴 설계 요청", exact: true })
    .click();
  await page.getByRole("checkbox", { name: aiConsentLabel }).check();
  await page.getByRole("button", { name: "PIN 설정으로 계속" }).click();
  await submitInquiryPin(page);
  await expect(
    page.getByRole("dialog", { name: "문의", exact: true }),
  ).toContainText("대기열");
  expect(externalRequests).toEqual([]);
});

test("D10 AI 답변은 PIN 뒤에 출처·관리자 검토 상태를 표시하고 철회된 본문을 숨긴다", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop-chromium");
  await page.setViewportSize({ width: 1024, height: 1000 });
  await signup(page, "AI답변표시");
  await openHoneyram(page);
  await page
    .getByRole("button", { name: "루틴 설계 요청", exact: true })
    .click();
  await page.getByRole("checkbox", { name: aiConsentLabel }).check();
  await page.getByRole("button", { name: "PIN 설정으로 계속" }).click();
  await submitInquiryPin(page);
  const code = (await page
    .getByTestId("inquiry-receipt-code")
    .textContent())!.trim();
  const answer = "배지 표시를 검증하기 위한 로컬 AI 답변 예시입니다.";
  const fixture: DemoAnswerFixture = {
    aiConsent: true,
    answerSource: "ai",
    answerVersion: 1,
    reviewStatus: "unreviewed",
    status: "answered",
    answeredAt: new Date().toISOString(),
    answer,
  };
  await setDemoAnswer(page, code, fixture);
  await reloadAndOpenInquiry(page);
  await expect(page.getByText(answer, { exact: false })).not.toBeVisible();
  await expect(page.getByTestId("inquiry-answer-badge")).not.toBeVisible();
  await unlockInquiry(page);
  await expect(page.getByTestId("inquiry-answer-badge")).toContainText(
    "AI 작성 답변",
  );
  await expect(page.getByTestId("inquiry-answer-badge")).toContainText(
    "관리자 검토 미검토",
  );
  await expect(page.getByText(answer, { exact: false })).toBeVisible();
  await expect(page.getByTestId("inquiry-answer-disclaimer")).toContainText(
    "이 답변은 AI(하니램봇)가 작성했고",
  );

  const edited = "관리자 수정 표시를 검증하기 위한 두 번째 답변 예시입니다.";
  await setDemoAnswer(page, code, {
    ...fixture,
    answerVersion: 2,
    reviewStatus: "edited",
    status: "updated",
    reviewerName: "체험 관리자",
    answer: edited,
  });
  await page.reload();
  await expect(page.locator(".mg-hud")).toBeVisible();
  await openPanel(page, "문의");
  await expect(page.getByText(/업데이트됨/)).toBeVisible();
  await page.getByRole("button", { name: /PIN으로 열기/ }).click();
  await unlockInquiry(page);
  await expect(page.getByTestId("inquiry-answer-badge")).toContainText(
    "AI 작성 답변",
  );
  await expect(page.getByTestId("inquiry-answer-badge")).toContainText(
    "관리자 검토 검토됨",
  );
  await expect(page.getByTestId("inquiry-answer-badge")).toContainText(
    "체험 관리자",
  );
  await expect(page.getByText(edited, { exact: false })).toBeVisible();
  await expect(page.getByText(answer, { exact: false })).not.toBeVisible();

  await setDemoAnswer(page, code, {
    ...fixture,
    answerVersion: 2,
    reviewStatus: "retracted",
    // A backend can retract review independently of the existing answer status.
    status: "answered",
    answer: edited,
  });
  await reloadAndOpenInquiry(page);
  await expect(
    page.locator('.mg-hud-rail button[aria-label="문의 열기"]'),
  ).toHaveCount(1);
  await unlockInquiry(page);
  await expect(
    page.getByRole("heading", { name: "답변 검토 중", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(edited, { exact: false })).not.toBeVisible();
});

for (const width of [375, 768, 1024, 1440]) {
  test(`D10 정책 페이지 안내·접근성 ${width}px`, async ({ page }, info) => {
    test.skip(
      info.project.name !== "desktop-chromium",
      "정책도 한 프로젝트에서 4폭 행렬 실행",
    );
    await page.setViewportSize({ width, height: 1000 });
    // Keep policy artifacts separate from the 36 core HUD/panel combinations.
    const policyOut = path.join(out, "policies");
    await mkdir(policyOut, { recursive: true });
    for (const policy of [
      { slug: "privacy", title: "개인정보 처리방침" },
      { slug: "terms", title: "이용약관" },
    ]) {
      await page.goto(`/${policy.slug}`);
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: policy.title,
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        page.getByRole("link", {
          name: "lineofsun.root@gmail.com",
          exact: true,
        }),
      ).toHaveAttribute("href", "mailto:lineofsun.root@gmail.com");
      await expect(
        page
          .getByRole("navigation", { name: "서비스 정책" })
          .getByRole("link", { name: "개인정보 처리방침", exact: true }),
      ).toHaveAttribute("href", "/privacy");
      await expect(
        page
          .getByRole("navigation", { name: "서비스 정책" })
          .getByRole("link", { name: "이용약관", exact: true }),
      ).toHaveAttribute("href", "/terms");
      await page.evaluate(() => document.fonts.ready);
      const result = await new AxeBuilder({ page }).analyze();
      await writeFile(
        path.join(policyOut, `${policy.slug}-${width}-axe.json`),
        JSON.stringify(
          { viewport: { width, height: 1000 }, violations: result.violations },
          null,
          2,
        ),
      );
      expect(result.violations).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page.screenshot({
        path: path.join(policyOut, `${policy.slug}-${width}.png`),
        fullPage: true,
      });
    }
  });
}

test("문의 PIN은 5회 실패하면 새로고침 후에도 잠긴다", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop-chromium");
  await page.setViewportSize({ width: 375, height: 812 });
  await signup(page, "잠금확인");
  await openPanel(page, "문의");
  await createInquiry(page, "안전하게 기구를 시작하는 방법을 안내받고 싶어요.");
  for (let i = 0; i < 5; i++) {
    await page.getByLabel("문의 열람 PIN", { exact: false }).fill("9999");
    await page.getByRole("button", { name: "내용과 답변 열기" }).click();
    await expect(
      page.getByLabel("문의 열람 PIN", { exact: false }),
    ).toHaveValue("");
  }
  await expect(
    page.getByRole("button", { name: "잠금 해제를 기다려 주세요" }),
  ).toBeDisabled();
  await page.reload();
  await expect(page.locator(".mg-hud")).toBeVisible();
  await openPanel(page, "문의");
  await page.getByRole("button", { name: /PIN으로 열기/ }).click();
  await page.getByLabel("문의 열람 PIN", { exact: false }).fill("0123");
  await page.getByRole("button", { name: "내용과 답변 열기" }).click();
  await expect(
    page.getByRole("button", { name: "잠금 해제를 기다려 주세요" }),
  ).toBeDisabled();
});
