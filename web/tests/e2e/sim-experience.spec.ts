/**
 * T09 샌드박스 E2E(V1에서 T09V 실제 구현의 셀렉터로 정렬): 스쿼트 시연 → 체험(레슨 6단계) → 요약 카드.
 *
 * - `/dev/sim`(T09V): 운동 선택은 `exercise-select`, 모드는 `mode-demo`/`mode-experience`,
 *   홀드는 `hold-button`에 포커스 후 Space(엔진 규약: 누름=수축, 뗌=이완), 레슨 전진은 `.sim-next`,
 *   체크 항목은 `lesson-panel` 안의 checkbox, 요약은 `sim-summary`, 샌드박스 완료 콜백은 `sandbox-completion`.
 * - "운동기록에 저장"은 T08 ClientApi 연결 전이라 검사하지 않는다(V1 리포트: 연결 대기).
 * - 레슨 2단계 호흡 드릴 타이머는 pause와 무관하게 흐른다(T09V 문서화된 제한).
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import spec from "../../content/sim/back_squat.json" with { type: "json" };

const EXERCISE_ID = "back_squat";

type Phase = { name: string; role?: string; durationSec: number };
type LessonStep = {
  kind?: string;
  breathDrill?: { cycles: number; inSec: number; outSec: number };
  reps?: number;
};
const phases = spec.phases as unknown as Phase[];
const lessonSteps = (spec as unknown as { lesson: { steps: LessonStep[] } }).lesson.steps;

async function setHolding(page: Page, value: boolean) {
  const button = page.getByTestId("hold-button");
  await button.focus();
  if (value) await page.keyboard.down("Space");
  else await page.keyboard.up("Space");
}

/** 엔진 위상(data-phase)을 보며 입력한다: 이완=뗌, 정지 뒤 수축=누름. 벽시계 대기만으로는 느린 PC에서 어긋난다. */
async function driveReps(page: Page, target: number) {
  const sim = page.getByTestId("machine-sim");
  const roleOf = (name: string) => phases.find((p) => p.name === name)?.role ?? name;
  let holding = false;
  const hold = async (value: boolean) => {
    if (holding === value) return;
    await setHolding(page, value);
    holding = value;
  };
  // 이완 먼저인 운동: 첫 누름=준비, 뗌=시작
  if (roleOf(phases[1].name) === "eccentric") {
    await hold(true);
    await page.waitForTimeout(200);
    await hold(false);
  }
  let lastPhase = "";
  let phaseSince = Date.now();
  const deadline = Date.now() + target * 15_000;
  while (Date.now() < deadline) {
    const rep = Number(await sim.getAttribute("data-rep"));
    if (rep >= target) {
      await hold(false);
      return;
    }
    const phase = (await sim.getAttribute("data-phase")) ?? "";
    if (phase !== lastPhase) {
      lastPhase = phase;
      phaseSince = Date.now();
    }
    const role = roleOf(phase);
    if (role === "eccentric") await hold(false);
    else if (role === "concentric") await hold(true);
    else if (role === "pause") {
      const index = phases.findIndex((p) => p.name === phase);
      const next = phases[(index + 1) % phases.length];
      const nextRole = next ? roleOf(next.name) : "concentric";
      const wait = (phases[index]?.durationSec ?? 0.5) * 1000 * 1.2;
      if (Date.now() - phaseSince >= wait) await hold(nextRole === "concentric");
    }
    await page.waitForTimeout(60);
  }
  throw new Error(
    `반복 ${target}회에 도달하지 못했습니다 (rep=${await sim.getAttribute("data-rep")}, phase=${lastPhase})`,
  );
}

async function checkAll(page: Page) {
  const panel = page.getByTestId("lesson-panel");
  for (const box of await panel.locator('input[type="checkbox"]').all()) {
    if (!(await box.isChecked())) await box.check();
  }
}

async function selectExercise(page: Page) {
  await page.getByTestId("exercise-select").selectOption(EXERCISE_ID);
  await page.locator(`canvas[data-rig-ready="${EXERCISE_ID}"]`).waitFor({ timeout: 30_000 });
}

