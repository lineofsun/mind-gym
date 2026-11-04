/**
 * 훅·샌드박스·테스트가 같은 방식으로 다루는 엔진 인터페이스.
 * 3대 운동 + experience 모드면 LessonRunner, 그 외는 MachineSimulator를 감싼다.
 */
import { LessonRunner } from "./lesson";
import { toExperienceLogEntry } from "./log-adapter";
import type { SimSpec } from "./schema";
import { MachineSimulator } from "./simulator";
import type {
  LessonView,
  SimControls,
  SimInput,
  SimMode,
  SimState,
  SimSummary,
  WorkoutLogAdapter,
} from "./types";

export interface SimEngineCallbacks {
  onComplete?: (summary: SimSummary) => void;
  /** 체험 완료 시 `source:'experience'` 엔트리를 저장(T08 연결 지점) */
  logAdapter?: WorkoutLogAdapter;
}

export interface SimEngine {
  readonly spec: SimSpec;
  readonly mode: SimMode;
  getState(): SimState;
  getLesson(): LessonView | null;
  getSummary(): SimSummary | null;
  subscribe(listener: () => void): () => void;
  tick(dtSec: number): void;
  /** 콜백을 엔진 재생성 없이 교체한다 */
  setCallbacks(callbacks: SimEngineCallbacks): void;
  readonly input: SimInput;
  readonly controls: SimControls;
}

export interface CreateSimEngineOptions extends SimEngineCallbacks {
  spec: SimSpec;
  mode: SimMode;
  loadKg?: number;
  autoPlay?: boolean;
}

export function isLessonMode(spec: SimSpec, mode: SimMode): boolean {
  return mode === "experience" && Boolean(spec.lesson);
}

export function createSimEngine(opts: CreateSimEngineOptions): SimEngine {
  const lessonMode = isLessonMode(opts.spec, opts.mode);
  const callbacks: SimEngineCallbacks = { onComplete: opts.onComplete, logAdapter: opts.logAdapter };
  const onComplete = (summary: SimSummary) => {
    callbacks.onComplete?.(summary);
    if (callbacks.logAdapter && opts.mode === "experience") {
      void callbacks.logAdapter
        .saveExperience(toExperienceLogEntry(summary, { lessonCompleted: lessonMode }))
        .catch(() => {
          // 저장 실패는 체험 흐름을 막지 않는다(T08이 재시도·알림을 담당)
        });
    }
  };
  const setCallbacks = (next: SimEngineCallbacks) => {
    callbacks.onComplete = next.onComplete;
    callbacks.logAdapter = next.logAdapter;
  };

  if (lessonMode) {
    const runner = new LessonRunner({ spec: opts.spec, loadKg: opts.loadKg, onComplete });
    return {
      spec: opts.spec,
      mode: opts.mode,
      getState: runner.getState,
      getLesson: runner.getLesson,
      getSummary: runner.getSummary,
      subscribe: runner.subscribe,
      tick: (dt) => runner.tick(dt),
      setCallbacks,
      input: {
        holdStart: () => runner.holdStart(),
        holdEnd: () => runner.holdEnd(),
        drag: (t) => runner.drag(t),
      },
      controls: {
        play: () => runner.play(),
        pause: () => runner.pause(),
        setSpeed: (s) => runner.setSpeed(s),
        toggleMistake: (id) => runner.toggleMistake(id),
        nextLessonStep: () => runner.nextLessonStep(),
        prevLessonStep: () => runner.prevLessonStep(),
        confirmLessonItem: (id) => runner.confirmLessonItem(id),
        skipRest: () => runner.skipRest(),
        reset: () => runner.reset(),
        setLoad: (kg) => runner.setLoad(kg),
      },
    };
  }

  const sim = new MachineSimulator({
    spec: opts.spec,
    mode: opts.mode,
    loadKg: opts.loadKg,
    autoPlay: opts.autoPlay,
    onComplete,
  });
  const noLesson = () => null;
  return {
    spec: opts.spec,
    mode: opts.mode,
    getState: sim.getState,
    getLesson: noLesson,
    getSummary: sim.getSummary,
    subscribe: sim.subscribe,
    tick: (dt) => sim.tick(dt),
    setCallbacks,
    input: {
      holdStart: () => sim.holdStart(),
      holdEnd: () => sim.holdEnd(),
      drag: (t) => sim.drag(t),
    },
    controls: {
      play: () => sim.play(),
      pause: () => sim.pause(),
      setSpeed: (s) => sim.setSpeed(s),
      toggleMistake: (id) => sim.toggleMistake(id),
      nextLessonStep: () => {},
      prevLessonStep: () => {},
      confirmLessonItem: () => {},
      skipRest: () => sim.skipRest(),
      reset: () => sim.reset(),
      setLoad: (kg) => sim.setLoad(kg),
    },
  };
}
