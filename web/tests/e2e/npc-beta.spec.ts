import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { resolve } from "node:path";
import { writeFileSync } from "node:fs";
import { cpus, platform } from "node:os";

const out = resolve(process.cwd(), "../docs/qa/T07");
async function ready(page: Page) {
  await page.goto("/dev/npc");
  await expect(page.getByTestId("npc-preview-ready")).toContainText(
    "독립 검증 계정",
    { timeout: 90000 },
  );
  await expect(page.getByTestId("mind-gym-world")).toHaveAttribute(
    "data-world-ready",
    "true",
    { timeout: 90000 },
  );
  await page.waitForFunction(
    () => !!(window as unknown as Record<string, unknown>).__MIND_GYM_NPC__,
  );
}
async function move(page: Page, point: [number, number, number]) {
  await page.evaluate((p) => {
    const host = window as unknown as {
      __MIND_GYM_NPC__: { movePlayer: (p: [number, number, number]) => void };
    };
    host.__MIND_GYM_NPC__.movePlayer(p);
  }, point);
}
async function setClock(page: Page, iso: string) {
  await page.evaluate(
    (value) =>
      (
        window as unknown as {
          __NPC_PREVIEW__: { setClock: (v: string) => void };
        }
      ).__NPC_PREVIEW__.setClock(value),
    iso,
  );
}
test("NPC profiles, keyboard focus, exact careers and UI bridge", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.install({ time: new Date("2026-11-04T03:07:00Z") });
  await ready(page);
  await setClock(page, "2026-11-04T12:07:00+09:00");
  await move(page, [13.8, 0, 11.1]);
  await expect(
    page.getByRole("button", { name: "하체 트레이너", exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: resolve(out, "npc-cards.png") });
  await page.locator("canvas").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", {
    name: "하체 트레이너",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("단백질분자공학 전공 석사");
  await page.screenshot({ path: resolve(out, "npc-profile.png") });
  const axe = await new AxeBuilder({ page })
    .include('[role="dialog"]')
    .analyze();
  expect(axe.violations).toEqual([]);
  for (let i = 0; i < 12; i++) await page.keyboard.press("Tab");
  expect(
    await dialog.evaluate((node) => node.contains(document.activeElement)),
  ).toBe(true);
  await page.evaluate(() => {
    window.addEventListener("mindgym:npc-action", (event) => {
      (window as unknown as Record<string, unknown>).__lastNpcAction = (
        event as CustomEvent
      ).detail;
    });
  });
  await dialog.getByRole("button", { name: "운동법 문의" }).click();
  await expect(dialog).toBeHidden();
  expect(
    await page.evaluate(
      () => (window as unknown as Record<string, unknown>).__lastNpcAction,
    ),
  ).toEqual({ type: "inquiry", npcId: "trainer_lower", category: "exercise" });
  expect(errors).toEqual([]);
});
test("KST reminder to full yoga attendance records one workout and growth", async ({
  page,
}) => {
  // Install before page timers exist so every attendance callback uses this clock.
  await page.clock.install({ time: new Date("2026-11-04T03:00:00Z") });
  await ready(page);
  // Playwright virtual time still runs every timer callback: no single 3-minute jump.
  await page.clock.pauseAt(new Date("2026-11-04T03:29:50Z"));
  await setClock(page, "2026-11-04T12:29:50+09:00");
  await move(page, [7.8, 0, 12.1]);
  await page.clock.runFor(500);
  await page.getByRole("button", { name: "참여하기", exact: true }).click();
  await page.clock.runFor(12000);
  await expect(page.getByTestId("yoga-class")).toHaveAttribute(
    "data-status",
    "joined",
  );
  await page.screenshot({ path: resolve(out, "npc-yoga-class.png") });
  // Keep all attendance timer callbacks, but stop expensive software-WebGL frames
  // after capturing the actual class camera. This does not bypass attendance/save.
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
  });
  await page.clock.runFor(179000);
  await expect(page.getByTestId("yoga-class")).toHaveAttribute(
    "data-status",
    "saved",
    { timeout: 20000 },
  );
  const result = await page.evaluate(async () => {
    const api = (
      window as unknown as {
        __NPC_PREVIEW__: {
          api: {
            workout: { list: () => Promise<unknown[]> };
            growth: { points: () => Promise<{ points: number }> };
          };
        };
      }
    ).__NPC_PREVIEW__.api;
    return {
      logs: await api.workout.list(),
      points: (await api.growth.points()).points,
    };
  });
  expect(result.logs).toHaveLength(1);
  expect(result.logs[0]).toMatchObject({
    source: "yoga",
    exerciseName: "요가 3분",
    durationMin: 3,
  });
  expect(result.points).toBeGreaterThan(0);
  await page.screenshot({ path: resolve(out, "npc-yoga-complete.png") });
});
test("upper trainer gag and posing arrival use visible state machine", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-11-04T03:07:00Z") });
  await ready(page);
  await setClock(page, "2026-11-04T12:07:00+09:00");
  await move(page, [21, 0, 11.1]);
  await page.evaluate(() =>
    (
      window as unknown as {
        __MIND_GYM_NPC__: { setActor: (id: string, p: unknown) => void };
      }
    ).__MIND_GYM_NPC__.setActor("trainer_upper", {
      position: [18.52, 0, 9.6],
      lastGagAt: -Infinity,
    }),
  );
  await expect(
    page.getByText("상체 트레이너: 하체는… 내일 할게요 😅", { exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: resolve(out, "npc-gag.png") });
  await move(page, [27.4, 0, 18.8]);
  await setClock(page, "2026-11-04T12:15:00+09:00");
  await expect(page.getByText(/포징 타임! 하체 트레이너/)).toBeVisible();
  try {
    await page.waitForFunction(
      () => {
        const state = (
          window as unknown as {
            __MIND_GYM_NPC__: {
              snapshot: () => { actors: { id: string; posingPhase: string }[] };
            };
          }
        ).__MIND_GYM_NPC__.snapshot();
        return (
          state.actors.find((a) => a.id === "trainer_lower")?.posingPhase ===
          "show"
        );
      },
      undefined,
      { timeout: 75000 },
    );
  } finally {
    const snapshot = await page.evaluate(() => {
      const qa = (
        window as unknown as {
          __MIND_GYM_NPC__: {
            snapshot: () => unknown;
            path: (f: number[], t: number[]) => unknown;
          };
        }
      ).__MIND_GYM_NPC__;
      return {
        state: qa.snapshot(),
        route: qa.path([13.8, 0, 9.6], [29.4, 0, 18.65]),
      };
    });
    writeFileSync(
      resolve(out, "npc-path-diagnostic.json"),
      JSON.stringify(snapshot, null, 2),
    );
  }
  await expect(page.locator(".npc-posing-toast")).toBeHidden();
  await page.screenshot({ path: resolve(out, "npc-posing-time.png") });
});

