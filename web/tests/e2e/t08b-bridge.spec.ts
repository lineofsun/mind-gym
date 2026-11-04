import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

test.use({
  isMobile: false,
  deviceScaleFactor: 1,
  viewport: { width: 1440, height: 1000 },
  actionTimeout: 15_000,
});
test.setTimeout(120_000);
const evidence = path.resolve("../docs/qa/T08b");

test.beforeEach(async ({ page }, info) => {
  test.skip(
    info.project.name !== "desktop-chromium",
    "NPC 연결은 데스크톱 단일 워커에서 검증",
  );
  // Routing does not need WebGL. Keep this browser-only preference across reloads.
  await page.addInitScript(() => {
    localStorage.setItem(
      "mind-gym.graphics.v1",
      JSON.stringify({ view: "simple", quality: "low" }),
    );
  });
});

async function signup(page: Page, nickname: string) {
  await page.goto("/");
  await page.getByLabel("닉네임", { exact: false }).fill(nickname);
  await page
    .getByLabel("비밀번호 (필수)", { exact: true })
    .fill("demo-password-123");
  await page
    .getByLabel("비밀번호 확인", { exact: false })
    .fill("demo-password-123");
  await page.getByRole("checkbox", { name: "만 14세 이상입니다" }).check();
  await page.getByRole("button", { name: "MIND GYM 입장하기" }).click();
  await expect(page.locator(".mg-hud")).toBeVisible();
}

async function dispatchNpc(page: Page, detail: unknown) {
  // Exact CustomEvent emitted by T07; no component internals or server requests.
  await page.evaluate((action) => {
    window.dispatchEvent(
      new CustomEvent("mindgym:npc-action", { detail: action }),
    );
  }, detail);
}

async function inquiryCount(page: Page) {
  return page.evaluate(() => {
    const raw = localStorage.getItem("mind-gym.demo.client.v1");
    if (!raw) throw new Error("체험 저장소가 없습니다.");
    const state = JSON.parse(raw) as {
      sessionUserId: string;
      users: Record<string, { inquiries: unknown[] }>;
    };
    return state.users[state.sessionUserId].inquiries.length;
  });
}

async function audit(page: Page, name: string) {
  await mkdir(evidence, { recursive: true });
  await page.evaluate(() => document.fonts.ready);
  const panel = page.locator("#hud-activity-panel");
  if (await panel.count())
    await panel.evaluate((element) => {
      element.scrollTop = 0;
    });
  await page.screenshot({
    path: path.join(evidence, `${name}.png`),
    fullPage: true,
  });
  const result = await new AxeBuilder({ page }).analyze();
  await writeFile(
    path.join(evidence, `${name}-axe.json`),
    JSON.stringify(
      { viewport: page.viewportSize(), violations: result.violations },
      null,
      2,
    ),
  );
  expect(
    result.violations.filter((violation) =>
      ["serious", "critical"].includes(violation.impact ?? ""),
    ),
  ).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
}

