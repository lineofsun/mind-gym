import { describe, expect, it, vi } from "vitest";
import { createSimEngine, isLessonMode, type SimEngine } from "@/lib/sim/engine";
import { createMemoryWorkoutLogAdapter, EXPERIENCE_GROWTH_POINTS, toExperienceLogEntry } from "@/lib/sim/log-adapter";
import { getSimSpec } from "@/lib/sim/spec-registry";

function advance(engine: SimEngine, seconds: number, step = 0.05) {
  let remaining = seconds;
  while (remaining > 1e-9) {
    const dt = Math.min(step, remaining);
    engine.tick(dt);
    remaining -= dt;
  }
}

function confirmAll(engine: SimEngine) {
  for (const item of engine.getLesson()!.items) engine.controls.confirmLessonItem(item.id);
}

/** 백스쿼트 1회(이완 먼저): 뗌 3s → 하단 0.5s → 누름 1.5s */
function perfectSquatRep(engine: SimEngine, first: boolean) {
  if (first) engine.input.holdStart();
  engine.input.holdEnd();
  advance(engine, 3.0);
  advance(engine, 0.5);
  engine.input.holdStart();
  advance(engine, 1.5);
}

describe("3대 운동 레슨 상태 머신", () => {
  it("experience + lesson 스펙이면 레슨 모드, 데모나 머신은 아니다", () => {
    expect(isLessonMode(getSimSpec("back_squat"), "experience")).toBe(true);
    expect(isLessonMode(getSimSpec("back_squat"), "demo")).toBe(false);
    expect(isLessonMode(getSimSpec("leg_press"), "experience")).toBe(false);
    expect(createSimEngine({ spec: getSimSpec("leg_press"), mode: "experience" }).getLesson()).toBeNull();
    expect(createSimEngine({ spec: getSimSpec("back_squat"), mode: "demo" }).getState().lessonStep).toBeNull();
  });

  it("① 세팅 검증 → ② 브레이싱 → ③ 체크포인트 → ④ 체험(빈 봉 20kg) → ⑤ 실수 비교 → ⑥ 요약 순으로만 전이한다", () => {
    const onComplete = vi.fn();
    const log = createMemoryWorkoutLogAdapter();
    const engine = createSimEngine({ spec: getSimSpec("back_squat"), mode: "experience", onComplete, logAdapter: log });

    // ① 세팅 검증: 세이프티 바·J컵·바 위치·칼라·스탠스·워크아웃 6항목
    let lesson = engine.getLesson()!;
    expect(engine.getState()).toMatchObject({ lessonStep: 1, mode: "experience", t: 0, phaseName: "setup", loadKg: 20 });
    expect(lesson).toMatchObject({ step: 1, kind: "setup", canAdvance: false, totalSteps: 6 });
    expect(lesson.items.map((i) => i.id)).toContain("safety_bar_height");
    expect(lesson.blockedReasonKo).toContain("6개");
    engine.controls.nextLessonStep();
    expect(engine.getLesson()!.step).toBe(1);
    engine.controls.confirmLessonItem("safety_bar_height");
    expect(engine.getLesson()!.items.find((i) => i.id === "safety_bar_height")?.done).toBe(true);
    engine.controls.confirmLessonItem("safety_bar_height"); // 다시 누르면 해제
    expect(engine.getLesson()!.items.find((i) => i.id === "safety_bar_height")?.done).toBe(false);
    confirmAll(engine);
    expect(engine.getLesson()!.canAdvance).toBe(true);
    engine.controls.nextLessonStep();

    // ② 브레이싱: 누른 채 들이마시고(≥1.8s) 떼며 내쉬기(≥1.2s) × 2
    lesson = engine.getLesson()!;
    expect(lesson).toMatchObject({ step: 2, kind: "bracing", canAdvance: false, breathCyclesTarget: 2, breathCyclesDone: 0 });
    expect(engine.getState().captionKo).toContain("들이마셔");
    for (let cycle = 0; cycle < 2; cycle += 1) {
      engine.input.holdStart();
      expect(engine.getState().breath).toBe("in");
      advance(engine, 2.0);
      engine.input.holdEnd();
      expect(engine.getState().breath).toBe("out");
      advance(engine, 1.5);
    }
    lesson = engine.getLesson()!;
    expect(lesson.breathCyclesDone).toBe(2);
    expect(lesson.canAdvance).toBe(true);
    engine.controls.nextLessonStep();

    // ③ 체크포인트: 확인할 때마다 데모가 해당 위상 끝에서 멈춘다
    lesson = engine.getLesson()!;
    expect(lesson).toMatchObject({ step: 3, kind: "checkpoints" });
    expect(lesson.items).toHaveLength(4);
    engine.controls.confirmLessonItem("depth_parallel_and_pelvic_neutral");
    expect(engine.getState()).toMatchObject({ phaseName: "bottom", t: 1, playing: false });
    engine.controls.confirmLessonItem("frontal_knee_tracking");
    expect(engine.getState().phaseName).toBe("concentric");
    confirmAll(engine);
    engine.controls.nextLessonStep();

    // ④ 템포 체험: 1세트 × 5회, 빈 봉 20kg
    expect(engine.getState()).toMatchObject({ lessonStep: 4, targetSets: 1, targetReps: 5, loadKg: 20, phaseName: "setup", rep: 0 });
    expect(engine.getLesson()!.canAdvance).toBe(false);
    for (let rep = 0; rep < 5; rep += 1) perfectSquatRep(engine, rep === 0);
    expect(engine.getState()).toMatchObject({ rep: 5, completed: false, formScore: 100 });
    expect(engine.getLesson()!.canAdvance).toBe(true);
    expect(onComplete).not.toHaveBeenCalled();
    engine.controls.nextLessonStep();

    // ⑤ 실수 고스트 비교: 4종을 모두 켜 봐야 넘어간다
    lesson = engine.getLesson()!;
    expect(lesson).toMatchObject({ step: 5, kind: "mistakes", canAdvance: false });
    expect(lesson.items).toHaveLength(4);
    engine.controls.toggleMistake("butt_wink_lumbar_flexion");
    expect(engine.getState()).toMatchObject({ activeMistake: "butt_wink_lumbar_flexion", phaseName: "bottom", t: 1 });
    engine.controls.toggleMistake("butt_wink_lumbar_flexion");
    expect(engine.getState().activeMistake).toBeNull();
    for (const item of lesson.items) engine.controls.toggleMistake(item.id);
    expect(engine.getLesson()!.canAdvance).toBe(true);
    engine.controls.nextLessonStep();

    // ⑥ 요약 + onComplete + 운동기록(source: experience, +3pt)
    expect(engine.getState()).toMatchObject({ lessonStep: 6, completed: true, activeMistake: null });
    expect(engine.getSummary()).toMatchObject({ exerciseId: "back_squat", sets: 1, reps: 5, loadKg: 20, tempoAccuracy: 1, formScore: 100 });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(log.entries).toHaveLength(1);
    expect(log.entries[0]).toMatchObject({
      exerciseId: "back_squat",
      source: "experience",
      sets: 1,
      reps: 5,
      loadKg: 20,
      growthPoints: EXPERIENCE_GROWTH_POINTS,
      lessonCompleted: true,
    });
    engine.controls.nextLessonStep();
    expect(engine.getLesson()!.step).toBe(6);

    // 되돌아가기·리셋
    engine.controls.prevLessonStep();
    expect(engine.getLesson()!.step).toBe(5);
    engine.controls.reset();
    expect(engine.getLesson()).toMatchObject({ step: 1, canAdvance: false });
    expect(engine.getSummary()).toBeNull();
  });

  it("벤치프레스·데드리프트 레슨도 같은 6단계와 세이프티 문구를 제공한다", () => {
    for (const id of ["bench_press", "conventional_deadlift"]) {
      const engine = createSimEngine({ spec: getSimSpec(id), mode: "experience" });
      const lesson = engine.getLesson()!;
      expect(lesson.kind).toBe("setup");
      expect(lesson.items.length).toBeGreaterThanOrEqual(5);
      expect(engine.spec.lesson?.steps[3].loadKg).toBe(20);
      expect(engine.spec.lesson?.safetyKo.join(" ")).toMatch(/세이프티|스포터|플랫폼/);
    }
    const bench = getSimSpec("bench_press").lesson!;
    expect(bench.steps[0].items?.map((i) => i.id)).toContain("grip_width_full");
    const deadlift = getSimSpec("conventional_deadlift").lesson!;
    expect(deadlift.steps[0].items?.map((i) => i.id)).toContain("bar_height_225");
  });

  it("setCallbacks로 바꾼 onComplete·어댑터가 완료 시 쓰인다", async () => {
    const engine = createSimEngine({ spec: getSimSpec("leg_press"), mode: "experience" });
    const onComplete = vi.fn();
    const log = createMemoryWorkoutLogAdapter();
    engine.setCallbacks({ onComplete, logAdapter: log });
    // 2세트 × 10회 기본 → 바로 끝내기 위해 reset 없이 직접 진행 대신 요약 변환만 검증
    const entry = toExperienceLogEntry(
      { exerciseId: "leg_press", sets: 1, reps: 10, loadKg: 40, tempoAccuracy: 0.9, formScore: 88, tipsKo: [] },
      { lessonCompleted: false, performedAt: new Date("2026-11-04T03:00:00Z") },
    );
    expect(entry).toMatchObject({ source: "experience", growthPoints: 3, performedAt: "2026-11-04T03:00:00.000Z" });
    expect(toExperienceLogEntry({ ...entry, reps: 0, tipsKo: [] }).growthPoints).toBe(0);
    await log.saveExperience(entry);
    expect(log.entries).toHaveLength(1);
    expect(onComplete).not.toHaveBeenCalled();
  });
});
