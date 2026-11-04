// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  basicPoses,
  getPosingPose,
  getPosingRoutine,
  posingPoses,
  posingRoutines,
} from "../../../lib/posing/catalog.ts";
import {
  BASIC_POSE_IDS,
  POSING_OUTFIT_COLORS,
} from "../../../lib/posing/types.ts";
import { getPosePreset } from "../../../lib/posing/presets.ts";

describe("C01 포징 콘텐츠 연결", () => {
  it("기본 여섯 포즈를 요구 순서로 제공한다", () => {
    expect(basicPoses.map((pose) => pose.id)).toEqual([...BASIC_POSE_IDS]);
    expect(new Set(basicPoses.map((pose) => pose.id)).size).toBe(6);
  });
  it.each([...BASIC_POSE_IDS])(
    "%s의 설명·팁·시간은 리서치 원문과 같다",
    (id) => {
      const research = JSON.parse(
        readFileSync(
          resolve(process.cwd(), `../research/out/poses/${id}.json`),
          "utf8",
        ),
      );
      const pose = getPosingPose(id)!;
      expect(pose.descriptionKo).toEqual(research.descriptionKo);
      expect(pose.keyTipsKo).toEqual(research.keyTipsKo);
      expect(pose.holdSec).toBe(research.holdSec);
      expect(pose.sources.length).toBeGreaterThan(0);
    },
  );
  it("세 트레이너마다 유효한 루틴·의상 색이 있다", () => {
    expect(posingRoutines).toHaveLength(3);
    for (const routine of posingRoutines) {
      expect(getPosingRoutine(routine.id, routine.trainerId)).toBe(routine);
      expect(POSING_OUTFIT_COLORS[routine.trainerId]).toMatch(
        /^#[0-9a-f]{6}$/i,
      );
      routine.steps
        .filter((step) => step.poseId)
        .forEach((step) => expect(getPosingPose(step.poseId)).toBeDefined());
    }
    expect(new Set(Object.values(POSING_OUTFIT_COLORS)).size).toBe(3);
  });
  it("다른 트레이너 루틴이나 알 수 없는 ID를 재생하지 않는다", () => {
    expect(
      getPosingRoutine("posing_time_trainer_lower", "trainer_upper"),
    ).toBeUndefined();
    expect(getPosingRoutine("unknown")).toBeUndefined();
    expect(getPosingPose("unknown")).toBeUndefined();
  });
  it("전체 포즈의 본 프리셋 값은 유한하고 기본 포즈 실루엣은 모두 다르다", () => {
    for (const pose of posingPoses)
      expect(
        Object.values(getPosePreset(pose.id)).flat().every(Number.isFinite),
      ).toBe(true);
    expect(
      new Set(basicPoses.map((pose) => JSON.stringify(getPosePreset(pose.id))))
        .size,
    ).toBe(6);
  });
});
