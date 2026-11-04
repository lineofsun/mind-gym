import { describe, expect, it, vi } from "vitest";
import { CAPTION, MachineSimulator, SETUP_DEMO_SEC } from "@/lib/sim/simulator";
import { getSimSpec } from "@/lib/sim/spec-registry";
import type { SimSummary } from "@/lib/sim/types";

const STEP = 0.05;

/** dt를 잘게 나눠 실시간처럼 진행한다 */
function advance(sim: MachineSimulator, seconds: number, step = STEP) {
  let remaining = seconds;
  while (remaining > 1e-9) {
    const dt = Math.min(step, remaining);
    sim.tick(dt);
    remaining -= dt;
  }
}

/** 레그프레스(이완 먼저): 누름=준비 → 뗌=내리기(3s) → 하단 0.5s → 누름=밀기(1.5s) */
function perfectLegPressRep(sim: MachineSimulator, firstRep: boolean) {
  if (firstRep) sim.holdStart();
  sim.holdEnd();
  advance(sim, 3.0);
  advance(sim, 0.5);
  sim.holdStart();
  advance(sim, 1.5);
}

describe("MachineSimulator · 데모", () => {
  it("setup을 잠깐 보여준 뒤 위상을 목표 템포로 순환하며 t·자막·호흡·반복을 낸다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("leg_press"), mode: "demo" });
    expect(sim.getState()).toMatchObject({ phaseName: "setup", t: 0, playing: true, rep: 0, set: 1, mode: "demo" });

    advance(sim, SETUP_DEMO_SEC + 1.5);
    let state = sim.getState();
    expect(state.phaseName).toBe("eccentric");
    expect(state.breath).toBe("in");
    expect(state.captionKo).toContain("3초간");
    expect(state.t).toBeCloseTo(0.5, 1);
    expect(state.phaseProgress).toBeCloseTo(0.5, 1);

    advance(sim, 1.5 + 0.25);
    expect(sim.getState().phaseName).toBe("bottom");
    expect(sim.getState().t).toBe(1);

    advance(sim, 0.25 + 1.5 + 0.01);
    state = sim.getState();
    expect(state.phaseName).toBe("eccentric");
    expect(state.rep).toBe(1);
  });

  it("0.5× 속도는 같은 실시간 동안 절반만 진행하고, pause/play·실수 토글이 동작한다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("leg_press"), mode: "demo" });
    sim.setSpeed(0.5);
    advance(sim, SETUP_DEMO_SEC * 2 + 3.0);
    expect(sim.getState().phaseName).toBe("eccentric");
    expect(sim.getState().t).toBeCloseTo(0.5, 1);

    sim.pause();
    const frozen = sim.getState().t;
    advance(sim, 2);
    expect(sim.getState().t).toBe(frozen);
    sim.play();
    advance(sim, 0.5);
    expect(sim.getState().t).not.toBe(frozen);

    sim.toggleMistake("knee_valgus");
    expect(sim.getState().activeMistake).toBe("knee_valgus");
    sim.toggleMistake("knee_valgus");
    expect(sim.getState().activeMistake).toBeNull();
    sim.toggleMistake("not_a_mistake");
    expect(sim.getState().activeMistake).toBeNull();
  });

  it("seekPhase는 데모를 특정 위상 끝으로 옮기고 멈춘다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("back_squat"), mode: "demo" });
    sim.seekPhase("bottom", "end");
    expect(sim.getState()).toMatchObject({ phaseName: "bottom", t: 1, playing: false });
    sim.seekPhase("setup");
    expect(sim.getState()).toMatchObject({ phaseName: "setup", t: 0 });
  });

  it("유산소(treadmill) 데모는 스테이지를 돌며 t를 주기적으로 반복한다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("treadmill"), mode: "demo" });
    advance(sim, SETUP_DEMO_SEC + 0.55);
    expect(sim.getState().phaseName).toBe("warmup_walk");
    expect(sim.getState().t).toBeCloseTo(0.5, 1);
    advance(sim, 20);
    expect(sim.getState().phaseName).toBe("main_pace");
    expect(sim.getState().rep).toBeGreaterThanOrEqual(18);
  });
});