test.describe("시연·체험 샌드박스", () => {
  test("스쿼트 시연에서 자막·속도·일시정지·실수 고스트가 동작한다", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/dev/sim", { waitUntil: "networkidle" });
    await selectExercise(page);
    const sim = page.getByTestId("machine-sim");
    await expect(sim).toHaveAttribute("data-mode", "demo");
    await expect(page.getByTestId("sim-caption")).not.toBeEmpty({ timeout: 10_000 });

    // 0.5× 속도와 일시정지/재생
    await page.getByRole("button", { name: "0.5×", exact: true }).click();
    await expect(page.getByRole("button", { name: "0.5×", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "일시정지", exact: true }).click();
    await expect(sim).toHaveAttribute("data-playing", "false");
    await page.getByRole("button", { name: "재생", exact: true }).click();
    await expect(sim).toHaveAttribute("data-playing", "true");

    // 흔한 실수 고스트 비교(첫 번째 실수) → 다시 정상 동작만
    const firstMistake = (spec.mistakes as Array<{ id: string; labelKo: string }>)[0];
    await page.getByTestId("mistake-select").selectOption(firstMistake.id);
    await expect(page.getByTestId("mistake-select")).toHaveValue(firstMistake.id);
    await page.getByTestId("mistake-select").selectOption("");

    expect(errors).toEqual([]);
  });

  test("체험 모드 레슨 6단계를 끝내면 요약 카드가 뜬다", async ({ page }) => {
    test.setTimeout(240_000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/dev/sim", { waitUntil: "networkidle" });
    await selectExercise(page);
    await page.getByTestId("mode-experience").click();
    const sim = page.getByTestId("machine-sim");
    const panel = page.getByTestId("lesson-panel");
    await expect(sim).toHaveAttribute("data-lesson", "1");

    // ① 세팅 검증: 항목을 모두 확인하기 전에는 다음으로 갈 수 없다
    await expect(panel.locator(".sim-next")).toBeDisabled();
    await checkAll(page);
    await panel.locator(".sim-next").click();
    await expect(sim).toHaveAttribute("data-lesson", "2");

    // ② 브레이싱·호흡 드릴: 누른 채 들이마시고 떼며 내쉬기 × cycles
    const drill = lessonSteps[1].breathDrill!;
    for (let i = 0; i < drill.cycles; i += 1) {
      await setHolding(page, true);
      await page.waitForTimeout((drill.inSec + 0.2) * 1000);
      await setHolding(page, false);
      await page.waitForTimeout((drill.outSec + 0.2) * 1000);
    }
    await panel.locator(".sim-next").click();
    await expect(sim).toHaveAttribute("data-lesson", "3");

    // ③ 동작 체크포인트 확인
    await checkAll(page);
    await panel.locator(".sim-next").click();
    await expect(sim).toHaveAttribute("data-lesson", "4");

    // ④ 템포 체험: 빈 봉 1세트 × reps
    const reps = lessonSteps[3].reps ?? 5;
    await driveReps(page, reps);
    await expect(sim).toHaveAttribute("data-rep", String(reps), { timeout: 15_000 });
    await panel.locator(".sim-next").click();
    await expect(sim).toHaveAttribute("data-lesson", "5");

    // ⑤ 흔한 실수 고스트 비교: 모두 열람
    await checkAll(page);
    await panel.locator(".sim-next").click();

    // ⑥ 요약 카드 + 완료 콜백(샌드박스는 실제 운동기록에 저장하지 않음)
    const summary = page.getByTestId("sim-summary");
    await expect(summary).toBeVisible();
    await expect(summary).toContainText(/템포/);
    await expect(summary).toContainText(/반복/);
    await expect(summary).toContainText(/입력 연습 점수/);
    await expect(page.getByTestId("sandbox-completion")).toBeVisible();
    await expect(sim).toHaveAttribute("data-completed", "true");

    const accessibility = await new AxeBuilder({ page }).analyze();
    expect(accessibility.violations).toEqual([]);
    expect(errors).toEqual([]);

    // 다시 연습하기 → 레슨 1단계로 복귀
    await page.getByRole("button", { name: "다시 연습하기", exact: true }).click();
    await expect(sim).toHaveAttribute("data-lesson", "1");
  });
});
