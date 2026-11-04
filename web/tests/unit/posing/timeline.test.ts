// @vitest-environment node
import { describe, expect, it } from "vitest";
import { posingRoutines } from "../../../lib/posing/catalog.ts";
import {
  practiceDuration,
  practiceRemaining,
  sampleRoutine,
  validateRoutineTiming,
} from "../../../lib/posing/timeline.ts";

describe.each(posingRoutines)("$trainerId 1분 시퀀스", (routine) => {
  it("빈 구간·중복 구간 없이 정확히 60초를 구성한다", () =>
    expect(validateRoutineTiming(routine)).toEqual([]));
  it("음수 시간은 첫 프레임, 정확히 60초는 종료다", () => {
    expect(sampleRoutine(routine, -200).step).toBe(routine.steps[0]);
    expect(sampleRoutine(routine, 59_999).done).toBe(false);
    expect(sampleRoutine(routine, 60_000)).toMatchObject({
      done: true,
      step: null,
      remainingSec: 0,
    });
    expect(sampleRoutine(routine, 90_000).done).toBe(true);
  });
  it("전환·유지 경계를 모든 구간에서 정확히 판정한다", () => {
    for (const step of routine.steps) {
      expect(sampleRoutine(routine, step.startSec * 1000).step).toBe(step);
      expect(sampleRoutine(routine, step.endSec * 1000 - 1).step).toBe(step);
      if (step.transitionSec > 0) {
        expect(
          sampleRoutine(
            routine,
            (step.startSec + step.transitionSec) * 1000 - 1,
          ).holding,
        ).toBe(false);
        expect(
          sampleRoutine(routine, (step.startSec + step.transitionSec) * 1000)
            .holding,
        ).toBe(true);
      }
    }
  });
  it("프레임이 건너뛰어도 현재 시점의 구간으로 이동한다", () => {
    const sample = sampleRoutine(routine, 42_300);
    expect(sample.step!.startSec).toBeLessThanOrEqual(42.3);
    expect(sample.step!.endSec).toBeGreaterThan(42.3);
    expect(sample.remainingSec).toBe(18);
  });
});
describe("체험 유지 카운트", () => {
  it.each([
    [0, 3],
    [3, 3],
    [4, 4],
    [5, 5],
    [20, 5],
    [NaN, 5],
  ])("%s초 요청은 %s초", (input, expected) =>
    expect(practiceDuration(input)).toBe(expected),
  );
  it("시작·초 경계·완료를 표시한다", () => {
    expect(practiceRemaining(5, 0)).toBe(5);
    expect(practiceRemaining(5, 999)).toBe(5);
    expect(practiceRemaining(5, 1000)).toBe(4);
    expect(practiceRemaining(5, 4999)).toBe(1);
    expect(practiceRemaining(5, 5000)).toBe(0);
    expect(practiceRemaining(5, 8000)).toBe(0);
  });
});
