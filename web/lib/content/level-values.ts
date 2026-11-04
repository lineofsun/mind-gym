export const prescriptionLevels = [
  "beginner",
  "intermediate",
  "advanced",
] as const;
export type PrescriptionLevel = (typeof prescriptionLevels)[number];
export type UserLevel = "novice" | PrescriptionLevel;
export type RoutineLevel = UserLevel | UserLevel[];
export type LevelValue<T> = T | Partial<Record<PrescriptionLevel, T>>;

/** Missing experience and novice profiles use the lowest prescription tier. */
export function normalizeUserLevel(
  level?: UserLevel | null,
): PrescriptionLevel {
  return level === "intermediate" || level === "advanced" ? level : "beginner";
}

/** Never use a higher tier. An unresolved map needs an explicit scalar fallback. */
export function resolveLevelValue<T>(
  value: LevelValue<T> | undefined,
  userLevel: UserLevel | null | undefined,
  scalarFallback: T,
): T;
export function resolveLevelValue<T>(
  value: LevelValue<T> | undefined,
  userLevel?: UserLevel | null,
): T | undefined;
export function resolveLevelValue<T>(
  value: LevelValue<T> | undefined,
  userLevel?: UserLevel | null,
  scalarFallback?: T,
): T | undefined {
  if (value === undefined || value === null) return scalarFallback;
  // Supported scalar prescriptions are text/numbers or a rest range tuple.
  if (typeof value !== "object" || Array.isArray(value)) return value as T;
  const values = value as Partial<Record<PrescriptionLevel, T>>;
  const index = prescriptionLevels.indexOf(normalizeUserLevel(userLevel));
  for (let current = index; current >= 0; current -= 1) {
    const level = prescriptionLevels[current];
    if (Object.hasOwn(values, level) && values[level] !== undefined)
      return values[level];
  }
  return scalarFallback;
}

export function routineLevels(level: RoutineLevel): UserLevel[] {
  return Array.isArray(level) ? [...level] : [level];
}