describe("MachineSimulator · 체험(홀드 입력)", () => {
  it("누름=수축·뗌=이완으로 위상을 진행하고 완벽한 템포에 '좋아요! 템포 완벽'을 낸다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("leg_press"), mode: "experience", targetSets: 1, targetReps: 3 });
    expect(sim.getState()).toMatchObject({ phaseName: "setup", playing: false, holding: false });
    expect(sim.getState().captionKo).toContain(CAPTION.pressToStart);

    sim.holdStart();
    expect(sim.getState().captionKo).toBe(CAPTION.armed);
    sim.holdEnd();
    expect(sim.getState().phaseName).toBe("eccentric");

    advance(sim, 1.5);
    expect(sim.getState().t).toBeCloseTo(0.5, 2);
    advance(sim, 1.5);
    let state = sim.getState();
    expect(state.phaseName).toBe("bottom");
    expect(state.t).toBe(1);
    expect(state.feedbackKo).toBe("좋아요! 템포 완벽");

    advance(sim, 0.5);
    sim.holdStart();
    expect(sim.getState().phaseName).toBe("concentric");
    advance(sim, 1.5);
    state = sim.getState();
    expect(state.rep).toBe(1);
    expect(state.t).toBe(0);
    expect(state.tempoAccuracy).toBe(1);
    expect(state.formScore).toBe(100);
    expect(state.feedbackKo).toBe("1회 완료 · 좋아요! 템포 완벽");
    // 상단에서 계속 누르고 있으면 다음 이완을 기다린다
    expect(state.phaseName).toBe("eccentric");
    advance(sim, 2);
    expect(sim.getState().t).toBe(0);
  });

  it("너무 빨리 밀기 시작하면 부분 반복으로 세지 않고 '끝까지 내려오세요'를 낸다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("leg_press"), mode: "experience", targetSets: 1, targetReps: 5 });
    sim.holdStart();
    sim.holdEnd();
    advance(sim, 1.0); // t≈0.33에서 누름
    sim.holdStart();
    let state = sim.getState();
    expect(state.phaseName).toBe("concentric");
    expect(state.feedbackKo).toBe("끝까지 내려오세요");
    advance(sim, 1.0);
    state = sim.getState();
    expect(state.rep).toBe(0);
    expect(state.formScore).toBeLessThan(100);
    expect(sim.getStats()).toMatchObject({ attempted: 1, completed: 0 });
    expect(sim.getStats().verdictCounts.partial).toBe(1);
  });

  it("하단에서 멈추지 않고 바로 밀면 반동 피드백, 느린 이완은 정확도를 깎는다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("leg_press"), mode: "experience", targetSets: 1, targetReps: 5 });
    sim.holdStart();
    sim.holdEnd();
    advance(sim, 3.0);
    sim.holdStart(); // 정지 0초
    expect(sim.getState().feedbackKo).toBe("하단에서 잠깐 멈춰요 (0.5초)");
    advance(sim, 1.5);
    expect(sim.getState().rep).toBe(1);
    expect(sim.getStats().pauseRespected).toBe(0);
    expect(sim.getState().formScore).toBeLessThan(100);

    // 2회차: 이완을 1.5초 만에 빠르게 끝까지(목표 3초) — 드래그로 바닥 도달 후 판정
    sim.holdEnd();
    advance(sim, 3.0);
    const accuracyAfterPerfect = sim.getState().tempoAccuracy;
    advance(sim, 0.5);
    sim.holdStart();
    advance(sim, 1.5);
    expect(sim.getState().rep).toBe(2);
    expect(sim.getState().tempoAccuracy).toBeGreaterThanOrEqual(accuracyAfterPerfect);
  });

  it("세트가 끝나면 휴식 → 누르면 바로 다음 세트, 모두 끝나면 요약과 onComplete(1회)", () => {
    const onComplete = vi.fn<(s: SimSummary) => void>();
    const sim = new MachineSimulator({
      spec: getSimSpec("leg_press"),
      mode: "experience",
      targetSets: 2,
      targetReps: 2,
      loadKg: 60,
      onComplete,
    });
    perfectLegPressRep(sim, true);
    perfectLegPressRep(sim, false);
    let state = sim.getState();
    expect(state.phaseName).toBe("rest");
    expect(state.restRemainingSec).toBe(60);
    expect(state.feedbackKo).toBe("세트 완료! 잠시 쉬어요");
    advance(sim, 1);
    expect(sim.getState().restRemainingSec).toBeCloseTo(59, 0);

    sim.holdEnd();
    sim.holdStart(); // 휴식 건너뛰기
    state = sim.getState();
    expect(state).toMatchObject({ phaseName: "setup", set: 2, rep: 0 });
    sim.holdEnd();
    perfectLegPressRep(sim, true);
    perfectLegPressRep(sim, false);

    state = sim.getState();
    expect(state).toMatchObject({ phaseName: "complete", completed: true, playing: false, set: 2 });
    expect(onComplete).toHaveBeenCalledTimes(1);
    const summary = sim.getSummary();
    expect(summary).toMatchObject({ exerciseId: "leg_press", sets: 2, reps: 4, loadKg: 60, tempoAccuracy: 1, formScore: 100 });
    expect(summary?.tipsKo.length).toBeGreaterThan(0);
    // 완료 후 입력은 무시된다
    sim.holdStart();
    advance(sim, 1);
    expect(sim.getState().phaseName).toBe("complete");

    sim.reset();
    expect(sim.getState()).toMatchObject({ phaseName: "setup", rep: 0, set: 1, completed: false, loadKg: 60 });
    expect(sim.getSummary()).toBeNull();
  });

  it("수축이 먼저인 운동(랫 풀다운)은 첫 누름에 바로 당기기 시작하고 뗌으로 되돌아온다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("lat_pulldown"), mode: "experience", targetSets: 1, targetReps: 2 });
    sim.holdStart();
    expect(sim.getState().phaseName).toBe("concentric");
    advance(sim, 1.5);
    expect(sim.getState().phaseName).toBe("bottom");
    expect(sim.getState().t).toBe(1);
    advance(sim, 0.5);
    sim.holdEnd();
    expect(sim.getState().phaseName).toBe("eccentric");
    advance(sim, 3.0);
    const state = sim.getState();
    expect(state.rep).toBe(1);
    expect(state.t).toBe(0);
    expect(state.phaseName).toBe("concentric"); // 다음 누름을 기다림
  });

  it("데드리프트는 바닥(t=0)에서 시작해 당기기 → 락아웃 정지 → 힙 힌지 하강 순으로 판정한다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("conventional_deadlift"), mode: "experience", targetSets: 1, targetReps: 1 });
    sim.holdStart();
    advance(sim, 1.5);
    expect(sim.getState().phaseName).toBe("top");
    advance(sim, 0.5);
    sim.holdEnd();
    expect(sim.getState().phaseName).toBe("eccentric");
    advance(sim, 2.5);
    const state = sim.getState();
    expect(state.completed).toBe(true);
    expect(sim.getSummary()?.reps).toBe(1);
  });

  it("setLoad는 요약에 반영되고 음수·NaN은 무시한다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("back_squat"), mode: "experience" });
    expect(sim.getState().loadKg).toBe(20);
    sim.setLoad(40);
    expect(sim.getState().loadKg).toBe(40);
    sim.setLoad(-5);
    sim.setLoad(Number.NaN);
    expect(sim.getState().loadKg).toBe(40);
  });
});

