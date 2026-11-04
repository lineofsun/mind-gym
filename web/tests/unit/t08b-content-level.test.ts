// @vitest-environment node
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import fixture from "../../content/routines/beginner-strength-2d.json" with { type: "json" };
import {
  normalizeUserLevel,
  resolveLevelValue,
  routineLevels,
} from "../../lib/content/level-values.ts";
import { resolveRoutineExercise } from "../../lib/content/routines.ts";
import {
  levelValueSchema,
  routineExerciseSchema,
  routineSchema,
} from "../../lib/content/schemas.ts";
import type { Routine, RoutineExercise } from "../../lib/content/schemas.ts";
import { syncContent } from "../../lib/content/sync.ts";

const webRoot = fileURLToPath(new URL("../../", import.meta.url));
const tempRoots: string[] = [];
afterEach(async () => {
  for (const root of tempRoots.splice(0)) {
    const child = relative(tmpdir(), root);
    if (child.startsWith("..") || !child.startsWith("mind-gym-t08b-content-"))
      throw new Error("Unexpected temporary directory");
    await rm(root, { recursive: true, force: true });
  }
});

function beginnerRoutine(exerciseId = "conventional_deadlift"): Routine {
  return {
    ...structuredClone(routineSchema.parse(fixture)),
    level: ["beginner", "intermediate"],
    daysPerWeek: 1,
    weeks: [
      {
        week: 1,
        focusKo: "초급 안전 검증용",
        sessions: [
          {
            day: "첫날",
            exercises: [
              {
                exerciseId,
                sets: "3",
                reps: "6-10",
                restSec: [120, 180],
                rir: 2,
              },
            ],
          },
        ],
      },
    ],
  };
}

describe("D9 수준별 값 선택", () => {
  it("기존 스칼라·휴식 튜플과 0을 그대로 보존합니다", () => {
    expect(resolveLevelValue("8-10", "advanced")).toBe("8-10");
    expect(resolveLevelValue(0, "beginner")).toBe(0);
    const range: [number, number] = [90, 120];
    expect(resolveLevelValue(range, "intermediate")).toBe(range);
  });

  it("사용자 수준을 우선하고 가장 가까운 낮은 수준으로만 내려갑니다", () => {
    expect(
      resolveLevelValue<number>(
        { beginner: 3, intermediate: 2, advanced: 1 },
        "intermediate",
      ),
    ).toBe(2);
    expect(
      resolveLevelValue<number>({ beginner: 3, intermediate: 2 }, "advanced"),
    ).toBe(2);
    expect(
      resolveLevelValue<number>({ beginner: 3, advanced: 1 }, "intermediate"),
    ).toBe(3);
    expect(
      resolveLevelValue<number>({ advanced: 1 }, "beginner"),
    ).toBeUndefined();
    expect(resolveLevelValue<number>({ intermediate: 1 }, "beginner", 3)).toBe(
      3,
    );
    expect(resolveLevelValue(undefined, "beginner", "기존 스칼라")).toBe(
      "기존 스칼라",
    );
  });

  it("미지정·입문 수준은 초급을 쓰고 상속된 속성은 선택하지 않습니다", () => {
    expect(normalizeUserLevel()).toBe("beginner");
    expect(normalizeUserLevel("novice")).toBe("beginner");
    expect(resolveLevelValue<number>({ beginner: 2, intermediate: 1 })).toBe(2);
    expect(resolveLevelValue<number>({ beginner: 2 }, "novice")).toBe(2);
    const inherited = Object.create({ beginner: 9 }) as { beginner?: number };
    expect(resolveLevelValue(inherited, "beginner", 2)).toBe(2);
  });

  it("루틴 라벨 문자열·배열을 지원하고 반환 배열을 변경해도 원본을 보존합니다", () => {
    expect(routineLevels("beginner")).toEqual(["beginner"]);
    const labels: ("beginner" | "intermediate")[] = [
      "beginner",
      "intermediate",
    ];
    routineLevels(labels).pop();
    expect(labels).toEqual(["beginner", "intermediate"]);
  });
});

