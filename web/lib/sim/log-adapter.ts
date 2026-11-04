/**
 * 운동기록 자동 저장 어댑터(마스터 §6.9 ⑥, `source: 'experience'`).
 * 실제 저장(Supabase `workout_logs`)과 성장 포인트 반영은 T08이 어댑터를 구현해 연결한다.
 * 여기서는 인터페이스·엔트리 변환·테스트용 메모리 어댑터만 둔다.
 */
import type { ExperienceLogEntry, SimSummary, WorkoutLogAdapter } from "./types";

/** 체험 완료 성장 포인트(마스터 §6.7·§6.9) */
export const EXPERIENCE_GROWTH_POINTS = 3;

export function toExperienceLogEntry(
  summary: SimSummary,
  options: { lessonCompleted?: boolean; performedAt?: Date } = {},
): ExperienceLogEntry {
  return {
    exerciseId: summary.exerciseId,
    source: "experience",
    sets: summary.sets,
    reps: summary.reps,
    loadKg: summary.loadKg,
    tempoAccuracy: summary.tempoAccuracy,
    formScore: summary.formScore,
    performedAt: (options.performedAt ?? new Date()).toISOString(),
    growthPoints: summary.reps > 0 ? EXPERIENCE_GROWTH_POINTS : 0,
    lessonCompleted: options.lessonCompleted ?? false,
  };
}

export interface MemoryWorkoutLogAdapter extends WorkoutLogAdapter {
  readonly entries: ExperienceLogEntry[];
}

/** 테스트·샌드박스용: 메모리에만 쌓는다 */
export function createMemoryWorkoutLogAdapter(): MemoryWorkoutLogAdapter {
  const entries: ExperienceLogEntry[] = [];
  return {
    entries,
    async saveExperience(entry) {
      entries.push(entry);
    },
  };
}

export const noopWorkoutLogAdapter: WorkoutLogAdapter = {
  async saveExperience() {},
};