test("Low and Medium NPC logic and frame metrics are captured", async ({
  page,
}) => {
  await ready(page);
  await setClock(page, "2026-11-04T12:07:00+09:00");
  await move(page, [19, 0, 15.4]);
  const results = [];
  for (const quality of ["low", "medium"] as const) {
    await page.evaluate((tier) => {
      (
        window as unknown as {
          __MIND_GYM_NPC__: { quality: (q: "low" | "medium") => void };
        }
      ).__MIND_GYM_NPC__.quality(tier);
    }, quality);
    await page.waitForTimeout(2000);
    const samples = [];
    for (let i = 0; i < 24; i++) {
      await page.waitForTimeout(250);
      samples.push(
        await page.evaluate(() => {
          const host = window as unknown as {
            __MIND_GYM_NPC__: { snapshot: () => { logicMs: number } };
            __MIND_GYM__: {
              snapshot: () => {
                fps: number;
                frameP95: number;
                calls: number;
                triangles: number;
                renderer: string;
              };
            };
          };
          const world = host.__MIND_GYM__.snapshot();
          return {
            logicWindowPeakMs: host.__MIND_GYM_NPC__.snapshot().logicMs,
            fps: world.fps,
            frameP95: world.frameP95,
            calls: world.calls,
            triangles: world.triangles,
            renderer: world.renderer,
          };
        }),
      );
    }
    const sortedLogic = samples
      .map((s) => s.logicWindowPeakMs)
      .sort((a, b) => a - b);
    results.push({
      quality,
      samples,
      meanFps: samples.reduce((sum, s) => sum + s.fps, 0) / samples.length,
      logicP95Ms: sortedLogic[Math.ceil(sortedLogic.length * 0.95) - 1],
      logicMaxMs: sortedLogic.at(-1),
    });
    expect(samples.every((s) => Number.isFinite(s.fps) && s.fps > 0)).toBe(
      true,
    );
  }
  writeFileSync(
    resolve(out, "npc-performance.json"),
    JSON.stringify(
      {
        note: "Chromium SwiftShader에서 측정한 개발 빌드 표본이며 실제 모바일 성능을 증명하지 않음",
        cpu: cpus()[0]?.model,
        platform: platform(),
        results,
      },
      null,
      2,
    ),
  );
});
