/**
 * T09L ↔ T09V 연결 규약 (docs/handoff/tasks/T09L.md).
 *
 * 이 파일의 `SimMode`·`SimState`·`SimSummary`·`useMachineSimulator` 시그니처는
 * Codex(T09V)가 그대로 소비한다. 규약 필드는 삭제·변경하지 않고,
 * 추가 필드는 "additive" 주석으로 표시한다(없어도 렌더링이 깨지지 않게).
 *
 * 렌더링에 의존하지 않는 순수 로직이다(three.js import 금지).
 */
import type { SimSpec } from "./schema";

export type SimMode = "demo" | "experience";

/** 호흡 큐. 유산소(regular)는 큐 없음(null)으로 노출한다. */
export type SimBreath = "in" | "out" | "hold";

export type SimSpeed = 0.5 | 1;

export type LessonStep = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * 엔진이 쓰는 의사(pseudo) 위상 이름. `spec.phases[].name` 외에 아래 값이
 * `state.phaseName`으로 나올 수 있다. 카메라 프리셋이 없으면 `setup` 프리셋으로 대체한다.
 * - `rest`: 세트 사이 휴식 카운트다운
 * - `complete`: 모든 세트 완료(요약 카드 표시 시점)
 */
export type SimPseudoPhaseName = "setup" | "rest" | "complete";

export interface SimState {
  phaseIndex: number;
  /** setup | eccentric | bottom | concentric | peak | top | (cyclic 스테이지명) | rest | complete */
  phaseName: string;
  /** 0..1, 기구 리그·IK 구동값 */
  t: number;
  captionKo: string;
  breath: SimBreath | null;
  set: number;
  rep: number;
  /** 0..1 */
  tempoAccuracy: number;
  /** 0..100 */
  formScore: number;
  /** "좋아요! 템포 완벽" 등. 없으면 null */
  feedbackKo: string | null;
  /** 3대 운동 레슨 단계. 레슨이 아니면 null */
  lessonStep: null | LessonStep;
  /** 고스트 비교 중인 실수 id */
  activeMistake: string | null;
  speed: SimSpeed;
  playing: boolean;

  // ---- additive (규약 외, 있으면 HUD가 활용) ----
  /** 현재 모드 */
  mode: SimMode;
  /** 현재 위상 안에서의 진행률 0..1 (템포 링 용). 시간 기준 위상이 아니면 0 */
  phaseProgress: number;
  /** 홀드 입력이 눌린 상태인지 */
  holding: boolean;
  /** 선택된 무게(kg; 유산소는 spec.experience.loadUnit 단위) */
  loadKg: number;
  /** 목표 세트·반복 */
  targetSets: number;
  targetReps: number;
  /** 체험(또는 레슨)이 끝나 요약이 준비되었는지 */
  completed: boolean;
  /** 휴식 중일 때 남은 초(그 외 0) */
  restRemainingSec: number;
  /** 모드 시작 이후 경과 시간(초, 속도 반영 전 실시간) */
  elapsedSec: number;
}

export interface SimSummary {
  exerciseId: string;
  sets: number;
  reps: number;
  loadKg: number;
  tempoAccuracy: number;
  formScore: number;
  tipsKo: string[];
}

export interface SimInput {
  /** Space·화면 버튼 누름(수축 구간 시작) */
  holdStart(): void;
  /** 떼면 이완 구간 */
  holdEnd(): void;
  /** 모바일 세로 슬라이더: t∈[0,1] 직접 입력 */
  drag(t: number): void;
}

export interface SimControls {
  play(): void;
  pause(): void;
  setSpeed(s: SimSpeed): void;
  /** 같은 id를 다시 주거나 null을 주면 고스트 해제 */
  toggleMistake(id: string | null): void;
  nextLessonStep(): void;
  reset(): void;
  setLoad(kg: number): void;

  // ---- additive ----
  /** 레슨 이전 단계로(1단계면 무시) */
  prevLessonStep(): void;
  /** 레슨 체크 항목(세팅 검증·체크포인트 확인) 완료 표시. 다시 호출하면 해제 */
  confirmLessonItem(itemId: string): void;
  /** 세트 사이 휴식을 건너뛰고 다음 세트 시작 */
  skipRest(): void;
}

/** 운동기록 자동 저장 어댑터(T08이 실제 구현을 연결). */
export interface ExperienceLogEntry {
  exerciseId: string;
  source: "experience";
  sets: number;
  reps: number;
  loadKg: number;
  tempoAccuracy: number;
  formScore: number;
  /** ISO 8601 */
  performedAt: string;
  /** 체험 완료 성장 포인트(마스터 §6.7·§6.9: +3) */
  growthPoints: number;
  /** 레슨을 끝까지 완료했는지(3대 운동) */
  lessonCompleted: boolean;
}

export interface WorkoutLogAdapter {
  saveExperience(entry: ExperienceLogEntry): Promise<void>;
}

/** 레슨 HUD가 그리는 뷰 모델(additive; `state.lessonStep`과 함께 사용) */
export interface LessonChecklistItemView {
  id: string;
  labelKo: string;
  detailKo?: string;
  done: boolean;
}

export interface LessonView {
  step: LessonStep;
  totalSteps: 6;
  kind: "setup" | "bracing" | "checkpoints" | "experience" | "mistakes" | "summary";
  titleKo: string;
  instructionKo: string;
  /** 체크 항목(세팅 검증·체크포인트·실수 비교 열람) */
  items: LessonChecklistItemView[];
  /** 다음 단계로 넘어갈 수 있는지와 아니라면 이유 */
  canAdvance: boolean;
  blockedReasonKo: string | null;
  /** 브레이싱 드릴 진행(2단계): 완료한 호흡 사이클 수 */
  breathCyclesDone: number;
  breathCyclesTarget: number;
}

export interface UseMachineSimulatorOptions {
  exerciseId: string;
  mode: SimMode;
  loadKg?: number;
  onComplete?: (s: SimSummary) => void;
  // ---- additive ----
  /** 운동기록 저장 어댑터. 없으면 저장하지 않는다(요약·onComplete는 그대로) */
  logAdapter?: WorkoutLogAdapter;
  /** 데모 자동 재생 여부(기본 true) */
  autoPlay?: boolean;
}

export interface UseMachineSimulatorResult {
  /** zod 검증된 §7.4 스펙 */
  spec: SimSpec;
  state: SimState;
  input: SimInput;
  controls: SimControls;
  // ---- additive ----
  /** 3대 운동 레슨 뷰(레슨이 아니면 null) */
  lesson: LessonView | null;
  /** 완료 후 요약(완료 전 null) */
  summary: SimSummary | null;
}
