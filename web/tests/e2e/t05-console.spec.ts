import { expect, test } from "@playwright/test";

const code = "MG-2611-0123456789ABCDEF0123";

test("담당자 로그인 → PIN 열람 → 루틴표 답변", async ({ page }) => {
  let authenticated = false;
  let answered = false;
  let submitted: { body?: string; attachments?: Array<{ type: string; card: { days: Array<{ exercises: Array<{ exerciseId: string }> }> } }> } | null = null;
  await page.route("https://telegram.org/**", (route) => route.abort());
  await page.route("**/api/trainer/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path.endsWith("/session")) {
      if (request.method() === "POST") authenticated = true;
      if (request.method() === "DELETE") authenticated = false;
      await route.fulfill({ json: { authenticated, trainerId: "trainer_free", displayName: "프리웨이트 담당자", isAdmin: false } });
    } else if (path.endsWith("/exercises")) {
      await route.fulfill({ json: [{ id: "squat", name: "스쿼트" }] });
    } else if (path.endsWith("/open")) {
      const { pin } = request.postDataJSON() as { pin: string };
      if (pin !== "4821") await route.fulfill({ status: 400, json: { error: { code: "PIN_INVALID", message: "PIN이 일치하지 않아요." } } });
      else await route.fulfill({ json: { code, category: "exercise", status: "received", createdAt: "2026-11-04T00:00:00Z", trainerId: "trainer_free", demo: false, content: "스쿼트 운동을 시작하고 싶어요.", meta: { experience: "처음입니다" } } });
    } else if (path.endsWith("/reply")) {
      submitted = request.postDataJSON(); answered = true;
      await route.fulfill({ json: { ok: true } });
    } else {
      await route.fulfill({ json: [{ code, category: "exercise", status: answered ? "answered" : "received", createdAt: "2026-11-04T00:00:00Z", trainerId: "trainer_free", demo: false }] });
    }
  });
  await page.goto(`/trainer/inquiries/${code}`);
  await page.getByLabel("트레이너 ID").fill("trainer_free");
  await page.getByLabel("트레이너 비밀번호").fill("local-test-password");
  await page.getByRole("button", { name: "상담실 입장" }).click();
  await page.getByLabel("열람 PIN").fill("4821");
  await page.getByRole("button", { name: "내용 열기" }).click();
  await expect(page.getByText("스쿼트 운동을 시작하고 싶어요.")).toBeVisible();
  await expect(page.getByLabel("열람 PIN")).toHaveValue("");
  await page.getByLabel("답변 내용").fill("기본 자세를 먼저 점검하고 가벼운 무게로 시작해 주세요.");
  await page.getByLabel("첨부할 설계표").selectOption("routine");
  await page.getByLabel("설계표 제목").fill("처음 시작하는 루틴");
  await page.getByRole("combobox", { name: "운동", exact: true }).selectOption("squat");
  await page.getByRole("button", { name: "답변 등록", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("답변을 등록했어요");
  expect(submitted).toMatchObject({ attachments: [{ type: "routine", card: { days: [{ exercises: [{ exerciseId: "squat" }] }] } }] });
  expect(submitted).not.toHaveProperty("pin");
});

test("권한 없는 관리자 화면은 운영 정보를 표시하지 않는다", async ({ page }) => {
  await page.route("**/api/admin/status", (route) => route.fulfill({ status: 403, json: { error: { message: "권한 없음" } } }));
  await page.goto("/admin");
  await expect(page.getByRole("status")).toContainText("관리자 계정으로");
  await expect(page.getByText("활성 수신 담당자")).toHaveCount(0);
});

test("AI 초안 승인과 철회는 각각 PIN을 확인하고 자동 게시 기본값은 꺼져 있다", async ({ page }) => {
  let status = "held";
  const actions: string[] = [];
  await page.route("**/api/admin/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/status")) await route.fulfill({ json: { pendingInquiries: 1, telegramDeliveryEnabled: false,
      limits: { inquiriesPerDay: 5, plansPerDay: 2, unansweredPlans: 3 } } });
    else if (path.endsWith("/open")) await route.fulfill({ json: { code, answer: {
      schemaVersion: "1.0", body: "회원님, 처음에는 가벼운 움직임부터 시작해 주세요.", attachments: [], risk: false, riskReasons: [],
    }, validation: { valid: true, issues: [] } } });
    else if (path.endsWith("/review")) {
      const input = route.request().postDataJSON() as { action: string; pin: string };
      expect(input.pin).toBe("4821"); actions.push(input.action);
      status = input.action === "retract" ? "needs_human" : "published";
      await route.fulfill({ json: { status } });
    } else await route.fulfill({ json: { settings: { autoPublish: false, dailyCap: 200 },
      bridge: { online: false, lastHeartbeat: null },
      jobs: [{ id: "job-1", code, status, stage: "agy", createdAt: "2026-11-04T00:00:00Z", answerVersion: 1 }] } });
  });
  await page.goto("/admin");
  await expect(page.getByRole("checkbox", { name: /검사를 통과한 AI 답변 자동 게시/ })).not.toBeChecked();
  await expect(page.getByLabel("하루 자동 답변 상한 (건)")).toHaveValue("200");
  await page.getByRole("button", { name: new RegExp(code) }).click();
  await page.getByLabel("초안 열람 PIN").fill("4821");
  await page.getByRole("button", { name: "AI 초안 열기" }).click();
  await expect(page.getByLabel("AI 답변 내용")).toHaveValue(/회원님/);
  await expect(page.getByLabel("초안 열람 PIN")).toHaveValue("");
  await page.getByRole("button", { name: "승인", exact: true }).click();
  await page.getByLabel("검토 실행 PIN").fill("4821");
  await page.getByRole("button", { name: "초안 승인 및 게시", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("처리를 완료했어요");
  await page.getByRole("button", { name: new RegExp(code) }).click();
  await page.getByLabel("초안 열람 PIN").fill("4821");
  await page.getByRole("button", { name: "AI 초안 열기" }).click();
  await page.getByRole("button", { name: "철회", exact: true }).click();
  await page.getByLabel("검토 실행 PIN").fill("4821");
  await page.getByRole("button", { name: "답변 철회", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("답변 철회 처리를 완료했어요");
  expect(actions).toEqual(["approve", "retract"]);
});