test("T08b NPC 문의는 선택한 담당자·분류의 미제출 초안을 연다", async ({
  page,
}) => {
  await signup(page, "NPC문의연결");
  await dispatchNpc(page, {
    type: "inquiry",
    npcId: "unknown",
    category: "diet",
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await dispatchNpc(page, {
    type: "inquiry",
    npcId: "trainer_lower",
    category: "diet",
    aiConsent: true,
    pin: "1234",
  });
  const dialog = page.getByRole("dialog", { name: "문의", exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("combobox", { name: "문의 분류" })).toHaveValue(
    "diet",
  );
  await expect(
    dialog.getByText("하체 트레이너 · 접수 안내", { exact: true }),
  ).toBeVisible();
  await expect(dialog.getByLabel("문의 내용", { exact: false })).toBeEmpty();
  await expect(
    dialog.getByRole("checkbox", { name: "외부 AI 처리에 동의합니다 (필수)" }),
  ).toHaveCount(0);
  expect(await inquiryCount(page)).toBe(0);
  await audit(page, "npc-inquiry");
});

test("T08b 하니램봇 FAQ와 루틴 이벤트는 해당 화면으로 직접 진입한다", async ({
  page,
}) => {
  await signup(page, "NPC안내연결");
  await dispatchNpc(page, { type: "honeyram", action: "faq" });
  const honeyram = page.getByTestId("honeyram-panel");
  await expect(honeyram).toHaveAttribute("data-mode", "ai_honeyram");
  await expect(
    honeyram.getByRole("heading", { name: "자주 묻는 질문", exact: true }),
  ).toBeVisible();
  await expect(
    honeyram.getByText("설계 요청은 누가 답해 주나요?", { exact: true }),
  ).toBeVisible();
  await audit(page, "npc-honeyram-faq");

  await dispatchNpc(page, {
    type: "honeyram",
    action: "routines",
    npcId: "ai_honeyram_holo",
  });
  await expect(honeyram).toHaveAttribute("data-mode", "ai_honeyram_holo");
  await expect(honeyram.getByRole("list", { name: "루틴 목록" })).toBeVisible();
  await expect(
    honeyram.getByRole("button", { name: /^루틴 보기/ }),
  ).toHaveCount(44);
  await expect(
    honeyram.getByRole("combobox", { name: "운동 수준" }),
  ).toBeVisible();
  expect(await inquiryCount(page)).toBe(0);
  await audit(page, "npc-honeyram-routines");
});

test("T08b 식단 설계 이벤트도 별도 동의와 PIN 확인을 생략하지 않는다", async ({
  page,
}) => {
  await signup(page, "NPC설계연결");
  await dispatchNpc(page, {
    type: "honeyram",
    action: "diet_plan",
    aiConsent: true,
    pin: "1234",
  });
  const dialog = page.getByRole("dialog", { name: "문의", exact: true });
  await expect(
    dialog.getByRole("heading", { name: "식단 설계 요청", exact: true }),
  ).toBeVisible();
  await expect(dialog.getByRole("combobox", { name: "문의 분류" })).toHaveValue(
    "diet_plan",
  );
  await expect(dialog.getByLabel("문의 내용", { exact: false })).toHaveValue(
    "식단 설계를 요청합니다. 목표와 평소 식습관을 함께 참고해 주세요.",
  );
  const consent = dialog.getByRole("checkbox", {
    name: "외부 AI 처리에 동의합니다 (필수)",
  });
  await expect(consent).not.toBeChecked();
  await expect(
    dialog.getByRole("button", { name: "PIN 설정으로 계속" }),
  ).toBeEnabled();
  await dialog.getByRole("button", { name: "PIN 설정으로 계속" }).click();
  await expect(dialog.getByRole("alert")).toContainText(
    "외부 AI 처리에 따로 동의",
  );
  await expect(
    dialog.getByLabel("열람 PIN (필수)", { exact: true }),
  ).toHaveCount(0);
  expect(await inquiryCount(page)).toBe(0);
  await audit(page, "npc-honeyram-design-request");
});

test("T08b 클래스 알림은 요가 담당자와 현재 탭의 안내를 연다", async ({
  page,
}) => {
  await signup(page, "NPC클래스연결");
  await dispatchNpc(page, { type: "classReminder", npcId: "trainer_yoga" });
  const trainer = page.getByRole("dialog", {
    name: "트레이너 문의",
    exact: true,
  });
  await expect(trainer).toBeVisible();
  await expect(
    trainer.getByText("헐크호건 · 요가·명상", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "3분 호흡 클래스는 매시 정각과 30분에 시작해요. 요가 Zone에서 참여할 수 있어요.",
      { exact: true },
    ),
  ).toBeVisible();
  await audit(page, "npc-class-reminder");
  await trainer
    .getByRole("button", { name: "운동법 문의", exact: true })
    .click();
  const inquiry = page.getByRole("dialog", { name: "문의", exact: true });
  await expect(
    inquiry.getByRole("combobox", { name: "문의 분류" }),
  ).toHaveValue("exercise");
  await expect(
    inquiry.getByText("요가·명상 트레이너 · 접수 안내", { exact: true }),
  ).toBeVisible();
  expect(await inquiryCount(page)).toBe(0);
});
