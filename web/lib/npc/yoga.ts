import type { ClientApi } from "../client-api/index";
import { kstDate, YOGA_DURATION_MS } from "./schedule.ts";

export interface YogaParticipation {
  eventId: string;
  start: number;
  end: number;
  attendedMs: number;
  lastObservedAt: number;
  eligible: boolean;
}
export function joinYoga(start: number, now: number): YogaParticipation {
  return {
    eventId: `yoga:${start}`,
    start,
    end: start + YOGA_DURATION_MS,
    attendedMs: 0,
    lastObservedAt: now,
    eligible: now <= start + 1000,
  };
}
export function observeYoga(
  p: YogaParticipation,
  now: number,
  visible: boolean,
) {
  const from = Math.max(p.lastObservedAt, p.start),
    to = Math.min(now, p.end);
  const elapsed = Math.max(0, to - from);
  // Hidden tabs and large suspended-clock jumps are not participation.
  if (visible && elapsed <= 2000) p.attendedMs += elapsed;
  p.lastObservedAt = now;
  return p.eligible && now >= p.end && p.attendedMs >= YOGA_DURATION_MS - 1000;
}
export async function saveYogaCompletion(api: ClientApi, p: YogaParticipation) {
  if (!p.eligible || p.attendedMs < YOGA_DURATION_MS - 1000)
    throw new Error("3분 참여를 마친 뒤 기록할 수 있어요.");
  const date = kstDate(p.start);
  // A retry after partial failure is safe: both calls use the same stable event ID.
  const workout = await api.workout.add({
    date,
    exerciseId: "yoga_breathing_3min",
    exerciseName: "요가 3분",
    sets: [],
    durationMin: 3,
    source: "yoga",
    sourceEventId: p.eventId,
  });
  const growth = await api.growth.awardExperience({ id: p.eventId, date });
  return { workout, growth };
}
