import type { PosingRoutine } from "./types.ts";

/** [start, end) 구간. 정확히 60초에서 종료하며 마지막 포즈를 다시 재생하지 않습니다. */
export function sampleRoutine(routine: PosingRoutine, elapsedMs: number) {
  const seconds = Number.isFinite(elapsedMs)
    ? Math.max(0, elapsedMs / 1000)
    : 0;
  const done = seconds >= routine.totalSec;
  const step = done
    ? null
    : (routine.steps.find(
        (item) => seconds >= item.startSec && seconds < item.endSec,
      ) ?? null);
  const elapsedInStep = step ? seconds - step.startSec : 0;
  return {
    done,
    step,
    elapsedSec: Math.min(seconds, routine.totalSec),
    remainingSec: Math.max(0, Math.ceil(routine.totalSec - seconds)),
    transition: step
      ? step.transitionSec
        ? Math.min(1, elapsedInStep / step.transitionSec)
        : 1
      : 1,
    holding: !!step && elapsedInStep >= step.transitionSec,
    holdRemainingSec: step
      ? Math.max(
          0,
          Math.ceil(
            step.endSec - Math.max(seconds, step.startSec + step.transitionSec),
          ),
        )
      : 0,
  };
}
export function practiceDuration(holdSec: number) {
  return Math.min(5, Math.max(3, Number.isFinite(holdSec) ? holdSec : 5));
}
export function practiceRemaining(holdSec: number, elapsedMs: number) {
  return Math.max(
    0,
    Math.ceil(practiceDuration(holdSec) - Math.max(0, elapsedMs) / 1000),
  );
}
export function validateRoutineTiming(routine: PosingRoutine): string[] {
  const errors: string[] = [];
  let end = 0;
  for (const step of routine.steps) {
    if (step.startSec !== end)
      errors.push(`구간이 이어지지 않음: ${step.order}`);
    if (
      step.endSec <= step.startSec ||
      step.transitionSec < 0 ||
      step.holdSec < 0 ||
      step.endSec - step.startSec !== step.transitionSec + step.holdSec
    )
      errors.push(`구간 길이 불일치: ${step.order}`);
    end = step.endSec;
  }
  if (end !== routine.totalSec || routine.totalSec !== 60)
    errors.push("루틴은 정확히 60초여야 함");
  return errors;
}
