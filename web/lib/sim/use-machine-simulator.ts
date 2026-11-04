"use client";

/**
 * 규약 스텁(1차 체크포인트): 고정 스펙으로 t를 왕복시키며 위상·자막·호흡을 노출한다.
 * 실제 상태 머신·판정·레슨은 다음 커밋에서 이 파일을 대체한다. 시그니처는 유지된다.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { FALLBACK_SIM_SPEC } from "./fallback-spec";
import type { SimSpec } from "./schema";
import type {
  SimSpeed,
  SimState,
  UseMachineSimulatorOptions,
  UseMachineSimulatorResult,
} from "./types";

function initialState(
  spec: SimSpec,
  opts: UseMachineSimulatorOptions,
): SimState {
  return {
    phaseIndex: 0,
    phaseName: spec.phases[0].name,
    t: 0,
    captionKo: spec.phases[0].captionKo,
    breath: spec.phases[0].breath ?? null,
    set: 1,
    rep: 0,
    tempoAccuracy: 1,
    formScore: 100,
    feedbackKo: null,
    lessonStep: null,
    activeMistake: null,
    speed: 1,
    playing: opts.autoPlay ?? true,
    mode: opts.mode,
    phaseProgress: 0,
    holding: false,
    loadKg: opts.loadKg ?? spec.experience.beginnerLoadKg,
    targetSets: spec.experience.defaultSets,
    targetReps: spec.experience.defaultReps,
    completed: false,
    restRemainingSec: 0,
    elapsedSec: 0,
  };
}

export function useMachineSimulator(
  opts: UseMachineSimulatorOptions,
): UseMachineSimulatorResult {
  const spec = FALLBACK_SIM_SPEC;
  const [state, setState] = useState<SimState>(() => initialState(spec, opts));

  useEffect(() => {
    if (!state.playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = ((now - last) / 1000) * state.speed;
      last = now;
      setState((prev) => {
        const cycle = spec.phases.slice(1);
        const total = cycle.reduce((sum, p) => sum + (p.durationSec ?? 0), 0);
        const elapsed = (prev.elapsedSec + dt) % total;
        let acc = 0;
        for (let i = 0; i < cycle.length; i += 1) {
          const phase = cycle[i];
          const duration = phase.durationSec ?? 0;
          if (elapsed < acc + duration || i === cycle.length - 1) {
            const progress = duration > 0 ? (elapsed - acc) / duration : 1;
            return {
              ...prev,
              elapsedSec: prev.elapsedSec + dt,
              phaseIndex: i + 1,
              phaseName: phase.name,
              captionKo: phase.captionKo,
              breath: phase.breath ?? null,
              phaseProgress: progress,
              t: phase.t[0] + (phase.t[1] - phase.t[0]) * progress,
            };
          }
          acc += duration;
        }
        return prev;
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [spec, state.playing, state.speed]);

  const setPlaying = useCallback(
    (playing: boolean) => setState((prev) => ({ ...prev, playing })),
    [],
  );

  const controls = useMemo(
    () => ({
      play: () => setPlaying(true),
      pause: () => setPlaying(false),
      setSpeed: (speed: SimSpeed) => setState((prev) => ({ ...prev, speed })),
      toggleMistake: (id: string | null) =>
        setState((prev) => ({
          ...prev,
          activeMistake: id === null || prev.activeMistake === id ? null : id,
        })),
      nextLessonStep: () => {},
      prevLessonStep: () => {},
      confirmLessonItem: () => {},
      skipRest: () => {},
      reset: () => setState(initialState(spec, opts)),
      setLoad: (kg: number) => setState((prev) => ({ ...prev, loadKg: kg })),
    }),
    [opts, setPlaying, spec],
  );

  const input = useMemo(
    () => ({
      holdStart: () => setState((prev) => ({ ...prev, holding: true })),
      holdEnd: () => setState((prev) => ({ ...prev, holding: false })),
      drag: (t: number) =>
        setState((prev) => ({ ...prev, t: Math.min(1, Math.max(0, t)) })),
    }),
    [],
  );

  return { spec, state, input, controls, lesson: null, summary: null };
}
