/**
 * V1 핵심 E2E — T02 월드: 입장 → 이동(구역 걸어가기) → 기구 선택 콜백 준비 상태.
 *
 * 개발 서버 전용 진단 객체 `window.__MIND_GYM__`(T02, 프로덕션에서는 제거)을 사용한다.
 * `/dev/smoke?world-preview=1`은 T01b 홈을 유지한 채 전체 화면 월드를 여는 어댑터 경로다.
 */
import { expect, test } from "@playwright/test";

const snapshot = (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    const s = window.__MIND_GYM__!.snapshot();
    return {
      ready: s.ready,
      view: s.view,
      flying: s.flying,
      locked: s.locked,
      contextLost: s.contextLost,
      position: s.position,
      pathLength: s.pathLength,
      quality: s.quality,
      fps: s.fps,
    };
  });

test.describe("월드 프리뷰 입장·이동", () => {
  test("전체 뷰 → 입장 → 구역 걸어가기 → 1인칭 도착", async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/dev/smoke?world-preview=1", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.__MIND_GYM__?.snapshot().ready === true, null, {
      timeout: 90_000,
      polling: 200,
    });
    const before = await snapshot(page);
    expect(before.view).toBe("dollhouse");

    await page.getByRole("button", { name: "입장하기", exact: true }).click();
    await page.waitForFunction(
      () => {
        const s = window.__MIND_GYM__!.snapshot();
        return s.view === "first" && !s.flying;
      },
      null,
      { timeout: 30_000 },
    );
    const entered = await snapshot(page);
    expect(entered.view).toBe("first");

    // 구역 걸어가기(Recast 경로 + BVH 캡슐): 유산소 → 도착 후 경로 소진
    const requested = await page.evaluate(() => window.__MIND_GYM__!.navigateTo("cardio"));
    expect(requested).toBe(true);
    await page.waitForFunction(
      ([x, z]) => {
        const s = window.__MIND_GYM__!.snapshot();
        return s.pathLength === 0 && Math.hypot(s.position[0] - x, s.position[2] - z) > 2;
      },
      [entered.position[0], entered.position[2]] as [number, number],
      { timeout: 45_000 },
    );
    const arrived = await snapshot(page);
    expect(arrived.contextLost).toBe(false);
    expect(Math.hypot(arrived.position[0] - entered.position[0], arrived.position[2] - entered.position[2])).toBeGreaterThan(2);

    // 월드 내장 FPS 오버레이(개발 전용)가 수치를 표시한다
    await expect(page.getByTestId("world-fps")).toContainText(/fps/);
    expect(errors).toEqual([]);
  });
});
