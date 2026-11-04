// Browser-safe: static JSON only. Node I/O lives in sync.ts and is never re-exported.
import { exercises, sourceRegistry } from "./exercises.generated.ts";
import type { ContentSource, Exercise } from "./schemas.ts";

export type {
  ContentSource,
  Exercise,
  Pose,
  Routine,
  RoutineExercise,
  SourceRegistry,
} from "./schemas.ts";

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

export const allExercises: Exercise[] = exercises;
export const exerciseCatalog: Readonly<Record<string, Exercise>> =
  Object.freeze(
    Object.fromEntries(allExercises.map((exercise) => [exercise.id, exercise])),
  );

export function getExercise(id: string): Exercise | undefined {
  return Object.hasOwn(exerciseCatalog, id) ? exerciseCatalog[id] : undefined;
}

export const loadExercise = getExercise;

export function getSource(id: string): ContentSource | undefined {
  return Object.hasOwn(sourceRegistry, id)
    ? { ...sourceRegistry[id], id }
    : undefined;
}

export function getExerciseSources(exerciseId: string): ContentSource[] {
  return (getExercise(exerciseId)?.sources ?? [])
    .map(getSource)
    .filter((source): source is ContentSource => source !== undefined);
}