describe("D9 처방 스키마와 추가 필드 보존", () => {
  it("다섯 처방 필드를 해석하고 깊은 확장 필드를 그대로 남깁니다", () => {
    const source = {
      exerciseId: "leg_extension",
      sets: {
        beginner: "2",
        intermediate: "3",
        futureNote: { keep: [true, null] },
      },
      reps: { beginner: "10-12", advanced: "6-8" },
      restSec: { beginner: [90, 120], intermediate: [60, 90] },
      rir: { beginner: 2, intermediate: 1 },
      tempo: { beginner: "3-1-2", advanced: "2-0-1" },
      futureSafety: { cues: [{ text: "확장 메모", keep: true }] },
    };
    const parsed = routineExerciseSchema.parse(source);
    expect(parsed).toEqual(source);
    expect(resolveRoutineExercise(parsed, "intermediate")).toMatchObject({
      exerciseId: "leg_extension",
      sets: "3",
      reps: "10-12",
      restSec: [60, 90],
      rir: 1,
      tempo: "3-1-2",
      futureSafety: source.futureSafety,
    });
    expect(source.rir).toEqual({ beginner: 2, intermediate: 1 });
  });

  it("빈 지도·오타만 있는 지도·잘못된 분기 값을 거부합니다", () => {
    const numeric = levelValueSchema(z.number().min(0));
    for (const invalid of [
      {},
      { beginer: 2 },
      { beginner: "2" },
      { intermediate: -1 },
    ])
      expect(numeric.safeParse(invalid).success).toBe(false);
    const base = beginnerRoutine().weeks[0].sessions[0].exercises[0];
    expect(
      routineExerciseSchema.safeParse({
        ...base,
        restSec: { beginner: [120, 90] },
      }).success,
    ).toBe(false);
    expect(
      routineExerciseSchema.safeParse({ ...base, tempo: { beginner: "" } })
        .success,
    ).toBe(false);
  });

  it("비어 있거나 중복된 대상 라벨을 거부하고 초·중급 배열은 허용합니다", () => {
    const routine = beginnerRoutine();
    expect(routineSchema.safeParse(routine).success).toBe(true);
    expect(routineSchema.safeParse({ ...routine, level: [] }).success).toBe(
      false,
    );
    expect(
      routineSchema.safeParse({ ...routine, level: ["beginner", "beginner"] })
        .success,
    ).toBe(false);
  });
});

describe("D9 초급 안전 린트", () => {
  it.each([
    {
      id: "back_squat",
      patch: { rir: { beginner: 1, intermediate: 3 } },
      field: "rir",
    },
    { id: "bench_press", patch: { rir: 1 }, field: "rir" },
    { id: "conventional_deadlift", patch: { rir: 1 }, field: "rir" },
    {
      id: "conventional_deadlift",
      patch: { reps: { beginner: "8-12", intermediate: "6-8" } },
      field: "reps",
    },
    { id: "conventional_deadlift", patch: { reps: "AMRAP" }, field: "reps" },
    {
      id: "back_squat",
      patch: { restSec: { beginner: [90, 180], advanced: [120, 180] } },
      field: "restSec",
    },
    {
      id: "conventional_deadlift",
      patch: { restSec: [119, 180] },
      field: "restSec",
    },
    { id: "bench_press", patch: { restSec: [89, 120] }, field: "restSec" },
    { id: "back_squat", patch: { rir: { intermediate: 2 } }, field: "rir" },
  ])(
    "$id의 잘못되거나 해결할 수 없는 초급 $field 값을 거부합니다",
    ({ id, patch, field }) => {
      const routine = beginnerRoutine(id);
      Object.assign(routine.weeks[0].sessions[0].exercises[0], patch);
      const parsed = routineSchema.safeParse(routine);
      expect(parsed.success).toBe(false);
      if (!parsed.success)
        expect(
          parsed.error.issues.some(
            (issue) =>
              issue.path.at(-1) === field &&
              issue.message.startsWith("D9 초급 안전"),
          ),
        ).toBe(true);
    },
  );

  it("안전한 초급 분기만 검사해 중급 분기와 원본을 바꾸지 않습니다", () => {
    const routine = beginnerRoutine();
    Object.assign(routine.weeks[0].sessions[0].exercises[0], {
      reps: { beginner: "6~10회", intermediate: "12" },
      rir: { beginner: 2, intermediate: 1 },
      restSec: { beginner: [120, 180], intermediate: [60, 90] },
    });
    expect(routineSchema.parse(routine)).toEqual(routine);
    const advancedOnly = beginnerRoutine();
    advancedOnly.level = "advanced";
    advancedOnly.weeks[0].sessions[0].exercises[0].rir = 1;
    expect(routineSchema.safeParse(advancedOnly).success).toBe(true);
  });

  it("누락 수준을 높은 분기로 대체하지 않고 모든 안전 오류를 함께 보고합니다", () => {
    const routine = beginnerRoutine();
    Object.assign(routine.weeks[0].sessions[0].exercises[0], {
      reps: { advanced: "6" },
      rir: { advanced: 2 },
      restSec: { advanced: [180, 240] },
    });
    const parsed = routineSchema.safeParse(routine);
    expect(parsed.success).toBe(false);
    if (!parsed.success)
      expect(
        parsed.error.issues.map((issue) => issue.path.at(-1)).sort(),
      ).toEqual(["reps", "restSec", "rir"]);
  });
});