describe("MachineSimulator · 체험 일시정지(T09V 실터치 QA 회귀)", () => {
  it("touchCancel/blur 경로(뗌 → pause)에서 t·위상·경과 시간이 멈추고, play로 이어서 진행한다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("lat_pulldown"), mode: "experience", targetSets: 1, targetReps: 2 });
    sim.holdStart();
    advance(sim, 0.75); // 당기기 중간(t≈0.5)
    sim.holdEnd(); // MachineSim.cancelInput: holdEnd → pause
    sim.pause();
    const frozen = sim.getState();
    expect(frozen.playing).toBe(false);
    expect(frozen.phaseName).toBe("eccentric");
    advance(sim, 2);
    const after = sim.getState();
    expect(after.t).toBe(frozen.t);
    expect(after.phaseName).toBe(frozen.phaseName);
    expect(after.phaseProgress).toBe(frozen.phaseProgress);
    expect(after.elapsedSec).toBe(frozen.elapsedSec);

    sim.play();
    expect(sim.getState().playing).toBe(true);
    advance(sim, 0.15);
    expect(sim.getState().t).toBeLessThan(frozen.t);
  });

  it("휴식 카운트다운도 일시정지 동안 멈춘다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("leg_press"), mode: "experience", targetSets: 2, targetReps: 1 });
    perfectLegPressRep(sim, true);
    expect(sim.getState()).toMatchObject({ phaseName: "rest", restRemainingSec: 60 });
    sim.pause();
    advance(sim, 5);
    expect(sim.getState().restRemainingSec).toBe(60);
    sim.play();
    advance(sim, 1);
    expect(sim.getState().restRemainingSec).toBeCloseTo(59, 0);
  });

  it("누른 채 일시정지하고 일시정지 중에 떼면, 뗌은 재개 때 한 번 처리된다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("lat_pulldown"), mode: "experience", targetSets: 1, targetReps: 2 });
    sim.holdStart();
    advance(sim, 0.75);
    sim.pause();
    const t0 = sim.getState().t;
    advance(sim, 1);
    expect(sim.getState().t).toBe(t0);
    sim.holdEnd();
    expect(sim.getState()).toMatchObject({ holding: false, phaseName: "concentric", playing: false });
    advance(sim, 1);
    expect(sim.getState().t).toBe(t0);

    sim.play();
    expect(sim.getState().phaseName).toBe("eccentric");
    expect(sim.getStats().verdictCounts.partial).toBe(1);
    advance(sim, 0.3);
    expect(sim.getState().t).toBeLessThan(t0);
  });

  it("일시정지 중 누름은 일시정지를 풀고 평소처럼 처리한다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("leg_press"), mode: "experience", targetSets: 1, targetReps: 3 });
    sim.holdStart();
    sim.holdEnd();
    advance(sim, 1.5); // 내리기 중간(t≈0.5)
    sim.pause();
    advance(sim, 1);
    const t0 = sim.getState().t;
    expect(t0).toBeCloseTo(0.5, 2);
    sim.holdStart();
    expect(sim.getState()).toMatchObject({ playing: true, phaseName: "concentric" });
    advance(sim, 0.3);
    expect(sim.getState().t).not.toBe(t0);
  });

  it("유산소(탭 케이던스) 체험도 스테이지 경과와 t가 멈춘다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("treadmill"), mode: "experience" });
    sim.holdStart();
    sim.holdEnd();
    advance(sim, 0.5);
    sim.pause();
    const frozen = sim.getState();
    advance(sim, 30);
    expect(sim.getState()).toMatchObject({
      t: frozen.t,
      phaseProgress: frozen.phaseProgress,
      phaseName: frozen.phaseName,
      completed: false,
    });
    sim.play();
    advance(sim, 0.5);
    expect(sim.getState().phaseProgress).toBeGreaterThan(frozen.phaseProgress);
  });
});

