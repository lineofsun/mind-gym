import { resolveLevelValue, routineLevels } from "./level-values.ts";
import type { LevelValue, RoutineLevel } from "./level-values.ts";

export type RoutineSafetyIssue = { path: (string | number)[]; message: string };
type SafetyRoutine = {
  level: RoutineLevel;
  weeks: {
    sessions: {
      exercises: {
        exerciseId: string;
        rir: LevelValue<number>;
        restSec: LevelValue<[number, number]>;
        reps: LevelValue<string>;
      }[];
    }[];
  }[];
};
const bigThree = new Set([
  "back_squat",
  "bench_press",
  "conventional_deadlift",
]);

function repetitionMaximum(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const range = value.trim().match(/^(\d+)(?:\s*[-–—~]\s*(\d+))?\s*(?:회)?$/);
  if (!range) return undefined;
  const first = Number(range[1]);
  const last = Number(range[2] ?? range[1]);
  return first > 0 && last >= first ? last : undefined;
}

/** D9/D6 checks the beginner interpretation, never a more advanced branch. */
export function beginnerRoutineSafetyIssues(
  routine: SafetyRoutine,
): RoutineSafetyIssue[] {
  if (
    !routineLevels(routine.level).some(
      (level) => level === "beginner" || level === "novice",
    )
  )
    return [];
  const issues: RoutineSafetyIssue[] = [];
  routine.weeks.forEach((week, weekIndex) => {
    week.sessions.forEach((session, sessionIndex) => {
      session.exercises.forEach((exercise, exerciseIndex) => {
        if (!bigThree.has(exercise.exerciseId)) return;
        const base = [
          "weeks",
          weekIndex,
          "sessions",
          sessionIndex,
          "exercises",
          exerciseIndex,
        ];
        const rir = resolveLevelValue<number>(exercise.rir, "beginner");
        if (rir === undefined || rir < 2)
          issues.push({
            path: [...base, "rir"],
            message:
              "D9 초급 안전: 3대 운동의 beginner RIR은 2 이상이어야 합니다.",
          });
        const rest = resolveLevelValue<[number, number]>(
          exercise.restSec,
          "beginner",
        );
        const minimum = exercise.exerciseId === "bench_press" ? 90 : 120;
        if (rest === undefined || rest[0] < minimum)
          issues.push({
            path: [...base, "restSec"],
            message: `D9 초급 안전: ${exercise.exerciseId}의 beginner 최소 휴식은 ${minimum}초 이상이어야 합니다.`,
          });
        if (exercise.exerciseId === "conventional_deadlift") {
          const maximum = repetitionMaximum(
            resolveLevelValue<string>(exercise.reps, "beginner"),
          );
          if (maximum === undefined || maximum > 10)
            issues.push({
              path: [...base, "reps"],
              message:
                "D9 초급 안전: 컨벤셔널 데드리프트 beginner 반복은 검증 가능한 1~10회 범위여야 합니다.",
            });
        }
      });
    });
  });
  return issues;
}
