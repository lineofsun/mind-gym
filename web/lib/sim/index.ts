/**
 * MIND GYM 시연·체험 엔진 공개 API (T09L).
 *
 * Codex(T09V)는 `useMachineSimulator`·`SimState`·`SimSummary`·`SimSpec`만 의존한다.
 * 렌더링(three.js) 코드는 이 모듈에 들어오지 않는다.
 */
export type {
  ExperienceLogEntry,
  LessonChecklistItemView,
  LessonStep,
  LessonView,
  SimBreath,
  SimControls,
  SimInput,
  SimMode,
  SimPseudoPhaseName,
  SimSpeed,
  SimState,
  SimSummary,
  UseMachineSimulatorOptions,
  UseMachineSimulatorResult,
  WorkoutLogAdapter,
} from "./types";

export {
  parseSimSpec,
  resolvePhaseRole,
  simSpecSchema,
  type SimExperience,
  type SimLesson,
  type SimLessonStep,
  type SimMistake,
  type SimMovingPart,
  type SimPhase,
  type SimPhaseRole,
  type SimSpec,
  type SimSpecInput,
} from "./schema";

export { FALLBACK_SIM_SPEC } from "./fallback-spec";
export {
  getSimSpec,
  hasSimSpec,
  listSimSpecIds,
  type SimSpecId,
} from "./spec-registry";
export { useMachineSimulator } from "./use-machine-simulator";
