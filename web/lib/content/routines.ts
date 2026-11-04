import { routines } from "./routines.generated.ts";
import type { Routine } from "./schemas.ts";
import type { RoutineExercise } from "./schemas.ts";
import type { UserLevel } from "./level-values.ts";
import { resolveLevelValue } from "./level-values.ts";

export {
  resolveLevelValue,
  routineLevels,
  normalizeUserLevel,
} from "./level-values.ts";
export type {
  LevelValue,
  PrescriptionLevel,
  RoutineLevel,
  UserLevel,
} from "./level-values.ts";

export function resolveRoutineExercise(
  exercise: RoutineExercise,
  userLevel?: UserLevel | null,
) {
  return {
    ...exercise,
    sets: resolveLevelValue<string>(exercise.sets, userLevel),
    reps: resolveLevelValue<string>(exercise.reps, userLevel),
    restSec: resolveLevelValue<[number, number]>(exercise.restSec, userLevel),
    rir: resolveLevelValue<number>(exercise.rir, userLevel),
    tempo: resolveLevelValue<string>(exercise.tempo, userLevel),
  };
}
export type ResolvedRoutineExercise = ReturnType<typeof resolveRoutineExercise>;

export const allRoutines: Routine[] = routines;
const catalog = new Map(allRoutines.map((routine) => [routine.id, routine]));
export const getRoutine = (id: string): Routine | undefined => catalog.get(id);
export const loadRoutine = getRoutine;