describe("D9 실제 콘텐츠 동기화", () => {
  it("3주차 머신 고립 9종만 분기하고 다른 주차·복합 운동은 유지합니다", async () => {
    const file = resolve(
      webRoot,
      "../research/out/routines/persona-lower_lover-4d.json",
    );
    const routine = routineSchema.parse(
      JSON.parse(await readFile(file, "utf8")),
    );
    expect(routine.level).toEqual(["beginner", "intermediate"]);
    const changed: RoutineExercise[] = [];
    for (const week of routine.weeks)
      for (const session of week.sessions)
        for (const exercise of session.exercises) {
          if (typeof exercise.rir === "object") {
            expect(week.week).toBe(3);
            expect(exercise.rir).toEqual({ beginner: 2, intermediate: 1 });
            expect(resolveRoutineExercise(exercise).rir).toBe(2);
            expect(resolveRoutineExercise(exercise, "intermediate").rir).toBe(
              1,
            );
            changed.push(exercise);
          } else expect(exercise.rir).toBe(2);
        }
    expect(changed.map((exercise) => exercise.exerciseId).sort()).toEqual(
      [
        "leg_extension",
        "calf_raise",
        "leg_curl",
        "glute_machine",
        "hip_abduction",
        "hip_adduction",
        "pec_deck",
        "biceps_curl_machine",
        "triceps_extension_machine",
      ].sort(),
    );
    expect(routine.progression).toContain("3주 차");
  });

  it("46/44/12와 추가 필드를 손실 없이 복사하고 두 번째 동기화는 변경하지 않습니다", async () => {
    const tempRoot = await mkdtemp(resolve(tmpdir(), "mind-gym-t08b-content-"));
    tempRoots.push(tempRoot);
    const options = {
      sourceRoot: resolve(webRoot, "../research/out"),
      contentRoot: resolve(tempRoot, "content"),
      catalogRoot: resolve(tempRoot, "catalog"),
    };
    const first = await syncContent(options);
    expect(first.counts).toEqual({ exercises: 46, routines: 44, poses: 12 });
    const target = resolve(
      options.contentRoot,
      "routines/persona-lower_lover-4d.json",
    );
    expect(await readFile(target)).toEqual(
      await readFile(
        resolve(options.sourceRoot, "routines/persona-lower_lover-4d.json"),
      ),
    );
    const modified = (await stat(target)).mtimeMs;
    const second = await syncContent(options);
    expect(second.written).toBe(0);
    expect(second.removed).toBe(0);
    expect(second.unchanged).toBe(first.written);
    expect((await stat(target)).mtimeMs).toBe(modified);
  });
});
