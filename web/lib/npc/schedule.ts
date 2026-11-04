const MINUTE = 60_000;
const HALF_HOUR = 30 * MINUTE;
const KST_OFFSET = 9 * 60 * MINUTE;
export const YOGA_DURATION_MS = 3 * MINUTE;
export const POSING_DURATION_MS = MINUTE;
export const POSING_TRAINERS = [
  "trainer_lower",
  "trainer_upper",
  "trainer_free",
] as const;

export function kstDate(now: number) {
  return new Date(now + KST_OFFSET).toISOString().slice(0, 10);
}
/** Asia/Seoul has no DST; epoch slots remain deterministic across browser timezones. */
export function getNpcSchedule(now: number) {
  const start = Math.floor(now / HALF_HOUR) * HALF_HOUR;
  const next = start + HALF_HOUR;
  const posingStart =
    Math.floor((now - 15 * MINUTE) / HALF_HOUR) * HALF_HOUR + 15 * MINUTE;
  const kstDayStart =
    Math.floor((posingStart + KST_OFFSET) / 86_400_000) * 86_400_000 -
    KST_OFFSET;
  const posingIndex = Math.floor((posingStart - kstDayStart) / HALF_HOUR);
  return {
    yoga: {
      id: `yoga:${start}`,
      start,
      end: start + YOGA_DURATION_MS,
      active: now >= start && now < start + YOGA_DURATION_MS,
    },
    upcomingYoga: {
      id: `yoga:${next}`,
      start: next,
      end: next + YOGA_DURATION_MS,
      reminder: now >= next - MINUTE && now < next,
    },
    posing: {
      id: `posing:${posingStart}`,
      start: posingStart,
      active: now >= posingStart && now < posingStart + MINUTE,
      trainerId: POSING_TRAINERS[posingIndex % 3],
    },
  };
}
export function breathAt(elapsedMs: number) {
  const seconds = Math.max(0, Math.floor(elapsedMs / 1000));
  return {
    phase: seconds % 8 < 4 ? "들이마시기" : "내쉬기",
    count: (seconds % 4) + 1,
    cycle: Math.floor(seconds / 8) + 1,
  };
}