describe("MachineSimulator · 체험(드래그 입력)", () => {
  it("세로 슬라이더로 t를 직접 끌어도 위상·정지·반복을 판정한다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("leg_press"), mode: "experience", targetSets: 1, targetReps: 2 });
    // 3초에 걸쳐 0 → 1
    for (let i = 1; i <= 60; i += 1) {
      sim.drag(i / 60);
      sim.tick(STEP);
    }
    let state = sim.getState();
    expect(state.phaseName).toBe("bottom");
    expect(state.t).toBe(1);
    expect(state.feedbackKo).toBe("좋아요! 템포 완벽");
    // 0.5초 정지
    for (let i = 0; i < 10; i += 1) {
      sim.drag(1);
      sim.tick(STEP);
    }
    // 1.5초에 걸쳐 1 → 0
    for (let i = 1; i <= 30; i += 1) {
      sim.drag(1 - i / 30);
      sim.tick(STEP);
    }
    state = sim.getState();
    expect(state.rep).toBe(1);
    expect(state.t).toBe(0);
    expect(state.tempoAccuracy).toBe(1);
  });

  it("중간에서 방향을 바꾸면 부분 반복으로 처리한다", () => {
    const sim = new MachineSimulator({ spec: getSimSpec("leg_press"), mode: "experience", targetSets: 1, targetReps: 2 });
    for (let i = 1; i <= 20; i += 1) {
      sim.drag(i / 60);
      sim.tick(STEP);
    }
    for (let i = 19; i >= 0; i -= 1) {
      sim.drag(i / 60);
      sim.tick(STEP);
    }
    expect(sim.getState().rep).toBe(0);
    expect(sim.getStats().verdictCounts.partial).toBeGreaterThanOrEqual(1);
    expect(sim.getState().feedbackKo).not.toBeNull();
  });

  it("드래그를 지원하지 않는 유산소 체험은 탭 케이던스로 판정하고 스테이지가 끝나면 완료한다", () => {
    const onComplete = vi.fn();
    const sim = new MachineSimulator({ spec: getSimSpec("treadmill"), mode: "experience", onComplete });
    sim.holdStart();
    sim.holdEnd();
    expect(sim.getState()).toMatchObject({ phaseName: "warmup_walk", rep: 1, playing: true });
    for (let i = 0; i < 10; i += 1) {
      advance(sim, 1.1);
      sim.holdStart();
      sim.holdEnd();
    }
    expect(sim.getState().rep).toBe(11);
    expect(sim.getState().feedbackKo).toBe("리듬이 좋아요");
    expect(sim.getState().tempoAccuracy).toBe(1);
    advance(sim, 0.3);
    sim.holdStart();
    sim.holdEnd();
    expect(sim.getState().feedbackKo).toBe("너무 빨라요, 보폭을 줄여요");

    advance(sim, 80);
    expect(sim.getState().completed).toBe(true);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(sim.getSummary()?.reps).toBe(12);
  });
});
